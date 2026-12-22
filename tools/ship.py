"""Release writer. Reentrant by completed step, immutable by artifact."""
from pathlib import Path
import json,os,subprocess as sp,sys,zipfile,shutil,time,hashlib
root=Path(__file__).resolve().parents[1]
os.chdir(root)
v=Path('VERSION').read_text().strip()
tag='v'+v.replace('.','_')
out=Path('_out/ship-'+tag)
out.mkdir(parents=True,exist_ok=True)
status=out/'SHIP_STATUS.txt'
stem='cold-return-'+tag
arts=[Path(stem+x) for x in ['-itch.zip','_FULL.zip','_ARCHIVE_FULL.zip','-win-unpacked.zip','-win64.exe']]
dist=Path('dist-desktop')
unpacked=dist/'win-unpacked'
exe=dist/f'ColdReturn-v{v}.0-win64.exe'
promo=Path('promo/v'+v)
receipt=Path('SHIP_RECEIPT_'+tag+'.md')
def say(s,red=False):
 print(('\033[1;31m' if red else '\033[1;34m')+s+'\033[0m',flush=True)
 with status.open('a',encoding='utf8') as f:print(s,file=f,flush=True)
def files(folder):
 return [p for p in Path(folder).rglob('*') if p.is_file() and not set(p.parts)&{'__pycache__','node_modules','Intermediate','Saved','.git'}]
def archive(n,paths,base='.'):
 dest=arts[n]
 if dest.exists():
  assert (out/(dest.name+'.ok')).exists(),dest
  return
 tmp=out/(dest.name+'.partial')
 with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=2) as z:
  for p in sorted(paths):
   z.write(p,p.relative_to(base).as_posix(),zipfile.ZIP_STORED if p.suffix.lower() in {'.opus','.zip','.mp4','.mkv','.png','.jpg'} else zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(tmp) as z:
  assert z.testzip() is None
  if not n:assert 'index.html' in z.namelist()
 tmp.rename(dest); (out/(dest.name+'.ok')).touch()
 print(dest,dest.stat().st_size,flush=True)
def run(*args,limit=360):
 sp.run(args,check=True,timeout=limit)
def phase(n):
 if n==1:
  assert not any(p.exists() for p in arts+[receipt])
  assert json.loads(Path('package.json').read_text())['version']==v+'.0'
  assert ("version='"+v+"'") in Path('live/src/counts.js').read_text()
  for folder in ['battery','smoke']:
   assert ' / 0 not' in Path('_out',folder+'-v'+v.replace('.',''),'SUMMARY').read_text()
  assert (promo/'STILLS_RECEIPT.json').exists() and (promo/'gameplay_300s.mp4').stat().st_size<50_000_000
 if n==2:
  sizes=[p.stat().st_size for p in files('live')]
  print(len(sizes),'files',sum(sizes),'bytes',flush=True)
  assert len(sizes)<=1000 and sum(sizes)<500_000_000 and max(sizes)<150_000_000
 if n==3:
  archive(0,files('live'),'live')
  full=[p for p in Path('.').iterdir() if p.is_file() and p.suffix not in {'.zip','.exe'} and not p.name.startswith('SHIP_RECEIPT')]
  for f in ['live','tools','desktop','build','docs','wat','zig','ue5']:full+=files(f)
  archive(1,full)
  archive(2,full+files('_playbooks')+files('speech_src')+files('swarm/claude')+files(promo)+files('_out/battery-v'+v.replace('.',''))+files('_out/smoke-v'+v.replace('.','')))
 if n==4:
  os.environ['CSC_IDENTITY_AUTO_DISCOVERY']='false'
  run('npm.cmd','run','dist','--','--publish','never',*(['--config.electronDist=_out/runtime'] if Path('_out/runtime/electron.exe').exists() else []))
 if n==5:
  with exe.open('rb') as f:assert f.read(2)==b'MZ' and exe.stat().st_size>150_000_000
 if n==6:run('node','tools/win/verify_asar.cjs')
 if n==7:
  archive(3,files(unpacked),unpacked)
  with exe.open('rb') as f,arts[4].open('xb') as t:shutil.copyfileobj(f,t,1024*1024)
  assert exe.stat().st_size==arts[4].stat().st_size
 if n==8:
  path=(out/'probe.json').resolve()
  os.environ['COLD_PROBE']=str(path)
  run(str((unpacked/'Cold Return.exe').resolve()),'--probe','--mute-audio',limit=105)
  p=json.loads(path.read_text());print(p);assert p['ok'] and p['packaged']
 if n==9:
  lines=['# Cold Return '+tag,'','| Artifact | Bytes | SHA-256 |','|---|---:|---|']
  for p in arts:
   with p.open('rb') as f:lines.append(f'| {p} | {p.stat().st_size} | {hashlib.file_digest(f,"sha256").hexdigest()} |')
  notes=out/'RECEIPT_NOTES.md'  # version-specific facts; the old fixed line is only the fallback
  lines+=['',notes.read_text(encoding='utf8').strip() if notes.exists() else 'Unsigned Windows x64. Local builds only. Pylon prize status unverified. UE Editor build failed before compilation. Native C parity verified separately.','', (out/'probe.json').read_text()]
  with receipt.open('x',encoding='utf8') as f:f.write('\n'.join(lines))
steps='preflight budget zips dist portable asar depot probe receipt'.split()
SHIP_TOTAL=len(steps)
for SHIP_DONE,step in enumerate(steps,1):
 n=SHIP_DONE
 done=out/(step+'.ok')
 if done.exists():continue
 if len(sys.argv)>1 and n>int(sys.argv[1]):break
 if n in [3,4,7,8]:say(f'[PRE-NOTE: TIME-INTENSIVE] {step} starting next (packaging or real executable test) ... (upcoming {n}/9)',True)
 try:phase(n)
 except Exception:
  say(f'[{time.strftime("%H:%M:%S")}] {step} exit=1 ({n}/9)',True);raise
 done.touch()
 say(f'[{time.strftime("%H:%M:%S")}] {step} exit=0 ({n}/9)')
 if n==9:say('SHIP DONE '+tag+' (9/9)')
