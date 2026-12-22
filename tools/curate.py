"""Select 200 edition-level PD or CC0 files, requiring a recorded file hash."""
from pathlib import Path
import json,hashlib,re
home=Path(__file__).resolve().parents[1]
library=home.parent
root=home/'live/assets/midi'
root.mkdir(exist_ok=True,parents=True)
pool={}
def add(path,title,composer,lic,url,digest):
    if not re.match(r'Public domain|CC0',lic,re.I) or not url.startswith('https://'): return
    data=path.read_bytes()
    assert data.startswith(b'MThd') and hashlib.sha256(data).hexdigest()==digest
    score=sum(1 for k in 'night moon star season winter dream march minor sonata snow adagio opus storm autumn air nocturne serenade'.split() if k in title.lower())
    pool[digest]=(score,path,title,composer,lic,url)
ptah=next(library.glob('WE COME*/live/src/midi'))
for line in (ptah/'LICENSES.md').read_text('utf8').splitlines():
    if line.startswith('| ptah-'):
        _,file,title,by,_,lic,url,h,n=[c.strip(' '+chr(96)) for c in line.strip('|').split('|')]
        add(ptah/file,title,by,lic,url,h)
snow=next(library.glob('Weekly AI*/live'))
for r in json.loads((snow/'cabinetdb.js').read_text('utf8').split(' = ',1)[1].strip(' ;\n')):
    add(snow/r['file'],r['title'],r['composer'],r['licence'],r['source'],r['sha256'])
db=[]
lines=['# The far receiver • file-level sources','', 'Local editions from the DPS shelf, unmodified. Gutenberg statements refer to the USA.','']
for digest in sorted(pool,key=lambda d:(-pool[d][0],d))[:200]:
    _,path,title,by,lic,url=pool[digest]
    f=f'{len(db)+1:03}.mid'
    (root/f).write_bytes(path.read_bytes())
    db.append(dict(title=title,composer=by,file='assets/midi/'+f,licence=lic,source=url,sha256=digest))
    lines.append(f'- {f} • {title} • {by} • {lic} • {url} • {digest}')
print(len(db),'selected from',len(pool))
assert len(db)==200
(root/'LICENSES.md').write_text('\n'.join(lines),'utf8')
(home/'live/mididb.js').write_text('window.COLD_MIDI = '+json.dumps(db,ensure_ascii=False,indent=1)+';\n','utf8')
