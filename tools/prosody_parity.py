#!/usr/bin/env python3
"""Cold Return v0.55 • the JS planner (live/speech/prosody.js) and its Polyasset twin (polyasset/prosody.py)
must give the same plan for every line of the speech bank. Prints PROSODY PARITY <n>/<n> or the first differences."""
import json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, r"D:\DPS Polyasset UE5 Tool")
from polyasset import prosody as P
js = r"""
import * as o from './live/speech/oration.js'; import * as p from './live/speech/prosody.js'
const out=o.bank().map(x=>({id:x.id,text:x.text,reg:p.registerFor(x.id,x.register),plan:p.plan(x.text,p.registerFor(x.id,x.register))}))
process.stdout.write(JSON.stringify(out))"""
bank = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", js], cwd=ROOT))
bad = []
for item in bank:
    reg = P.register_for(item["id"], item["reg"])
    if reg != item["reg"]: bad.append((item["id"], "register", reg, item["reg"])); continue
    py = P.plan(item["text"], reg)
    if json.dumps(py, sort_keys=True, ensure_ascii=False) != json.dumps(item["plan"], sort_keys=True, ensure_ascii=False):
        for a, b in zip(py["words"], item["plan"]["words"]):
            if a != b: bad.append((item["id"], a, b)); break
        else: bad.append((item["id"], "shape", py.get("climax"), item["plan"].get("climax")))
print(f"PROSODY PARITY {len(bank) - len(bad)}/{len(bank)}")
for b in bad[:8]: print("  DIFF", b)
sys.exit(1 if bad else 0)
