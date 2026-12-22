#!/usr/bin/env python3
"""Cold Return v0.55 • tools/voicebank.py — re-voice the whole War Council bank with predictive prosody.

1. Export the bank from live/speech/oration.js with each line's prosody register.
2. The v0.54 clips are moved aside, never deleted: speech_src/voice -> speech_src/voice_v054 (once).
3. Render every clip, voice by voice, through Polyasset 1.45 `orate` (per-word SSML prosody) into
   speech_src/voice/<voice>/<id>.opus. Resumable: a clip already rendered for v0.55 is kept.
4. Blend a public-domain LibriVox reader's long-term spectrum into each organic voice (the v0.54 method in
   tools/orate_librivox.py, now also for beast, insect and avian). Machine stays synthetic; crew stays radio.
5. Repack live/speech/voice/<voice>.pack and write live/speech/voices.js (durations, offsets, voiceprints).
Progress lines: VOICEBANK <voice> <done>/<total>. Ends with VOICEBANK DONE <clips> clips, missing <n>.
"""
import json, shutil, subprocess, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import orate_librivox as LV  # noqa: E402  (LTAS blend, decode, encode)

SRC = ROOT / "speech_src" / "voice"
OLD = ROOT / "speech_src" / "voice_v054"
WORK = ROOT / "_out" / "orate-v055"
PA = Path(r"D:\DPS Polyasset UE5 Tool")
BLEND = dict(LV.LIBRIVOX_MAP)
BLEND.update({
    "beast": ["kinglear_3_shakespeare_64kb.mp3", "tamburlainepart1_marlowe_2_64kb.mp3"],
    "insect": ["tempest_1_shakespeare_64kb.mp3", "bookofjob_38_kjv_64kb.mp3"],
    "avian": ["henryv_3_shakespeare_64kb.mp3", "hamlet_3_shakespeare_64kb.mp3"],
})
ORDER = ["crew", "ice", "ocean", "volcanic", "cloud", "beast", "insect", "avian", "machine"]

def log(msg):
    print(msg, flush=True)

def export_bank():
    js = "import * as o from './live/speech/oration.js';process.stdout.write(JSON.stringify(o.bank()))"
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))

def render(bank, voice, chunk=60):
    items = [dict(id=x["id"], text=x["text"], register=x.get("register"), voices=[voice], **({"kind": "quote"} if x["id"].startswith("q.") else {}))
             for x in bank if voice in x["voices"]]
    todo = [x for x in items if not (SRC / voice / f"{x['id']}.opus").exists()]
    total = len(items)
    log(f"VOICEBANK {voice} {total - len(todo)}/{total} (start)")
    (SRC / voice).mkdir(parents=True, exist_ok=True)
    prints = {}
    for i in range(0, len(todo), chunk):
        part = todo[i:i + chunk]
        out = WORK / voice / f"c{i // chunk:03d}"
        bj = WORK / voice / f"c{i // chunk:03d}.json"
        bj.parent.mkdir(parents=True, exist_ok=True)
        bj.write_text(json.dumps(part), encoding="utf-8")
        r = subprocess.run([sys.executable, "-m", "polyasset", "orate", "bank", str(bj), "-o", str(out), "--voices", voice],
                           cwd=PA, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode != 0:
            log(f"VOICEBANK {voice} FAIL chunk {i // chunk}: {(r.stderr or r.stdout)[-400:]}")
            return None
        man = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
        prints.update(man.get("_prints", {}))
        blend = None
        if voice in BLEND:
            acc, used = None, []
            for fn in BLEND[voice]:
                fp = LV.LIBRIVOX_DIR / fn
                if fp.exists():
                    lt = LV.compute_ltas(LV.ffmpeg_decode_f32(fp, max_secs=35.0), 1024); acc = lt if acc is None else acc + lt; used.append(fn)
            blend = (acc / len(used), used) if used else None
        for x in part:
            src = out / voice / f"{x['id']}.opus"
            if not src.exists(): continue
            dst = SRC / voice / f"{x['id']}.opus"
            if blend:
                shaped = LV.apply_human_timbre_blend(LV.ffmpeg_decode_f32(src), blend[0], blend=0.36)
                LV.ffmpeg_encode_opus(shaped, dst)
            else:
                shutil.copy2(src, dst)
        if blend: prints.setdefault(voice, {})["librivox_timbre"] = blend[1]
        done = sum(1 for x in items if (SRC / voice / f"{x['id']}.opus").exists())
        log(f"VOICEBANK {voice} {done}/{total}")
    return prints

def repack(bank, prints):
    voices, packs = {}, {}
    pack_dir = ROOT / "live" / "speech" / "voice"; pack_dir.mkdir(parents=True, exist_ok=True)
    for v in ORDER:
        d = SRC / v
        if not d.exists(): continue
        voices[v], packs[v], parts, off = {}, {}, [], 0
        for f in sorted(d.glob("*.opus")):
            b = f.read_bytes(); packs[v][f.stem] = [off, len(b)]; parts.append(b); off += len(b)
            sec = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(f)]).decode().strip()
            voices[v][f.stem] = round(float(sec or 0), 2)
        (pack_dir / f"{v}.pack").write_bytes(b"".join(parts))
    for v, p in prints.items():
        p["timbre_mode"] = "synthetic-carrier-pure" if v == "machine" else "radio" if v == "crew" else "human-derived-ltas-blend"
        p["prosody"] = "polyasset 1.45 predictive prosody (per-word SSML pitch, rate, volume, emphasis, pauses)"
    missing = [f"{v}/{x['id']}" for x in bank for v in x["voices"] if x["id"] not in voices.get(v, {})]
    (ROOT / "live" / "speech" / "voices.js").write_text(
        "// Written by tools/voicebank.py (v0.55): Polyasset 1.45 orate with predictive prosody, LibriVox LTAS timbre for organic voices.\n"
        "// Machine stays synthetic carrier tone; crew is radio. Packs: live/speech/voice/<voice>.pack, index [offset, length].\n"
        f"export const voices={json.dumps(voices)}\nexport const packs={json.dumps(packs)}\nexport const prints={json.dumps(prints, indent=1)}\n", encoding="utf-8")
    return sum(len(x) for x in voices.values()), missing

def main():
    t0 = time.time()
    bank = export_bank()
    if SRC.exists() and not OLD.exists():
        SRC.rename(OLD); log(f"VOICEBANK moved v0.54 clips aside -> {OLD.relative_to(ROOT)}")
    SRC.mkdir(parents=True, exist_ok=True)
    only = sys.argv[1].split(",") if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else ORDER
    prints = {}
    pf = WORK / "prints.json"
    if pf.exists(): prints = json.loads(pf.read_text(encoding="utf-8"))
    for v in only:
        p = render(bank, v)
        if p is None: sys.exit(1)
        prints.update(p); WORK.mkdir(parents=True, exist_ok=True); pf.write_text(json.dumps(prints, indent=1), encoding="utf-8")
    n, missing = repack(bank, prints)
    log(f"VOICEBANK DONE {n} clips, missing {len(missing)} {' '.join(missing[:6])} ({(time.time() - t0) / 60:.1f} min)")
    sys.exit(1 if missing else 0)

if __name__ == "__main__":
    main()
