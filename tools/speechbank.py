#!/usr/bin/env python3
"""Cold Return v0.58 • tools/speechbank.py — append the War Council voice bank to Polyasset's common speech bank.

Douglas (2026-12-21, recorded in ROADMAP v0.55): "the specific voice bank should be appended to polyasset's common speech
bank later". This copies every clip in speech_src/voice/<voice>/<id>.opus into
D:\\DPS Polyasset UE5 Tool\\banks\\cold-return-war-council\\<voice>\\, beside banks\\claudia\\, in the Claudia layout:
  • banks/cold-return-war-council/index.json   summary (clips, lines, sources = the voice folders, reference)
  • banks/cold-return-war-council/<voice>/<voice>.json   one record per clip: id, text, register, prosody plan
    (Polyasset 1.45, from the JS twin, which tools/prosody_parity.py proves identical to polyasset/prosody.py),
    voice chain, measured voiceprint, LibriVox timbre source, seconds, sha256, and quote provenance (live/speech/verified.js)
  • banks/cold-return-war-council/README.md
Clips stay Opus (the game's format) rather than WAV, to keep the bank at the game's size. Additive only: a file already
in the bank is left alone unless its bytes differ, and then the run stops and says so (nothing is overwritten).
Usage: python tools/speechbank.py [--dry]
"""
import hashlib, json, shutil, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "speech_src" / "voice"
DEST = Path(r"D:\DPS Polyasset UE5 Tool\banks\cold-return-war-council")
CHAINS = {
    "crew": "Polyasset orate: SAPI (System.Speech) SSML with per-word prosody, then photoreal.radio (bridge comms band)",
    "machine": "Polyasset orate: SAPI SSML with per-word prosody, synthetic carrier tone (no human timbre)",
}
ORGANIC = "Polyasset orate: SAPI SSML with per-word prosody, FFmpeg formant shift and numpy DSP for the {v} body plan, then a 36% LibriVox long-term-spectrum timbre blend"

def node_json(js):
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))

def main():
    dry = "--dry" in sys.argv
    bank = node_json("import * as o from './live/speech/oration.js';process.stdout.write(JSON.stringify(o.bank()))")
    plans = node_json("import * as o from './live/speech/oration.js';import {plan,registerFor} from './live/speech/prosody.js';"
                      "const out={};for(const x of o.bank())out[x.id]=plan(x.text,registerFor(x.id,x.register));process.stdout.write(JSON.stringify(out))")
    meta = node_json("import {voices,prints} from './live/speech/voices.js';import {verified} from './live/speech/verified.js';"
                     "process.stdout.write(JSON.stringify({voices,prints,verified}))")
    version = (ROOT / "VERSION").read_text().strip()
    by_voice, clips, missing, conflicts = {}, 0, [], []
    for x in bank:
        for v in x["voices"]:
            src = SRC / v / f"{x['id']}.opus"
            if not src.exists():
                missing.append(f"{v}/{x['id']}"); continue
            b = src.read_bytes()
            pr = meta["prints"].get(v, {})
            rec = {"id": x["id"], "text": x["text"], "register": plans[x["id"]]["register"], "plan": plans[x["id"]],
                   "chain": CHAINS.get(v, ORGANIC.format(v=v)), "voiceprint": {k: pr[k] for k in pr if k not in ("librivox_timbre",)},
                   "timbre_source": pr.get("librivox_timbre"), "seconds": meta["voices"].get(v, {}).get(x["id"]),
                   "file": f"{x['id']}.opus", "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}
            if x["id"] in meta["verified"]: rec["provenance"] = meta["verified"][x["id"]]
            by_voice.setdefault(v, []).append(rec)
            dst = DEST / v / f"{x['id']}.opus"
            if dst.exists() and dst.read_bytes() != b: conflicts.append(str(dst))
            clips += 1
    if missing or conflicts:
        print(f"SPEECHBANK STOP missing {len(missing)} {missing[:5]} conflicts {len(conflicts)} {conflicts[:3]}"); sys.exit(1)
    if dry:
        print(f"SPEECHBANK DRY {clips} clips in {len(by_voice)} voices would go to {DEST}"); return
    for v, recs in by_voice.items():
        (DEST / v).mkdir(parents=True, exist_ok=True)
        for r in recs:
            dst = DEST / v / r["file"]
            if not dst.exists(): shutil.copy2(SRC / v / r["file"], dst)
        (DEST / v / f"{v}.json").write_text(json.dumps(recs, indent=1, ensure_ascii=False), encoding="utf-8")
    index = {"clips": clips, "lines": len(bank), "sources": sorted(by_voice), "reference": f"Cold Return v{version}",
             "format": "Ogg Opus, as shipped in the game (speech_src/voice); the Claudia bank uses WAV",
             "prosody": "Polyasset 1.45 predictive prosody", "from": "D:\\DPS Phaser Projects\\Snowball Winter GenJam 2026 12-21-2026"}
    (DEST / "index.json").write_text(json.dumps(index, indent=1), encoding="utf-8")
    (DEST / "README.md").write_text(f"""# cold-return-war-council

The War Council voice bank of Cold Return (Winter GenJam 2026), appended here so other DPS games can draw on these lines
without re-rendering them (Douglas, 2026-12-21). {clips:,} clips: {len(bank)} lines across {len(by_voice)} voices
({', '.join(sorted(by_voice))}). Written by the game's tools/speechbank.py at v{version}.

Each voice folder holds the Opus clips and `<voice>.json`, one record per clip: the text, the prosody register and the full
Polyasset 1.45 prosody plan (per-word accent, pitch, rate, volume, pauses, emphasis, climax), the voice chain, the measured
voiceprint, the LibriVox reader whose long-term spectrum shaped an organic voice, the duration, a SHA-256, and for a quotation
the public-domain edition it was matched against word for word (the game's live/speech/verified.js). The game's
speech_src/voice_v054/ keeps the pre-prosody take.
""", encoding="utf-8")
    print(f"SPEECHBANK DONE {clips} clips, {len(bank)} lines, {len(by_voice)} voices -> {DEST}")

if __name__ == "__main__":
    main()
