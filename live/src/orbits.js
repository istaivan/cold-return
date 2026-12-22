// Phaser Canvas renderer. All curves and marks use a compressed radial display scale.
import {roll,math,surveyed,wake} from './sim.js'
import {byId} from '../comet/catalog.js'
const tau=Math.PI*2, ice='#85f4fa', fire='#ff936c', white='#f6f4e9'
let ink,stars,rocks,atlas,modAtlas
const at=(x,y,r,color)=>{
  ink.fillStyle=color;ink.beginPath();ink.arc(x,y,r,0,tau);ink.fill()
}
function glow(x,y,r,color) {
  const g=ink.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  at(x,y,r,g)
}
function path(pts,color,width=1,dash=[]){
  ink.beginPath();ink.strokeStyle=color;ink.lineWidth=width;ink.setLineDash(dash)
  for(const [x,y] of pts)ink.lineTo(x,y)
  ink.stroke();ink.setLineDash([])
}
function label(x,y,txt,color,size=13){
  ink.fillStyle=color;ink.font='bold '+size+'px Consolas, monospace';ink.fillText(txt,x,y)
}
function planet(x,y,r,color,ring=false) {
  glow(x,y,r*2,color+'44')
  const g=ink.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r)
  g.addColorStop(0,'#fff6de');g.addColorStop(.34,color);g.addColorStop(.93,'#142641');g.addColorStop(1,color)
  at(x,y,r,g)
  if(ring){
    ink.beginPath();ink.ellipse(x,y,1.8*r,.36*r,-.31,0,tau)
    ink.strokeStyle=color+'bb';ink.lineWidth=2;ink.stroke()
  }
}
function ship(x,y,scale,color,a){
  ink.save();ink.translate(x,y);ink.rotate(a);ink.scale(scale,scale)
  path([[-26,0],[-4,0]],color+'88',2)
  if(atlas)for(const l of atlas.lines)path([[l[0],l[1]],[l[2],l[3]]],color,1.5)
  ink.restore()
}
function orbit(s,now,tilt) {
  // True inclination (degrees) under the view tilt, auto-fitted so a steep or polar orbit stays on the chart.
  const base=a=>66+322*Math.log(1+a*1.5)/Math.log(1+s.outer*1.5)
  const fit=Math.min(1,215/Math.max(1,...s.planets.map(b=>base(b.a)*Math.abs(Math.sin(tilt-b.tilt*Math.PI/180)))))
  const scale=a=>base(a)*fit
  const pt=(a,ang,inc)=>{const R=scale(a),x=R*Math.cos(ang),y=R*Math.sin(ang);return [449+x,355+y*Math.sin(tilt-inc*Math.PI/180)-x*.112]}
  const pos=b=>pt(b.a,b.phase+tau*(s.t%b.period)/b.period,b.tilt)
  const ends=[]
  for(const [a,txt] of [[s.belt,'KUIPER'],[s.dust,'ORE BELT']]){
    for(const [q,r,h] of rocks){
      const [x,y]=pt(a*(.85+.3*r),q,h*10)
      at(x,y,.45+r*.8,txt==='KUIPER'?'#8aabc688':'#deb27b99')
    }
    const [x,y]=pt(a,2.5,0);label(x-18,y+12,txt,'#94a6b9',11)
  }
  for(const b of s.planets){
    const color=b.side===0?ice:b.side===1?fire:({Gas:'#f1c69a',Ice:'#74c9ef',Ocean:'#589acf',Ringed:'#edb17e',Iron:'#cc9483',Basalt:'#a882bd'})[b.kind]
    path(Array.from({length:121},(_,i)=>pt(b.a,i*tau/120,b.tilt)),color+(b.side===-1?'42':'99'),1)
    const [x,y]=pos(b)
    if(b.side>=0){ends[b.side]=[x,y];continue}
    planet(x,y,b.kind==='Gas'?13:8,color,b.kind==='Ringed')
    for(let j=0;j<Math.min(4,b.moons);j++)at(x+Math.cos(j*2+now*.0003)*15,y+Math.sin(j*2+now*.0003)*4,1.6,'#d4e5f1')
  }
  for(const [i,b] of s.stars.entries()){
    const a=i*tau/s.stars.length+now*.00014,d=s.stars.length>1?26:0
    const x=449+d*Math.sin(a),y=355+d*Math.cos(a)*.68
    glow(x,y,116,b.color+'aa');glow(x,y,46,b.color);at(x,y,d?9:17,b.color);at(x-1,y-1,d?7:14,'#fff7d6')
    path([[x-67,y],[x+67,y]],b.color+'88')
  }
  for(const [i,[x,y]] of ends.entries()){
    const color=i?fire:ice
    planet(x,y,17,color)
    ink.strokeStyle=color;ink.beginPath();ink.arc(x,y,24+Math.sin(now*.003)*2,0,tau);ink.stroke()
    const xx=Math.max(32,Math.min(750,x+(x>630?-145:38))),yy=y+(i===1?35:-26)
    path([[x,y],[xx+(x>630?102:0),yy]],color+'99')
    ink.fillStyle='#071526ee';ink.fillRect(xx-5,yy-17,111,43)
    label(xx,yy,(i?'RIVAL':'HOME')+' / '+s.civs[i].hp,color)
    label(xx,yy+17,s.civs[i].name.toUpperCase(),white,15)
  }
  for(const f of s.flight){
    const [x,y]=ends[f.side],[u,v]=ends[1-f.side],color=f.side?fire:ice
    const curve=t=>[x+(u-x)*t+Math.sin(t*Math.PI)*f.tilt*2,y+(v-y)*t+Math.sin(Math.PI*t)*(f.side?119:-119)]
    const p=(s.t-f.start)/(f.end-f.start)
    path(Array.from({length:81},(_,i)=>curve(i/80)),color+'88',1.4,[5,6])
    const q=curve(p)
    // Outgassing: tails point away from the star and wake as starlight grows (art curves from the comet pack).
    const look=byId(f.cls).look,active=Math.min(1.3,wake(s,f))
    if(active>.03){
      const dx=q[0]-449,dy=q[1]-355,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,len=16+170*active,alpha=Math.round(Math.min(230,40+260*active)).toString(16).padStart(2,'0')
      for(const [hue,bend,w,on] of [[look.ionTint||'#9fd4ff',0,1.6,look.ion],['#ffd9a0',.34,3.4,look.dust],['#ffd84a',.16,1.2,look.sodium||0]]){
        if(!on)continue
        const ex=q[0]+(ux*Math.cos(bend)-uy*Math.sin(bend))*len,ey=q[1]+(uy*Math.cos(bend)+ux*Math.sin(bend))*len
        const g=ink.createLinearGradient(q[0],q[1],ex,ey);g.addColorStop(0,hue+alpha);g.addColorStop(1,hue+'00')
        ink.strokeStyle=g;ink.lineWidth=w+5*active;ink.beginPath();ink.moveTo(q[0],q[1])
        ink.quadraticCurveTo(q[0]+ux*len*.55,q[1]+uy*len*.55,ex,ey);ink.stroke()
      }
      glow(q[0],q[1],(20+46*active)*look.coma,(look.tint||'#dff4ff')+alpha)
    }
    for(let j=1;j<35;j++)at(...curve(Math.max(0,p-j*.004)),4-j*.1,color+Math.round((35-j)*5).toString(16).padStart(2,'0'))
    glow(...q,24,color);at(...q,4,white)
    label(q[0]+9,q[1]-8,(f.end-s.t)+' y',color)
  }
  for(const [i,c] of s.civs.entries()){
    for(let j=0;j<c.mines;j++){
      const [x,y]=pt(s.dust,j*2.4+i*Math.PI,0)
      ink.fillStyle=i?fire:ice;ink.fillRect(x-3,y-3,7,7)
    }
    for(let j=0;j<Math.min(7,c.ships);j++)ship(ends[i][0]+Math.cos(now*.0004+j)*46,ends[i][1]+Math.sin(now*.0004+j)*39,.55,i?fire:ice,now*.0004+j+1.57)
  }
}
function battle(s,t){
  const u=t*.001
  glow(100,570,520,'#3787ae88');glow(1100,180,440,'#aa5f5077')
  planet(866,384,179,'#b57151',true)
  for(let i=0;i<2;i++){
    const color=i?fire:ice,d=i?-1:1
    for(let j=0;j<Math.min(s.civs[i].ships,18);j++){
      const a=j*11.8+i*5,x=640-d*(222+125*Math.sin(a+u*.7)),y=344+Math.sin(a*3+u)*115
      const b=y+Math.sin(a+u*3)*50
      ship(x,y,1+j%3*.44,color,i?Math.PI:0)
      const p=(u*1.5+j*.237)%1
      path([[x+d*430*p,y],[x+d*(430*p+36),b*.1+y*.9]],color,2)
      if(p>.87)glow(x+d*430*p,y,40,color)
    }
    label(275+i*625,193,s.civs[i].ships+' SHIPS',color,18)
  }
}
export function boot(container,frame){
  const src={rng:741}
  stars=Array.from({length:1750},()=>[roll(src)*1280,roll(src)*720,roll(src),roll(src)])
  rocks=Array.from({length:700},()=>[roll(src)*tau,roll(src),roll(src)-.5])
  return new Phaser.Game({type:Phaser.CANVAS,parent:container,width:1280,height:720,transparent:true,
    banner:false,audio:{noAudio:true},fps:{target:40,forceSetTimeOut:true},scene:{
      preload(){this.load.text('hull','assets/cutter.dxf');this.load.text('modhull','assets/ships_modular.dxf')},
      create(){
        atlas=decodeDXF(this.cache.text.get('hull'))
        modAtlas=decodeDXF(this.cache.text.get('modhull'))
        const surf=this.textures.createCanvas('display',1280,720)
        ink=surf.getContext()
        this.add.image(0,0,'display').setOrigin(0)
        this.ready=true
      },
      update(t,dt){
        if(!this.ready)return
        const {s,tilt,mode}=frame(dt)
        ink.clearRect(0,0,1280,720)
        if(mode==='play'||mode==='battle'){
          ink.fillStyle='#040d1b';ink.fillRect(0,0,1280,720)
          glow(500,360,590,'#15355699');glow(0,530,460,'#23506a50')
          for(const [x,y,r,h] of stars)at(x,y,.3+r*r*1.15,h>.8?'#ffd3a4aa':'#a4d2f8aa')
          if(mode==='battle')battle(s,t)
          else orbit(s,t,tilt)
        }else if(mode==='title'){
          for(const [x,y,r,h] of stars.slice(0,180))
            at((x+t*.008*h)%1280,(y+t*.01*r)%720,r*1.3,'#eefbff92')
        }
      }
    }})
}
export function selfCheck(){return atlas?.lines.length===9&&modAtlas?.lines.length>=12&&ink?.canvas.width===1280}
