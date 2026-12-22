from pathlib import Path
from collections import Counter
import json
counts=Counter()
for base in ['tools','live','wat','zig','desktop','ue5/Source']:
 for p in Path(base).rglob('*'):
    lang={'.js':'JavaScript','.mjs':'JavaScript','.cjs':'JavaScript','.py':'Python','.c':'C','.cpp':'C++','.h':'C++','.cs':'C#','.wat':'WAT','.zig':'Zig','.css':'CSS','.html':'HTML','.sh':'Bash'}.get(p.suffix)
    if not lang or 'vendor' in p.parts or 'polyasset' in p.parts or 'polyitch' in p.parts or p.name in ['mididb.js','musicdb.js','counts.js'] or ('ue5' in p.parts and p.suffix=='.c'):continue
    counts[lang]+=len(p.read_text('utf8',errors='replace').splitlines())
v=Path('VERSION').read_text().strip()
Path('live/src/counts.js').write_text("export const version='"+v+"', counts="+json.dumps(counts)+"\n")
print(v,counts)
