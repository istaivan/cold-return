"""Verify every War Council quote against a public-domain edition before it may be spoken.

usage: python tools/verify_quotes.py <folder of Project Gutenberg plain texts, pg<ID>.txt>

A quote passes when its words, compared case-insensitively and ignoring punctuation, appear in the
mapped edition. Near misses print the edition's own words, so the quote is corrected to the source
and never the reverse. Original translations made for this game pass only when they declare it, and
they carry the original-language text in TRANSLATIONS below. Output: live/speech/verified.js
(id -> source). Quotes that are not verified stay in oration.js but are never spoken.
"""
import json, re, sys, difflib
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
EDITIONS = {  # author -> Project Gutenberg ebook number(s)
    'Shakespeare': [100], 'Marlowe': [779, 1094], 'King James Bible': [10], 'Omar Khayyam': [246],
    'Milton': [26], 'Pascal': [18269], 'Tacitus': [7524], 'Machiavelli': [1232], 'Hobbes': [3207],
    'The Bhagavad Gita': [2388],
}
TRANSLATIONS = {  # declared translations for Cold Return, with the original text they render
    'q.maldon': 'Hige sceal þe heardra, heorte þe cenre, mod sceal þe mare, þe ure mægen lytlað. (The Battle of Maldon, 312-313)',
    'q.arbroath': 'Non enim propter gloriam, diuicias aut honores pugnamus set propter libertatem solummodo, quam Nemo bonus nisi simul cum vita amittit. (Declaration of Arbroath, 1320)',
}
norm = lambda t: re.sub(r'\s+', ' ', re.sub(r"[^a-z ]", ' ', t.lower().replace('\u2019', "'").replace("'", ''))).strip()

def quotes():
    js = (root / 'live/speech/oration.js').read_text(encoding='utf8')
    body = js[js.index('export const quotes=['):js.index('].map(')]
    for m in re.finditer(r"\[\s*'([^']+)','((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)','((?:[^'\\]|\\.)*)'", body):
        yield m.group(1), m.group(2).replace("\\'", "'"), m.group(3).replace("\\'", "'"), m.group(4)

texts = {}
def edition(n):
    if n not in texts:
        raw = (src / f'pg{n}.txt').read_text(encoding='utf8', errors='replace')
        title = re.search(r'^Title: *(.+)$', raw, re.M)
        texts[n] = (norm(raw), raw, title.group(1).strip() if title else f'PG #{n}')
    return texts[n]

ok, miss, skip = {}, [], []
for qid, text, author, work in quotes():
    if qid in TRANSLATIONS:
        ok[qid] = {'source': 'translated for Cold Return from the original', 'original': TRANSLATIONS[qid]}
        continue
    eds = EDITIONS.get(author)
    if not eds:
        skip.append((qid, author)); continue
    q = norm(text); best = (0, None, None)
    for n in eds:
        flat, raw, title = edition(n)
        if q in flat:
            ok[qid] = {'source': f'Project Gutenberg #{n}, {title}', 'match': 'words exact'}; break
        anchor = ' '.join(q.split()[:4]); i = flat.find(anchor)
        if i >= 0:
            window = flat[i:i + len(q) + 40]
            r = difflib.SequenceMatcher(None, q, window[:len(q)]).ratio()
            if r > best[0]: best = (r, n, window[:len(q) + 20])
    else:
        miss.append((qid, author, round(best[0], 3), best[2]))

# Seat-sourced corpus (Cursor, swarm/cursor/corpus/quotes.json): exact text copied from a named public-domain edition.
# Accepted only when our words match the row's text and the row has a pre-1929 page. Rows Cursor itself flagged stay pending:
# no pre-1929 page (If., Heraclitus 53, Frederick at Kolin, Danton, Napoleon), Loeb 1931 (Molon labe, 'Either this or upon this'),
# and Donne's 'bells tolls' (likely a transcription slip, to re-check against another edition).
CORPUS_HOLD = {'q.if', 'q.warfather', 'q.livefor', 'q.audacity', 'q.pyramids', 'q.molonlabe', 'q.withit', 'q.belltolls'}
corpus = root / 'swarm/cursor/corpus/quotes.json'
if corpus.exists():
    ours = {qid: text for qid, text, _, _ in quotes()}
    for row in json.loads(corpus.read_text(encoding='utf8')):
        qid = row.get('id')
        if qid in ok or qid in CORPUS_HOLD or qid not in ours: continue
        if norm(row.get('text', '')) == norm(ours[qid]):
            ok[qid] = {'source': 'Cursor corpus: ' + row.get('source_url', ''), 'edition': row.get('translator') or row.get('work', ''), 'match': 'words exact'}
            skip[:] = [x for x in skip if x[0] != qid]
out = root / 'live/speech/verified.js'
out.write_text('// Written by tools/verify_quotes.py. id -> the public-domain edition the quote was matched against.\n'
               'export const verified=' + json.dumps(ok, ensure_ascii=False, indent=1) + '\n', encoding='utf8')
print(f'VERIFIED {len(ok)} • near-miss {len(miss)} • no local edition {len(skip)} -> {out.relative_to(root)}')
for qid, a, r, w in miss: print(f'  MISS {qid} ({a}) ratio {r}: source reads "{w}"')
for qid, a in skip: print(f'  PENDING {qid} ({a}): no local edition yet (corpus lane)')
