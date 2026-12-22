#!/usr/bin/env python3
"""claude • chronicle source extract (2026-12-21). Douglas: chronicle who held the primary seat and who did delegated
work, from every seat's conversation history. Reads the histories on this machine and writes each seat's user prompts
(Pacific time, first 260 characters) to _out/chronicle/<seat>.txt, plus the board's claim and ship lines. Lines that
carry a credential are skipped. Output stays local; the chronicle itself is written by hand from it.
"""
import json, re, os, glob
from datetime import datetime, timedelta, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '_out' / 'chronicle'; OUT.mkdir(parents=True, exist_ok=True)
PT = timezone(timedelta(hours=-8))
SKIP = re.compile(r'\bpwd\b|passw(or)?d|\btoken\b.{0,12}[:=]', re.I)   # lines that carry a credential are never copied
def pt(iso):
    return datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(PT).strftime('%m-%d %H:%M')
def clean(t):
    t = re.sub(r'<system-reminder>.*?</system-reminder>', '', t, flags=re.S)
    t = re.sub(r'<[^>]{1,40}>', '', t)
    return ' '.join(t.split())[:260]
def write(name, rows):
    rows = sorted(set(rows))
    (OUT / f'{name}.txt').write_text('\n'.join(f'{a} | {b}' for a, b in rows), encoding='utf8')
    print(name, len(rows), 'prompts', rows[0][0] if rows else '', '->', rows[-1][0] if rows else '')

# Claude Code (this project's sessions)
rows = []
for f in glob.glob(os.path.expanduser('~/.claude/projects/D--DPS-Phaser-Projects-Snowball-Winter-GenJam-2026-12-21-2026/*.jsonl')):
    for line in open(f, encoding='utf8'):
        try: d = json.loads(line)
        except Exception: continue
        if d.get('type') != 'user' or d.get('isMeta') or d.get('isCompactSummary') or 'toolUseResult' in d: continue
        c = d.get('message', {}).get('content')
        if isinstance(c, list): c = ' '.join(x.get('text', '') for x in c if isinstance(x, dict) and x.get('type') == 'text')
        if not isinstance(c, str) or not c.strip() or c.lstrip().startswith(('<command', '<local-command', 'Caveat:', '[Request interrupted')): continue
        if 'This session is being continued' in c or SKIP.search(c): continue
        t = clean(c)
        if t: rows.append((pt(d['timestamp']), t))
write('claude', rows)

# Codex: codex-primary (Astra) and the Codex support seat
for name, sid in [('codex-primary', '01a29918-36a9-76d0-83bd-cd0b1f969990'), ('codex', '01a2991e-df43-7112-82ab-2f433e0d9274')]:
    rows = []
    for f in glob.glob(os.path.expanduser(f'~/.codex/sessions/2026/12/*/rollout-*{sid}.jsonl')):
        for line in open(f, encoding='utf8'):
            try: d = json.loads(line)
            except Exception: continue
            p = d.get('payload', {})
            if d.get('type') == 'response_item' and p.get('type') == 'message' and p.get('role') == 'user':
                raw = ' '.join(x.get('text', '') for x in p.get('content', []) if isinstance(x, dict))
                if raw.lstrip().startswith(('# AGENTS.md', '<environment_context', '<user_instructions', '<turn_aborted', '<subagent')): continue
                t = clean(raw)
                if t and not SKIP.search(t): rows.append((pt(d['timestamp']), t))
    write(name, rows)

# Antigravity (Gemini, AGY)
rows = []
f = os.path.expanduser('~/.gemini/antigravity-cli/brain/7653b5ef-894e-4e9c-b5d0-166e0119537b/.system_generated/logs/transcript.jsonl')
for line in open(f, encoding='utf8'):
    try: d = json.loads(line)
    except Exception: continue
    if d.get('type') == 'USER_INPUT':
        t = clean(d.get('content', ''))
        if t and not SKIP.search(t): rows.append((pt(d['created_at']), t))
write('gemini', rows)

# The board: claims, handoffs, ships
lines = (ROOT / 'swarm' / 'BOARD.md').read_text(encoding='utf8').splitlines()
keep = [l[:300] for l in lines if re.search(r'PRIMARY|primary|SHIPPED|SHIP DONE|shipped|CLAIM|HANDOFF|ACK|assigned|release writer|stands down|^## ', l)]
(OUT / 'board.txt').write_text('\n'.join(keep), encoding='utf8'); print('board', len(keep), 'lines')
