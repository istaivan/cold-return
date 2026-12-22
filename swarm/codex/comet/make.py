"""Cold Return comet materials. Python 3.11 and the local Polyasset library."""
from pathlib import Path
from math import sin, cos, exp, sqrt, pi, hypot, tau
from random import Random
import json, sys, os, zlib, struct
sys.path.insert(0, os.getenv("POLYASSET_ROOT", "D:/DPS Polyasset UE5 Tool"))
from polyasset import foley, crystal
from polyasset.formats import doi, doa, audio
from polyasset.formats.pixels import Image

out = Path(__file__).resolve().parent / 'assets'
out.mkdir(exist_ok=True)
inventory = {}
rng = Random(20261221)
grid = [rng.uniform(-1, 1) for _ in range(65536)]

def noise(x,y):
    a,b=int(x+1024),int(y+1024)
    u,v=x+1024-a,y+1024-b
    u,v=u*u*(3-2*u),v*v*(3-2*v)
    i=(a+b*256)&65535
    return ((1-u)*grid[i]+u*grid[(i+1)&65535])*(1-v)+((1-u)*grid[(i+256)&65535]+u*grid[(i+257)&65535])*v

def chunk(k,b):
    return struct.pack('>I',len(b))+k+b+struct.pack('>I',zlib.crc32(k+b))

def still(name,w,h,pixel):
    raw=bytes(c for y in range(h) for x in range(w) for c in pixel(x,y))
    native=doi.encode(Image(w,h,raw),indexed=False)
    assert doi.decode(native).rgba==raw and max(raw[3::4])>90
    (out/(name+'.doi')).write_bytes(native)
    rows=b''.join(b'\0'+raw[i:i+w*4] for i in range(0,len(raw),w*4))
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))
    (out/(name+'.png')).write_bytes(png+chunk(b'IDAT',zlib.compress(rows,9))+chunk(b'IEND',b''))
    inventory[name]=dict(width=w,height=h)

def clamp(t):return max(0,min(255,int(t)))
empty=(0,0,0,0)
def nucleus():
    # Height field of a contact binary, pitted at six different spatial scales.
    n=384
    z=[0.]*(n*n)
    for y in range(1,n-1):
        for x in range(1,n-1):
            a=x-154
            b=y-218
            d=max(126**2-(a*.97)**2-(b*1.12)**2,85**2-((x-270)*.95)**2-(y-133)**2)
            if d < -5000:continue
            d+=3800*noise(x/68,y/68)+1250*noise(x/32,y/32)+460*noise(x/9,y/9)
            if d<=0:continue
            z[y*n+x]=sqrt(d)+sum(f*.42*noise(x/f,y/f) for f in (28,13,6,3,1))
    def rock(x,y):
        i=y*n+x
        if z[i]<=0:return empty
        dx=(z[i+1]-z[i-1])*.5
        dy=(z[i+n]-z[i-n])*.5
        light=max(0,(dx*.87+dy*.39+.25)/sqrt(1+dx*dx+dy*dy))
        shadow=any(z[i-k-n*(k//2)]>z[i]+k*.32 for k in (3,7,13,24,41,65) if x>k and y>k)
        albedo=.65+.25*noise(x/20,y/20)+.2*noise(x/3,y/3)
        v=albedo*(.16 if shadow else 1)*light
        rim=max(0,-dx*.6-dy*.2)/sqrt(1+dx*dx+dy*dy)
        return (clamp(12+273*v+17*rim),clamp(24+255*v+48*rim),clamp(38+224*v+73*rim),255)
    still('nucleus',n,n,rock)

def plume(kind,x,y):
    # Emitter at the left centre. Spread different grains along curved streamlines.
    t=(x+.5)/512
    v=(y-95.5)/96
    dust=kind=='dust'
    jet=kind=='vent'
    centre=(.60*t*t if dust else 0 if jet else .022*sin(15*t)*t)
    width=.027+t*(.29 if dust else .50 if jet else .10)
    a=(v-centre)/width
    if abs(a)>3.2:return empty
    grain=noise(t*4,a*9)*.25+noise(t*12,a*26)*.18+noise(t*28,a*60)*.09
    intensity=(exp(-a*a*2.2)+.24*exp(-a*a*.48))*(.79+grain)
    intensity*=min(1,t*28)*(1-t)**(1.6 if jet else .87)
    rgb=(255,199,138) if dust else (181,244,255) if jet else (92,181,255)
    return (*rgb,clamp(intensity*240))

def sounds():
    # Instrument-panel sonifications. Gas in vacuum is not an audible recording.
    rate=foley.RATE
    for j,(name,src,notes,duration) in enumerate([
        ('survey','squeak',[554,831,1108],.58),('vent-open','wind',[196,294,392],1.22),
        ('grains','crunch',[1244,1661],.39),('fracture','scrape',[147,110,73],.78),
        ('ion-lock','squeak',[330,660,990,1320],.84),('contact','thump',[110,55,220],1.08),
        ('frost','crunch',[1319,988,659],.84),('return','wind',[220,330,440,659],1.52)]):
        f=foley.KINDS[src]
        buf=f(421+j,seconds=duration) if src=='wind' else f(421+j)
        bed=audio.samples_i16(audio.Sound(rate,1,buf))
        signal=[]
        for i in range(int(rate*duration)):
            t=i/rate
            tone=0
            for k,hz in enumerate(notes):
                a=t-k*duration*.122
                if a>0:tone+=(sin(tau*hz*a)+.12*sin(tau*hz*2.012*a))*min(1,a/.009)*exp(-a*6/duration)
            sample=bed[i] if i<len(bed) else 0
            signal.append(round((sample*.27+tone*4100)*min(1,t/.003,(duration-t)/.07)))
        sound=audio.from_i16(signal,rate,1)
        encoded=doa.encode(sound)
        decoded=audio.samples_i16(doa.decode(encoded))
        assert len(decoded)==len(signal) and 2000<max(map(abs,decoded))<30000
        assert sum((a-b)**2 for a,b in zip(decoded,signal))<.06*sum(a*a for a in signal)
        (out/(name+'.doa')).write_bytes(encoded)
        audio.write_wav(sound,out/(name+'.wav'))
        inventory[name]=dict(rate=rate,seconds=duration,foley=src)

if __name__=='__main__':
    nucleus()
    for kind in ('dust','plasma','vent'):
        still(kind,512,192,lambda x,y:plume(kind,x,y))
    still('coma',256,256,lambda x,y:(104,225,239,clamp(220*max(0,1-hypot(x-128,y-128)/128)**2.9)))
    for i in (0,1,2,5):
        name,a,b,g=crystal.REGIMES[i]
        ice=crystal.to_image(crystal.grow(49,260,a,b,g),3,(0,0,0,0))
        still('frost-'+str(i),ice.width,ice.height,lambda x,y:ice.rgba[(y*ice.width+x)*4:(y*ice.width+x+1)*4])
    sounds()
    (out/'catalog.json').write_text(json.dumps(inventory,indent=2)+'\n',encoding='utf8')
    print('POLYASSET OK',len(inventory),'paired materials')
