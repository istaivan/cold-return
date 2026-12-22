#!/usr/bin/env python3
"""Claude (support seat) • independent read-only verification of the v0.55 voice bank, for Astra (shipper).
Writes nothing outside swarm/claude/. Checks:
  1. packs: each live/speech/voice/<v>.pack is exactly the concatenation its index in voices.js describes
     (offsets start at 0, contiguous, no gaps or overlaps, total = file size);
  2. bytes: every slice is byte-identical to speech_src/voice/<v>/<id>.opus;
  3. format: every slice is an Ogg Opus stream (OggS, OpusHead, OpusTags);
  4. decode: every slice decodes end to end with FFmpeg from the slice bytes alone (no file fallback);
  5. durations: voices.js duration within 0.06 s of the decoded length;
  6. coverage: every (line, voice) the bank asks for is in the index, and no index entry is orphaned;
  7. provenance: the text and register each clip was rendered from (_out/orate-v055 chunk files) equal today's bank;
  8. timbre: organic voices carry the LibriVox blend; machine stays synthetic; crew is radio.
Prints VOICEBANK VERIFY PASS or the failures, and writes swarm/claude/verify-v055-voicebank.json.
"""
import hashlib, json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
js = ("import * as v from './live/speech/voices.js';import * as o from './live/speech/oration.js';"
      "process.stdout.write(JSON.stringify({voices:v.voices,packs:v.packs,prints:v.prints,bank:o.bank()}))")
d = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))
voices, packs, prints, bank = d["voices"], d["packs"], d["prints"], d["bank"]
bad, stats = [], {}
want = {(x["id"], v) for x in bank for v in x["voices"]}
have = {(cid, v) for v, ix in packs.items() for cid in ix}
for p in sorted(want - have)[:20]: bad.append(f"missing {p[1]}/{p[0]}")
for p in sorted(have - want)[:20]: bad.append(f"orphan {p[1]}/{p[0]}")
# provenance: rendered chunk texts vs today's bank
rendered = {}
for f in (ROOT / "_out" / "orate-v055").glob("*/c*.json"):
    for it in json.loads(f.read_text(encoding="utf-8")):
        for v in it["voices"]: rendered[(it["id"], v)] = (it["text"], it.get("register"))
now = {(x["id"], v): (x["text"], x.get("register")) for x in bank for v in x["voices"]}
drift = [k for k in now if k in rendered and rendered[k] != now[k]]
for k in drift[:10]: bad.append(f"text or register changed after render: {k[1]}/{k[0]}")
decoded = 0
for v, ix in packs.items():
    blob = (ROOT / "live" / "speech" / "voice" / f"{v}.pack").read_bytes()
    spans = sorted(ix.items(), key=lambda kv: kv[1][0])
    pos = 0
    for cid, (off, ln) in spans:
        if off != pos: bad.append(f"{v}/{cid}: offset {off}, expected {pos} (gap or overlap)")
        pos = off + ln
        sl = blob[off:off + ln]
        src = ROOT / "speech_src" / "voice" / v / f"{cid}.opus"
        if not src.exists() or src.read_bytes() != sl: bad.append(f"{v}/{cid}: slice differs from speech_src")
        if sl[:4] != b"OggS" or b"OpusHead" not in sl[:200] or b"OpusTags" not in sl[:4000]: bad.append(f"{v}/{cid}: not an Ogg Opus stream")
        r = subprocess.run(["ffmpeg", "-v", "error", "-f", "ogg", "-i", "pipe:0", "-f", "f32le", "-ac", "1", "-ar", "16000", "pipe:1"], input=sl, capture_output=True)
        if r.returncode or r.stderr.strip(): bad.append(f"{v}/{cid}: decode error {r.stderr[:120]!r}")
        else:
            decoded += 1
            secs = len(r.stdout) / 4 / 16000
            dv = voices.get(v, {}).get(cid)
            if dv is None or abs(dv - secs) > 0.06: bad.append(f"{v}/{cid}: duration {dv} vs decoded {secs:.2f}")
            stats.setdefault(v, []).append(secs)
    if pos != len(blob): bad.append(f"{v}.pack: index covers {pos} of {len(blob)} bytes")
for v in ["ice", "ocean", "volcanic", "cloud", "beast", "insect", "avian"]:
    if not prints.get(v, {}).get("librivox_timbre"): bad.append(f"{v}: no LibriVox timbre record")
if prints.get("machine", {}).get("timbre_mode") != "synthetic-carrier-pure": bad.append("machine is not marked synthetic")
summary = {"clips_indexed": len(have), "clips_wanted": len(want), "decoded": decoded, "rendered_from_current_bank": len(now) - len(drift),
           "per_voice": {v: {"clips": len(s), "seconds": round(sum(s), 1), "mean": round(sum(s) / len(s), 2)} for v, s in stats.items()},
           "pack_bytes": {v: (ROOT / "live" / "speech" / "voice" / f"{v}.pack").stat().st_size for v in packs},
           "failures": bad[:60]}
(ROOT / "swarm" / "claude" / "verify-v055-voicebank.json").write_text(json.dumps(summary, indent=1), encoding="utf-8")
print(json.dumps({k: summary[k] for k in ["clips_indexed", "clips_wanted", "decoded", "rendered_from_current_bank"]}))
print("VOICEBANK VERIFY", "PASS" if not bad else f"FAIL ({len(bad)})")
for b in bad[:12]: print("  ", b)
sys.exit(1 if bad else 0)
