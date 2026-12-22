#!/usr/bin/env python3
"""budget_gate.py -- should the agent stop building and ship NOW?

Codex (Astra, and every Codex model) writes its own usage meter into its session
log: each `token_count` event in ~/.codex/sessions/YYYY/MM/DD/rollout-*.jsonl
carries rate_limits.primary (the rolling 5-hour window) and .secondary (the
weekly window) with used_percent and resets_at. The agent can simply read it.

Calibration (FOTF, 2026-09-25/26): Astra spent its whole 5-hour window in 34
minutes (00:46 -> 01:20, ~3%/min, accelerating near the end). A full FOTF ship
(UBT + 3 zips + EXE/depot + probe) takes 8-10 minutes of wall clock, i.e. ~30%
of the window at that burn. It began shipping at 81% used and was cut off
inside `npm run dist:ship`; the auto-approval reviewer then refused the next
command because it also spends usage. Hence:

  GREEN    < 45% of 5h and < 80% of the week       keep building
  AMBER    45-60% of 5h, or projected < 30 min      finish the item in hand, start nothing new
  SHIP NOW >= 60% of 5h, >= 85% of the week, or projected < 15 min at the current burn
           -> run tools/ship_detached.ps1 (it survives the agent), then stop spending

Usage:  python tools/budget_gate.py            (prints a verdict line; exit 0/1/2)
        python tools/budget_gate.py --json
Claude sessions do not write a meter; this gate is for Codex. It prints UNKNOWN
(exit 0) when no Codex log with rate limits exists for the last day.
"""
import glob, json, os, sys, time
from datetime import datetime

HOME = os.path.expanduser('~')


def readings(path):
    out = []
    with open(path, encoding='utf-8', errors='replace') as f:
        for line in f:
            if '"rate_limits"' not in line:
                continue
            try:
                o = json.loads(line)
            except Exception:
                continue
            pl = o.get('payload') or {}
            rl = pl.get('rate_limits') or (pl.get('info') or {}).get('rate_limits')
            if not rl or not rl.get('primary'):
                continue
            ts = o.get('timestamp', '')
            try:
                t = datetime.fromisoformat(ts.replace('Z', '+00:00')).timestamp()
            except Exception:
                continue
            out.append((t, float(rl['primary']['used_percent']), float((rl.get('secondary') or {}).get('used_percent') or 0), rl['primary'].get('resets_at')))
    return out


def main():
    files = glob.glob(os.path.join(HOME, '.codex', 'sessions', '*', '*', '*', 'rollout-*.jsonl'))
    files = [f for f in files if time.time() - os.path.getmtime(f) < 86400 * 2]
    best = []
    for f in files:
        r = readings(f)
        if r and (not best or r[-1][0] > best[-1][0]):
            best = r
    if not best:
        print('BUDGET UNKNOWN (no Codex rate_limits in the last two days; not a Codex session?)')
        return 0
    t, p5, pw, resets = best[-1]
    if resets and time.time() > resets:   # that 5-hour window has already rolled over: the meter reads from zero again
        print(f"BUDGET GREEN: the last Codex reading ({p5:.0f}% of 5h) is from a window that reset at {datetime.fromtimestamp(resets).strftime('%H:%M')}; week {pw:.0f}% used")
        return 1 if pw >= 80 else 0
    # burn over the last 10 minutes of readings
    win = [x for x in best if x[0] >= t - 600]
    rate = (win[-1][1] - win[0][1]) / max(1.0, (win[-1][0] - win[0][0]) / 60.0) if len(win) > 1 else 0.0
    left = max(0.0, 100.0 - p5)
    mins = left / rate if rate > 0.05 else float('inf')
    age = (time.time() - t) / 60.0
    if p5 >= 60 or pw >= 85 or mins < 15:
        verdict, code = 'SHIP NOW', 2
    elif p5 >= 45 or mins < 30 or pw >= 80:
        verdict, code = 'AMBER', 1
    else:
        verdict, code = 'GREEN', 0
    info = {'verdict': verdict, 'five_hour_used': p5, 'weekly_used': pw, 'burn_per_min': round(rate, 2),
            'minutes_left_at_burn': None if mins == float('inf') else round(mins, 1),
            'reading_age_min': round(age, 1), 'resets_at': datetime.fromtimestamp(resets).strftime('%H:%M') if resets else None}
    if '--json' in sys.argv:
        print(json.dumps(info))
    else:
        eta = 'n/a' if mins == float('inf') else f'{mins:.0f} min'
        print(f"BUDGET {verdict}: 5h {p5:.0f}% used, week {pw:.0f}% used, burn {rate:.1f}%/min, ~{eta} left at this burn (reading {age:.0f} min old; 5h resets {info['resets_at']})")
        if code == 2:
            print('  -> run:  powershell -ExecutionPolicy Bypass -File tools\\ship_detached.ps1   (it keeps running if this session is cut off)')
        elif code == 1:
            print('  -> finish the item in hand, verify it, start nothing new.')
    return code


if __name__ == '__main__':
    sys.exit(main())
