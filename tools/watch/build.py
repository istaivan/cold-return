"""Rebuild the Astrometry Wasm and original ice survey plate with the DPS house tools."""
from pathlib import Path
import math,sys,shutil,subprocess
root=Path(__file__).resolve().parents[2]
house=Path('D:/DPS Polyasset UE5 Tool')
sys.path.insert(0,str(house))
from polyasset.formats import doi
from polyasset.formats.pixels import Image
work=root/'_out/astrometry'
for d in ['live','wat']:(work/d).mkdir(parents=True,exist_ok=True)
shutil.copy(root/'wat/signal.wat',work/'wat')
(work/'live/index.html').write_text('<html><body></body></html>')
subprocess.run(['D:/DPS Polyglot UE5 Tool/polyitch/target/release/polyitch.exe','build','--graft','--graft-html','live/index.html','--languages','wat','--no-wasm-opt'],cwd=work,check=True)
shutil.copy(work/'live/polyitch/pkg-wat/signal.wasm',root/'live/polyitch/pkg-wat')
dest=root/'live/watch'
dest.mkdir(exist_ok=True)
shutil.copy(house/'polyasset/js/doi.js',root/'live/polyasset')
# A seamless relief atlas. Dips and annular ridges become actual surface displacement.
import random
rng=random.Random(6355)
craters=[(rng.random()*math.tau,rng.uniform(-1.3,1.3),rng.uniform(.045,.25)) for _ in range(31)]
def pixel(x,y):
 lon=x/256*math.tau; lat=(y/127-.5)*math.pi
 h=sum(math.sin(lon*k+2*math.cos(lat*k))*math.cos(lat*k*1.7)/(k**.68) for k in [3,5,9,14,27,49,93])
 frost=math.sin(17*lat+3*math.sin(lon*5+h))
 for a,b,r in craters:
  if abs(lat-b)>1.3*r:continue
  d=math.hypot(math.remainder(lon-a,math.tau)*math.cos(b),lat-b)/r
  if d<1.3:h+=.53*math.exp(-((d-.94)*8)**2)-.7*max(0,1-d*d)
 t=int(max(0,min(255,134+(83*h+15*frost+rng.uniform(-18,18))*math.cos(lat))))
 return bytes((t,max(0,min(255,int(t+24*h+10*frost))),min(255,t+31),255))
img=Image(256,128,b''.join(pixel(x,y) for y in range(128) for x in range(256)))
data=doi.encode(img,indexed=False)
assert doi.decode(data).rgba==img.rgba
(dest/'rime.doi').write_bytes(data)
print('DOI relief plate verified',len(data))
