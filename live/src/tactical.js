// Cold Return • tactical display. PLAN looks down on the system (log radius).
// ELEVATION looks along the line of nodes, so each orbit is a line at its true inclination to the inner world's plane.
// A polar setup stands upright here at a glance. Readouts give what a commander watches. Pure 2D canvas, no state writes.
import {surveyed,math} from './sim.js'
import {byId} from '../comet/catalog.js'
const ice='#85f4fa',fire='#ff936c',tau=Math.PI*2,W=236,H=156
const font=(px,w='bold')=>w+' '+px+'px Consolas, monospace'
export function draw(cv,s,now){
  const x=cv.getContext('2d'),k=cv.width/W
  x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,W,H)
  x.fillStyle='#04101fe8';x.fillRect(0,0,W,H)
  x.strokeStyle='#2b5874';x.lineWidth=1;x.strokeRect(.5,.5,W-1,H-1)
  x.font=font(8);x.fillStyle='#78b4cf';x.fillText('TACTICAL',6,10)
  x.fillStyle='#4f7f99';x.fillText('PLAN',88,10);x.fillText('ELEVATION',170,10)
  const inner=s.planets.find(p=>p.side===1),R=a=>52*Math.log(1+a)/Math.log(1+s.outer)
  const ang=b=>b.phase+tau*(s.t%b.period)/b.period
  const sweep=(now*.0012)%tau
  // PLAN pane
  const cx=62,cy=72
  x.save();x.beginPath();x.rect(6,14,112,116);x.clip()
  x.strokeStyle='#18364c';for(let r=13;r<=52;r+=13){x.beginPath();x.arc(cx,cy,r,0,tau);x.stroke()}
  const g=x.createRadialGradient(cx,cy,0,cx,cy,54);g.addColorStop(0,'#3fd2ff00');g.addColorStop(1,'#3fd2ff22')
  x.fillStyle=g;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,54,sweep-.5,sweep);x.fill()
  x.setLineDash([1,2]);x.strokeStyle='#8aabc655';x.beginPath();x.arc(cx,cy,R(s.belt),0,tau);x.stroke()
  x.strokeStyle='#deb27b55';x.beginPath();x.arc(cx,cy,R(s.dust),0,tau);x.stroke();x.setLineDash([])
  const plan={}
  const [a,bCiv]=s.civs,intel=surveyed(s)
  for(const b of s.planets){
    const r=R(b.a),aAng=ang(b),px=cx+r*Math.cos(aAng),py=cy+r*Math.sin(aAng)
    x.strokeStyle=b.side===0?ice+'66':b.side===1?fire+'66':'#2a4a62';x.beginPath();x.arc(cx,cy,r,0,tau);x.stroke()
    x.fillStyle=b.side===0?ice:b.side===1?fire:b.colony===0?ice:b.colony===1?fire:b.outpost===0?ice:b.outpost===1?fire:'#9cb3c6'
    x.beginPath();x.arc(px,py,b.side>=0?3:b.colony!==undefined?2.3:b.outpost!==undefined?1.9:1.4,0,tau);x.fill()
    if(b.side>=0)plan[b.side]=[px,py]
    // Starbase octagonal fortress markers around worlds with PD batteries or colonies!
    const sbSide=b.side>=0?b.side:b.colony
    const sbCiv=sbSide!==undefined?s.civs[sbSide]:null
    if(sbCiv&&((sbCiv.pd||0)>0||(sbCiv.bases||[]).length||b.colony!==undefined)){
      const sbCol=sbSide===0?ice:fire
      const sr=b.side>=0?5.5:4.2
      x.strokeStyle=sbCol;x.lineWidth=1
      // v0.55: the station marker takes the body plan's architecture
      const st=sbCiv.machine?'machine':({aquatic:'coral',terrestrial:'burrow',insectoid:'hive',avian:'aerie',floater:'bloom',lithic:'lattice'})[sbCiv.clade]||'orbital'
      const sides=st==='hive'?6:st==='burrow'?8:st==='lattice'||st==='machine'?4:st==='aerie'?3:6
      x.beginPath()
      if(st==='coral'||st==='bloom'){for(let k=0;k<=24;k++){const ca=k*tau/24*1.6+now*.0006,rr=sr*(st==='coral'?.4+.6*k/24:1);const sx=px+Math.cos(ca)*rr,sy=py+Math.sin(ca)*rr;k?x.lineTo(sx,sy):x.moveTo(sx,sy)}}
      else{for(let k=0;k<sides;k++){const ca=k*tau/sides+now*.0006;const sx=px+Math.cos(ca)*sr,sy=py+Math.sin(ca)*sr;k?x.lineTo(sx,sy):x.moveTo(sx,sy)}x.closePath()}
      x.stroke()
      const nb_=(sbCiv.bases||[]).length
      if(b.side>=0&&nb_){x.fillStyle=sbCol;for(let k=0;k<nb_;k++){const ca=k*tau/nb_-now*.0009;x.fillRect(px+Math.cos(ca)*(sr+3)-1,py+Math.sin(ca)*(sr+3)-1,2,2)}}
    }
  }
  // Alien space fleet squadrons visibly orbiting & patrolling on the tactical PLAN display!
  for(let side=0;side<2;side++){
    const civ=s.civs[side],pt=plan[side]
    if(!civ||!pt||!civ.ships)continue
    if(side===1&&!intel&&civ.ships<2)continue
    const col=side===0?ice:fire
    const wings=Math.min(4,Math.max(1,Math.ceil(civ.ships/3)))
    for(let w=0;w<wings;w++){
      const fa=now*.0014*(side?-1:1)+w*(tau/wings)
      const fr=8.5+(w%2)*3.2
      const fx=pt[0]+Math.cos(fa)*fr,fy=pt[1]+Math.sin(fa)*fr
      const hd=fa+(side?-Math.PI*.5:Math.PI*.5)
      x.fillStyle=col
      x.beginPath()
      x.moveTo(fx+Math.cos(hd)*3.2,fy+Math.sin(hd)*3.2)
      x.lineTo(fx+Math.cos(hd+2.4)*2.4,fy+Math.sin(hd+2.4)*2.4)
      x.lineTo(fx+Math.cos(hd-2.4)*2.4,fy+Math.sin(hd-2.4)*2.4)
      x.closePath();x.fill()
    }
  }
  // Late-game FTL multi-star warp-lane jump vectors at perimeter!
  if(s.ftlUnlocked&&Array.isArray(s.neighbors)){
    for(const nb of s.neighbors){
      const gx=cx+Math.cos(nb.angle)*51,gy=cy+Math.sin(nb.angle)*51
      const owned=nb.control===0?ice:nb.control===1?fire:nb.planets.some(p=>p.colony===0)?ice:nb.planets.some(p=>p.colony===1)?fire:'#c89eff'
      x.strokeStyle=owned;x.beginPath();x.moveTo(cx+Math.cos(nb.angle)*44,cy+Math.sin(nb.angle)*44);x.lineTo(gx,gy);x.stroke()
      x.fillStyle=owned;x.beginPath();x.arc(gx,gy,2.2,0,tau);x.fill()
      if(nb.garrison&&nb.garrison[0]&&nb.garrison[1]){x.strokeStyle='#ff5a4a';x.beginPath();x.arc(gx,gy,4.5+Math.sin(now*.01)*1.2,0,tau);x.stroke()}
    }
  }
  x.fillStyle='#ffe7a8';x.beginPath();x.arc(cx,cy,2.6,0,tau);x.fill()
  for(const f of s.flight){
    const [ax,ay]=plan[f.side],[bx,by]=plan[1-f.side],p=Math.min(1,(s.t-f.start)/Math.max(1,f.end-f.start))
    const col=f.kind==='missile'?'#ffd258':(f.side?fire:ice)
    x.strokeStyle=col+'88';x.setLineDash([2,2]);x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();x.setLineDash([])
    const qx=ax+(bx-ax)*p,qy=ay+(by-ay)*p,pulse=2+Math.sin(now*.008)*.8
    x.fillStyle=f.kind==='missile'?'#ffd258':(byId(f.cls).look.tint||'#ffffff');x.beginPath();x.arc(qx,qy,pulse,0,tau);x.fill()
  }
  // v0.58: inbound strays (amber rings) falling from the edge of the plot toward what they will strike
  for(const st of s.strays||[]){
    const tg=st.target,p=Math.min(1,(s.t-st.spotted)/Math.max(1,st.end-st.spotted)),a0=(st.n*2.399)%tau
    const to=tg.side===0||tg.side===1?plan[tg.side]:[cx,cy],sx=cx+Math.cos(a0)*58,sy=cy+Math.sin(a0)*58
    const qx=sx+(to[0]-sx)*p**1.7,qy=sy+(to[1]-sy)*p**1.7
    x.strokeStyle='#ffcf6a';x.lineWidth=1.2;x.beginPath();x.arc(qx,qy,3.2+Math.sin(now*.012)*1,0,tau);x.stroke();x.lineWidth=1
  }
  x.restore()
  // ELEVATION pane
  const ex=176,ey=72
  x.save();x.beginPath();x.rect(122,14,108,116);x.clip()
  x.strokeStyle='#18364c';x.beginPath();x.moveTo(124,ey);x.lineTo(228,ey);x.stroke()
  x.beginPath();x.moveTo(ex,16);x.lineTo(ex,128);x.stroke()
  const elev={}
  for(const b of s.planets){
    const i=(b.tilt-inner.tilt)*Math.PI/180,r=R(b.a),c=Math.cos(i),sn=Math.sin(i)
    x.strokeStyle=b.side===0?ice:b.side===1?fire:'#2a4a62';x.lineWidth=b.side>=0?1.4:1
    x.beginPath();x.moveTo(ex-r*c,ey-r*sn);x.lineTo(ex+r*c,ey+r*sn);x.stroke();x.lineWidth=1
    const d=r*Math.sin(ang(b)),px=ex+d*c,py=ey+d*sn
    x.fillStyle=b.side===0?ice:b.side===1?fire:'#9cb3c6';x.beginPath();x.arc(px,py,b.side>=0?3:1.2,0,tau);x.fill()
    if(b.side>=0)elev[b.side]=[px,py]
  }
  x.fillStyle='#ffe7a8';x.beginPath();x.arc(ex,ey,2.6,0,tau);x.fill()
  for(const f of s.flight){
    const [ax,ay]=elev[f.side],[bx,by]=elev[1-f.side],p=Math.min(1,(s.t-f.start)/(f.end-f.start))
    x.fillStyle=f.side?fire:ice;x.beginPath();x.arc(ax+(bx-ax)*p,ay+(by-ay)*p,1.8,0,tau);x.fill()
  }
  const di=Math.round(Math.abs(s.planets.find(p=>p.side===0).tilt-inner.tilt))
  x.font=font(8);x.fillStyle=s.polar?fire:'#6f9fb7';x.fillText((s.polar?'POLAR ':'')+'Δi '+di+'°',126,126)
  x.restore()
  // Readouts
  const next=s.flight.reduce((m,f)=>Math.min(m,f.end),Infinity)
  x.font=font(8);x.fillStyle='#bfe3f2'
  x.fillText(s.flight.length?s.flight.length+' IN FLIGHT  •  IMPACT '+(next-s.t)+' Y':'SKY CLEAR  •  NO COMET INBOUND',6,141)
  x.fillStyle='#78b4cf'
  x.fillText('SER '+Math.round((s.serendipity??.5)*100)+'% • SB '+(a.pd||0)+((a.bases||[]).length?'+'+a.bases.length:'')+' • FLT '+a.ships+':'+(intel?bCiv.ships:'?')+(s.ftlUnlocked?' • FTL':''),6,152)
}
