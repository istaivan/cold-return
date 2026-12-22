"""Build only changed archive clips, preserving every species pack. Pass a PG cache to refresh local witnesses."""
from pathlib import Path
import re, json, hashlib, subprocess as sp, sys, unicodedata
root=Path(__file__).resolve().parents[1]
src=root/'tools/readings.txt'
out=root/'live/speech'
cache=root/'speech_src/archive'
cache.mkdir(exist_ok=True)
def norm(s):
 return ' '+re.sub('[^a-z]+',' ',s.lower().replace('’','').replace("'","")).strip()+' '
witness=src.with_suffix('.json')
proof={} if len(sys.argv)>1 else json.loads(witness.read_text('utf8'))
books={}
seen=set(map(norm,json.loads(sp.check_output(['node','--input-type=module','-e',"import {quotes} from './live/speech/oration.js'; console.log(JSON.stringify(quotes.filter(x=>!x.archive).map(x=>x.t)))"],cwd=root))))
rows=[]
for line in src.read_text('utf8').splitlines():
 if line.startswith('# '):
  author,work,book=line[2:].split('|')
  continue
 if not line:continue
 tag,t=line.split('|')
 if norm(t) in seen:continue
 url=book
 if book.isnumeric():
  url='https://www.gutenberg.org/ebooks/'+book
  if len(sys.argv)>1:
   if book not in books:books[book]=norm((Path(sys.argv[1])/('pg'+book+'.txt')).read_text('utf8'))
   if norm(t) in books[book]:proof[t]=book
  if proof.get(t)!=book:print('unmatched',t,flush=True);continue
 elif not url.startswith('https://'):raise ValueError(url)
 seen.add(norm(t))
 rows.append(dict(tag=tag,t=t,a=author,w=work,url=url))
if len(sys.argv)>1:witness.write_text(json.dumps(proof,indent=1,ensure_ascii=False),'utf8')
for t in ["Never you mind, young lass. Just a flesh wound. Now, where was I?","A little less sleeve, Commander. I still have the floor.","Belay that stretcher. Fetch me a better bulkhead.","The enemy has asked to interrupt. Permission denied.","Easy, Number One. My good side is still on the air.","Stand down, medic. That beam only shortened my address."]:
 rows.append(dict(tag='graze',t=t,a='Fleet command',w='Cold Return',url=''))
pack=bytearray()
for n,q in enumerate(rows):
 text=unicodedata.normalize('NFKD',q['t'].replace('’',"'").replace(' / ',' ')).encode('ascii','ignore')
 voice='slt' if q['a'].startswith('Fanny') else 'awb' if q['a'].startswith(('John','Thomas','Oliver','Richard','Fleet')) else 'rms'
 key=hashlib.sha256(voice.encode()+b'-radio-v1'+text).hexdigest()[:20]
 clip=cache/(key+'.opus')
 if not clip.exists():
  (cache/'speech.txt').write_bytes(text)
  raw=sp.check_output(['ffmpeg','-nostdin','-v','error','-f','lavfi','-i','flite=textfile=speech.txt:voice='+voice,'-af','highpass=f=110,lowpass=f=3700,acompressor=threshold=0.08:ratio=3:makeup=2,apad=pad_dur=0.18','-ar','48000','-c:a','libopus','-b:a','44k','-f','ogg','pipe:1'],cwd=cache,timeout=25)
  clip.write_bytes(raw)
 b=clip.read_bytes()
 assert b.startswith(b'OggS') and b'OpusHead' in b
 dur=round(int.from_bytes(b[b.rindex(b'OggS')+6:][:8],'little')/48000,3)
 assert .5<dur<30,(q,dur)
 q.update(id='archive.'+key,reader=voice,clip=[len(pack),len(b),dur])
 pack+=b
 if n%15==0:print('ARCHIVE',n+1,'/',len(rows),flush=True)
(cache/'speech.txt').unlink(missing_ok=True)
assert len(rows)>85 and len({q['id'] for q in rows})==len(rows)
(out/'voice/archive.pack').write_bytes(pack)
(out/'readings.js').write_text('export const records='+json.dumps(rows,indent=1,ensure_ascii=False)+'\n','utf8')
print('READINGS DONE',len(rows)-6,'quotes + 6 interruptions',len(pack),'bytes')
