// Cold Return • War Council cutscene. When a comet is launched, its leader addresses the host.
// The speech comes from live/speech/oration.js and the voices from live/speech/voice/<voice>/<id>.opus.
// It plays on a clock, so picture and subtitles stay in step even when audio is muted.
// Visuals: AGY's 3D scene (live/council/view.js) when present and self-checking, otherwise this 2D and fauna cinematic.
// Shots: leader, host, crew, physics, launch. It is UI only: nothing here writes campaign state.
import * as oration from '../speech/oration.js'
import * as fauna from '../fauna/view.js'
import {byId} from '../comet/catalog.js'
import {designFleet} from '../fleet/ships.js'
import {math,payloads} from './sim.js'
import {specFor} from '../fauna/clades.js'
import * as settings from './settings.js'
import * as looks from './looks.js'
import {index as packIndex,durations,player,warm} from '../speech/channel.js'
let scene3d=null
const tau=Math.PI*2,ice='#85f4fa',fire='#ff936c'
export async function boot(){
  // AGY's 3D scene is probed only when live/speech/scenes.js says it exists (no 404 noise before it lands)
  try{const {council3d}=await import('../speech/scenes.js');if(council3d){const m=await import('../council/view.js');if(m?.mount)scene3d=m}}catch{}
}
// Real delta-v for this diversion: leave the speaker's circular orbit for the transfer half-ellipse (vis-viva).
export function physics(s,f){
  const from=f.side?s.inner:s.outer,to=f.side?s.outer:s.inner,a=(from+to)/2,e=Math.abs(from-to)/(from+to)
  const vc=29.78469183*Math.sqrt(s.mass/from),vt=math.cr_speed(from,a,s.mass),dv=Math.abs(vc-vt)
  const tech=s.civs[f.side].tech
  const method=f.type===3?'ion-beam shepherd':tech>=5?'nuclear standoff pulse':tech>=3?'mass driver':tech>=1?'gravity tractor array':'kinetic nudge'
  const inc=Math.abs((s.planets.find(p=>p.side===f.side)?.tilt??0)-(s.planets.find(p=>p.side!==f.side&&p.side>=0)?.tilt??0))
  return {method,dv_kms:+dv.toFixed(3),a_AU:+a.toFixed(2),e:+e.toFixed(3),inc_deg:Math.round(inc),r_from_AU:+from.toFixed(2),r_to_AU:+to.toFixed(2),years:f.end-f.start}
}
const est=t=>Math.max(1.6,t.length/13.5)
function timeline(sp){
  let t=.6;const out=[]
  for(const b of sp.beats){
    const d=durations[b.voice||sp.voice]?.[b.id]??est(b.text)
    out.push({...b,t0:t,t1:t+d});t+=d+(b.callout?.12:.45)
  }
  return {beats:out,end:t+1.6}
}
function callouts(ph){
  return ['Array at station. Nucleus acquired.','Solution laid in: Δv '+ph.dv_kms+' km/s.',ph.method[0].toUpperCase()+ph.method.slice(1)+' charging.',
    'Transfer ellipse: a '+ph.a_AU+' AU, e '+ph.e+'.','Inclination '+ph.inc_deg+'°. Window open.','All stations: burn on my mark.','Mark.']
}
// play(host div, state, flight, {volume, intercepted, onDone}) -> {stop()}
export function play(host,s,f,opt={}){
  // v0.56: one of 16 council styles (live/src/looks.js) stages the address and chooses how it is composed;
  // one of three countdowns (classic numerals, 3D bridge with numerals, 3D holo) runs the firing sequence.
  const look=opt.look||looks.choose('speech',settings.get('speechStyle'),s.seed,s.launches*97+f.side,{state:oration.stateOf(s,f.side)})
  const countdown=opt.countdown||looks.countdownFor(settings.get('countdown'),s.seed,s.launches*31+f.side)
  const sp=oration.compose(s,f,look.comp)
  const plan2D=new Set(['card','radio','poster','mosaic'])
  let si=0
  for(const b of sp.beats){
    if(b.callout){b.shot='crew';continue}
    if(/^x[01]\./.test(b.id)){b.shot=look.id==='radio'?'radio':'launch';continue}
    if(/^c\./.test(b.id)&&!look.shots.every(x=>plan2D.has(x))){b.shot='physics';continue}
    b.shot=look.shots[si++%look.shots.length]
  }
  const tl=timeline(sp),ph=physics(s,f),me=s.civs[f.side],them=s.civs[1-f.side]
  const color=f.side?fire:ice,cls=byId(f.cls),calls=callouts(ph)
  host.innerHTML=`<canvas width="1280" height="720"></canvas><div class="cfauna"></div><div class="cbar top"></div><div class="cbar bot"></div>
   <div class="ctitle"><small>${opt.intercepted?'INTERCEPTED BROADCAST':'WAR COUNCIL'} • ${look.name.toUpperCase()} • ${me.name.toUpperCase()}${me.machine?' • MACHINE CIVILIZATION':me.cyborg?' • PART-MACHINE':''} • YEAR ${s.t}</small><b>${payloads[f.type][0]} aboard ${cls.name}</b></div>
   <div class="csub type-${look.type||'plain'}"><small></small><p></p><em></em></div>
   <div class="cskip row"><button data-c="skip">Skip ⏭</button><button data-c="never" title="Turn them back on in ⚙ Settings">Skip future councils</button></div>`
  host.style.display='block'
  const cv=host.querySelector('canvas'),ctx=cv.getContext('2d'),sub=host.querySelector('.csub'),fhost=host.querySelector('.cfauna')
  for(const bar of host.querySelectorAll('.cbar'))bar.style.height=(look.bars||62)+'px'
  let cleanFauna=null,threeD=null,raf=0,done=false,started=performance.now(),played=new Set(),ac=null
  const body=specFor(s,f.side)
  try{if(scene3d){threeD=scene3d.mount(host,{seed:s.seed,side:f.side,kind:me.kind,clade:body.clade,archetype:body.archetype,enemyKind:them.kind,mutations:me.deck.length,phage:me.phage||0,serendipity:s.serendipity,tech:me.tech,maxTech:s.maxTech,stars:s.stars,fleet:designFleet(s,f.side),
    payload:{id:f.type,name:payloads[f.type][0]},cls,polar:s.polar,machine:!!me.machine,cyborg:!!me.cyborg,fanBeats:[.16,.42,.68],shots:tl.beats.map(b=>({t0:b.t0,t1:b.t1,shot:plan2D.has(b.shot)?'leader':b.shot})),physics:ph});if(!threeD.selfCheck()){threeD.dispose();threeD=null}}}catch{threeD=null}
  const cv3=[...host.querySelectorAll('canvas')].find(c=>c!==cv)||null
  const lfx=looks.fx(host,look,{w:1280,h:720,z:2,label:me.name.toUpperCase()})
  lfx.grade(cv);lfx.grade(cv3)
  const digits=Object.assign(document.createElement('canvas'),{width:1280,height:720});digits.style.cssText='position:absolute;inset:0;width:1280px;height:720px;pointer-events:none;z-index:2';host.append(digits)
  const dctx=digits.getContext('2d')
  if(!threeD){try{cleanFauna=fauna.mount(fhost,{...body,leader:true})}catch{}}
  const cometCv=Object.assign(document.createElement('canvas'),{width:1280,height:560})
  const view=window.CometView?window.CometView(cometCv,'comet/assets/'):null
  const rng=(i,k=1)=>((Math.sin(i*127.1+k*311.7)*43758.5453)%1+1)%1
  const vol=()=>opt.volume?.()??.33
  const playback=player(vol)
  function voice(b){
    const gain={cry:1.38,rally:1.16,apocalypse:1.06,philosophy:.9,mystic:.8,lament:.74}[b.plan?.register]||1
    playback.play(b.voice||sp.voice,b.id,gain).catch(()=>{})
  }
  for(const v of new Set(sp.beats.map(b=>b.voice||sp.voice)))warm(v).catch(()=>{})
  function roar(gain=.5){
    if(!vol())return
    try{ac??=new AudioContext();const n=ac.sampleRate*2.6,buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0)
      for(let i=0;i<n;i++){const t=i/ac.sampleRate;d[i]=(Math.random()*2-1)*Math.min(1,t*3)*Math.exp(-t*1.1)*(1+.4*Math.sin(t*23))}
      const src=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain();src.buffer=buf;bp.type='bandpass';bp.frequency.value=650;bp.Q.value=.6
      g.gain.value=vol()*gain;src.connect(bp).connect(g).connect(ac.destination);src.start()}catch{}
  }
  function stop(){
    if(done)return;done=true;cancelAnimationFrame(raf);playback.stop();ac?.close();cleanFauna?.();threeD?.dispose();lfx?.dispose();host.style.display='none';host.innerHTML='';opt.onDone?.()
  }
  host.onclick=e=>{const c=e.target.closest('button')?.dataset.c;if(c==='skip')stop();if(c==='never'){settings.set('councils',false);opt.onNever?.();stop()}}
  // ——— 2D cinematic shots ———
  const bg=(a,b)=>{const g=ctx.createLinearGradient(0,0,0,720);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(0,0,1280,720)}
  const particles=(t,n,col,fall)=>{for(let i=0;i<n;i++){const x=(rng(i)*1280+t*(fall?18:6)*(rng(i,2)-.3))%1280,y=(rng(i,3)*720+t*(fall?40:-25)*(.4+rng(i,4)))%720;ctx.fillStyle=col;ctx.globalAlpha=.35+.5*rng(i,5);ctx.fillRect((x+1280)%1280,(y+720)%720,1.6,1.6)}ctx.globalAlpha=1}
  const kindFx=(t)=>me.kind==='volcanic'?particles(t,140,'#ffae6b',false):me.kind==='ocean'?particles(t,90,'#9fe3ff',false):particles(t,160,'#e9f6ff',true)
  function leader(t,p){
    bg('#06111f','#020710');const g=ctx.createRadialGradient(640,380,30,640,380,520);g.addColorStop(0,color+'55');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,1280,720)
    for(const x of [150,1130]){ctx.fillStyle=color+'26';ctx.fillRect(x-40,90,80,420);ctx.fillStyle=color+'88';ctx.beginPath();ctx.arc(x,200,26,0,tau);ctx.fill();ctx.fillStyle='#02070f';ctx.beginPath();ctx.moveTo(x-40,510);ctx.lineTo(x,470);ctx.lineTo(x+40,510);ctx.fill()}
    kindFx(t)
  }
  // v0.53 parade: columns march past a reviewing stand; the leader raises a signal fan and sweeps it three times,
  // and the ranks answer each sweep by raising their standards (a May Day review and a lord's signal fan, in spirit).
  const sweepAt=[.16,.42,.68]
  function hostShot(t,p,cheer){
    bg('#0a1626','#03070d')
    const tx=f.side?ice:fire;ctx.fillStyle=tx+'30';ctx.beginPath();ctx.arc(760-p*60,140,120,0,tau);ctx.fill();ctx.fillStyle=tx+'aa';ctx.beginPath();ctx.arc(760-p*60,140,56,0,tau);ctx.fill()
    ctx.fillStyle='#0b1420';ctx.fillRect(0,320,1280,400)
    ctx.fillStyle='#101d2c';ctx.beginPath();ctx.moveTo(0,420);ctx.lineTo(1280,380);ctx.lineTo(1280,470);ctx.lineTo(0,540);ctx.fill()
    const sw=sweepAt.map(a=>Math.max(0,1-Math.abs(p-a)/.09)),answer=cheer||sweepAt.some(a=>p>a+.04&&p<a+.16)
    for(let r=0;r<8;r++){
      const n=44-r*3,y=340+r*44+r*r*2,sz=6+r*3.2,march=(t*(26+r*9))%((1500)/n)
      for(let i=0;i<n;i++){
        const x=((i+.5)/n)*1500-110-march*1.0,step=Math.abs(Math.sin(t*5.5+i*1.3+r))*sz*.22,lift=answer?sz*.9:0
        const yy=y-step
        ctx.fillStyle='#01050b'
        if(me.machine){ctx.fillRect(x-sz*.55,yy-sz*1.4,sz*1.1,sz*1.5);ctx.fillStyle=color;ctx.fillRect(x-sz*.25,yy-sz*1.1,sz*.5,sz*.25)}
        else if(me.clade==='terrestrial'){ctx.fillRect(x-sz*.8,yy-sz*.9,sz*1.6,sz*.6);ctx.beginPath();ctx.arc(x+sz*.9,yy-sz*.95,sz*.32,0,tau);ctx.fill();for(const lx of [-.6,-.3,.3,.6])ctx.fillRect(x+lx*sz,yy-sz*.35,sz*.12,sz*.35)}
        else if(me.clade==='insectoid'){for(const [dx,r] of [[-.5,.42],[0,.3],[.42,.24]]){ctx.beginPath();ctx.ellipse(x+dx*sz,yy-sz*.6,r*sz,r*sz*.75,0,0,tau);ctx.fill()}ctx.strokeStyle='#01050b';for(const lx of [-.3,0,.3]){ctx.beginPath();ctx.moveTo(x+lx*sz,yy-sz*.5);ctx.lineTo(x+lx*sz-sz*.3,yy);ctx.moveTo(x+lx*sz,yy-sz*.5);ctx.lineTo(x+lx*sz+sz*.3,yy);ctx.stroke()}}
        else if(me.clade==='avian'){ctx.beginPath();ctx.moveTo(x,yy-sz*1.9);ctx.lineTo(x-sz*.4,yy-sz*.2);ctx.lineTo(x+sz*.4,yy-sz*.2);ctx.fill();ctx.beginPath();ctx.moveTo(x,yy-sz*1.2);ctx.lineTo(x-sz*1.3,yy-sz*(1.5+(answer?.4:0)));ctx.lineTo(x+sz*1.3,yy-sz*(1.5+(answer?.4:0)));ctx.fill()}
        else if(me.kind==='ocean'){ctx.beginPath();ctx.arc(x,yy-sz*1.1,sz*.8,Math.PI,0);ctx.fill();ctx.fillRect(x-sz*.25,yy-sz*1.1,sz*.5,sz*1.1)}
        else if(me.kind==='volcanic'){ctx.beginPath();ctx.ellipse(x,yy-sz*.3,sz*1.05,sz*.55,0,0,tau);ctx.fill();ctx.fillRect(x-sz*.2,yy-sz*1.15,sz*.4,sz*.65)}
        else if(me.kind==='cloud'){ctx.beginPath();ctx.ellipse(x,yy-sz*1.1,sz*.65,sz*.85,0,0,tau);ctx.fill();ctx.beginPath();ctx.moveTo(x-sz*1.6,yy-sz*.9);ctx.lineTo(x+sz*1.6,yy-sz*.9);ctx.lineTo(x,yy-sz*1.3);ctx.fill()}
        else{ctx.beginPath();ctx.moveTo(x,yy-sz*1.85);ctx.lineTo(x-sz*.68,yy-sz*.35);ctx.lineTo(x+sz*.68,yy-sz*.35);ctx.closePath();ctx.fill()}
        ctx.strokeStyle=color+'99';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+sz*.6,yy);ctx.lineTo(x+sz*.9,yy-sz*3.2-lift);ctx.stroke()
        if(i%7===3){ctx.fillStyle=color+(answer?'aa':'66');ctx.fillRect(x+sz*.9,yy-sz*3.2-lift,sz*1.7,sz*1.15)}
      }
    }
    // reviewing stand, banners and the leader with the signal fan
    ctx.fillStyle='#0d1a29';ctx.fillRect(1020,250,260,150);ctx.fillStyle='#132538';for(let k=0;k<4;k++)ctx.fillRect(1000-k*14,400-k*0+k*0,300+k*28,14+k*6)
    for(const bx of [1040,1250]){ctx.fillStyle=color+'55';ctx.fillRect(bx,150,26,110);ctx.fillStyle=color+'bb';ctx.beginPath();ctx.arc(bx+13,185,9,0,tau);ctx.fill()}
    const lx=1150,ly=232,arm=-.5-1.7*Math.max(...sw),hx=lx+Math.cos(arm)*34,hy=ly-18+Math.sin(arm)*34
    ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(lx,ly,15,22,0,0,tau);ctx.fill();ctx.beginPath();ctx.arc(lx,ly-31,11,0,tau);ctx.fill()
    ctx.strokeStyle='#000';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(lx+6,ly-14);ctx.lineTo(hx,hy);ctx.stroke()
    const fa=arm-1.1+Math.sin(t*9)*.08*Math.max(...sw);ctx.fillStyle=color;ctx.globalAlpha=.9;ctx.beginPath();ctx.moveTo(hx,hy);ctx.arc(hx,hy,28,fa,fa+1.6);ctx.closePath();ctx.fill();ctx.globalAlpha=1
    ctx.strokeStyle='#02060c';ctx.lineWidth=1;for(let k=0;k<5;k++){const a=fa+k*.4;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+Math.cos(a)*28,hy+Math.sin(a)*28);ctx.stroke()}
    kindFx(t)
  }
  function crew(t,p,b){
    bg('#050a12','#010307')
    ctx.fillStyle='#0c1b2a';ctx.fillRect(340,70,600,230);ctx.strokeStyle=color;ctx.strokeRect(340,70,600,230)
    const cd={'k.4':3,'k.5':2,'k.6':1,'k.7':0}[b.id],n=cd??Math.max(4,10-Math.floor(p*7));ctx.fillStyle=color;ctx.font='bold 150px Consolas, monospace';ctx.textAlign='center';ctx.fillText(String(n),640,245);ctx.textAlign='left'
    ctx.strokeStyle=color+'88';ctx.beginPath();ctx.arc(640,185,96,t,t+4.5);ctx.stroke()
    for(const [x,y,ang] of [[120,90,t*2.4],[1160,90,t*2.4+2]]){const g=ctx.createConicGradient(ang,x,y);g.addColorStop(0,'#ff3b3b88');g.addColorStop(.12,'#ff3b3b00');g.addColorStop(1,'#ff3b3b00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,70,0,tau);ctx.fill();ctx.fillStyle='#ff5a5a';ctx.beginPath();ctx.arc(x,y,9,0,tau);ctx.fill()}
    for(let row=0;row<3;row++){
      const y=380+row*105,w=1000-row*-60,x0=640-w/2
      ctx.fillStyle='#0a1520';ctx.beginPath();ctx.moveTo(x0+40,y);ctx.lineTo(x0+w-40,y);ctx.lineTo(x0+w,y+60);ctx.lineTo(x0,y+60);ctx.fill()
      for(let k=0;k<6;k++){
        const cx=x0+80+k*(w-160)/5,on=rng(k+row*7,Math.floor(t*4))>.3
        ctx.fillStyle=on?color+'cc':color+'33';ctx.fillRect(cx-34,y+6,68,22)
        for(let j=0;j<4;j++){ctx.fillStyle=rng(k*4+j,Math.floor(t*6+row))>.5?'#ffd57a':'#34485c';ctx.fillRect(cx-30+j*16,y+34,10,6)}
        ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(cx,y-8,22,16,0,0,tau);ctx.fill();ctx.beginPath();ctx.arc(cx+Math.sin(t+k)*3,y-30,12,0,tau);ctx.fill()
      }
    }
    ctx.font='bold 13px Consolas, monospace';ctx.fillStyle=color
    calls.slice(0,1+Math.floor(p*calls.length)).forEach((c,i)=>ctx.fillText('> '+c,36,330+i*17))
  }
  function phys(t,p){
    bg('#030a14','#01040a')
    // the codex comet view, scaled so its nucleus (456,260 of 1280x560) lands where the beams converge (330,295)
    if(view){try{view.draw(t,Math.max(ph.r_from_AU/s.hz,.5),false,'STARWARD',cls.look);ctx.drawImage(cometCv,0,0,1280,560,60,140,760,334)}catch{}}
    for(let k=0;k<5;k++){const a=-1.2+k*.6+Math.sin(t*.5)*.05,x=330+Math.cos(a)*300,y=300+Math.sin(a)*240
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-8,y+5);ctx.lineTo(x-8,y-5);ctx.fill()
      const g=ctx.createLinearGradient(x,y,330,300);g.addColorStop(0,color+'00');g.addColorStop(1,color+'cc');ctx.strokeStyle=g;ctx.lineWidth=2+2*Math.sin(t*9+k)**2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(330,300);ctx.stroke()}
    const cx=980,cy=330,R1=200,R0=R1*Math.log(1+ph.r_to_AU)/Math.log(1+ph.r_from_AU)
    ctx.strokeStyle='#1d3a52';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,R1,0,tau);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,R0,0,tau);ctx.stroke()
    ctx.fillStyle='#ffe7a8';ctx.beginPath();ctx.arc(cx,cy,7,0,tau);ctx.fill()
    const ae=(R1+R0)/2,ce=(R1-R0)/2;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath()
    for(let i=0;i<=60*p;i++){const th=Math.PI*i/60;ctx.lineTo(cx-ce+ae*Math.cos(th),cy-Math.sqrt(Math.max(0,ae*ae-ce*ce))*Math.sin(th)*.9)}
    ctx.stroke();ctx.setLineDash([])
    ctx.strokeStyle='#ffd57a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx+R1,cy);ctx.lineTo(cx+R1,cy-70*Math.min(1,p*3));ctx.stroke()
    ctx.font='bold 14px Consolas, monospace';ctx.fillStyle='#bfe3f2'
    ;['Δv '+ph.dv_kms+' km/s  •  '+ph.method.toUpperCase(),'TRANSFER a '+ph.a_AU+' AU  e '+ph.e+'  i '+ph.inc_deg+'°','FROM '+ph.r_from_AU+' AU  TO '+ph.r_to_AU+' AU  •  '+ph.years+' y','CLASS '+cls.name.toUpperCase()].forEach((l,i)=>ctx.fillText(l,780,92+i*19))
  }
  function launch(t,p){
    bg('#02060c','#000');ctx.save();if(p<.15)ctx.translate((Math.random()-.5)*14,(Math.random()-.5)*14)
    for(let i=0;i<220;i++){const a=rng(i)*tau,r=(rng(i,2)*700+p*900*rng(i,3))%700,x=640+Math.cos(a)*r,y=360+Math.sin(a)*r*.6;ctx.strokeStyle='#cfe8ff88';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*r*.08,y+Math.sin(a)*r*.05);ctx.stroke()}
    const hx=380+p*700,hy=520-p*360,g=ctx.createRadialGradient(hx,hy,0,hx,hy,90);g.addColorStop(0,'#ffffff');g.addColorStop(.2,(cls.look.tint||color)+'cc');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,90,0,tau);ctx.fill()
    const tg=ctx.createLinearGradient(hx,hy,hx-420,hy+240);tg.addColorStop(0,(cls.look.ionTint||'#9fd4ff')+'cc');tg.addColorStop(1,'#0000');ctx.strokeStyle=tg;ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx-420,hy+240);ctx.stroke()
    ctx.fillStyle=color+'40';ctx.beginPath();ctx.arc(120,760,330-p*120,0,tau);ctx.fill();ctx.restore()
    if(p<.08){ctx.fillStyle=`rgba(255,255,255,${1-p/.08})`;ctx.fillRect(0,0,1280,720)}
  }
  // v0.55 predictive prosody: each beat carries its plan (live/speech/prosody.js). Subtitles light the word being spoken,
  // stressed words are set heavier and contrast or climax words in the speaker's colour; the camera leans in on stress,
  // and the host answers the climax of a rally or a cry.
  // ——— v0.56 2D shots: a newsreel title card, a radio oscilloscope, a propaganda poster, a mass-games mosaic ———
  function card(t,p,b){
    bg('#0b0a08','#050403');ctx.strokeStyle='#d8cfb4';ctx.lineWidth=3;ctx.strokeRect(150,120,980,480);ctx.lineWidth=1;ctx.strokeRect(166,136,948,448)
    for(const [x,y] of [[166,136],[1114,136],[166,584],[1114,584]]){ctx.beginPath();ctx.arc(x,y,10,0,tau);ctx.stroke()}
    ctx.fillStyle='#e8dfc4';ctx.textAlign='center';ctx.font='bold 22px Georgia, serif';ctx.fillText((opt.intercepted?'INTERCEPTED • ':'')+'WAR COUNCIL OF '+me.name.toUpperCase(),640,190)
    ctx.font='16px Georgia, serif';ctx.fillText('YEAR '+s.t+' OF THE LONG WINTER',640,222)
    ctx.font='italic 30px Georgia, serif';const words=b.text.split(' ');let line='',y=320
    for(const w of words){if(ctx.measureText(line+w).width>820){ctx.fillText(line,640,y);y+=44;line=''}line+=w+' '}ctx.fillText(line,640,y);ctx.textAlign='left'
  }
  function radio(t,p,b){
    bg('#020805','#010302');ctx.strokeStyle='#1d4a32';ctx.lineWidth=1;for(let x=140;x<=1140;x+=50){ctx.beginPath();ctx.moveTo(x,170);ctx.lineTo(x,470);ctx.stroke()}for(let y=170;y<=470;y+=50){ctx.beginPath();ctx.moveTo(140,y);ctx.lineTo(1140,y);ctx.stroke()}
    ctx.strokeStyle='#6dffb0';ctx.lineWidth=2;ctx.shadowColor='#6dffb0';ctx.shadowBlur=12;ctx.beginPath()
    const amp=24+110*pulse+18*Math.sin(t*3)**2;for(let x=140;x<=1140;x+=3){const u=(x-140)/1000;const y=320+Math.sin(u*40+t*14)*amp*Math.sin(u*Math.PI)*(0.6+0.4*Math.sin(u*9+t*5))+Math.sin(u*170+t*40)*6;x===140?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();ctx.shadowBlur=0
    ctx.fillStyle='#6dffb0';ctx.font='bold 15px Consolas, monospace';ctx.fillText((opt.intercepted?'INTERCEPT • ':'')+'BROADCAST • '+me.name.toUpperCase()+' • '+(ph.r_from_AU)+' AU • LAG '+math.delay(Math.abs(ph.r_from_AU-ph.r_to_AU)).toFixed(1)+' h',140,150)
    ctx.fillText('● ON AIR',1040,150);ctx.fillStyle='#3a8a5e';ctx.fillText('SIGNAL '+(90+Math.floor(Math.sin(t)*6))+'%',140,500)
  }
  function poster(t,p,b){
    const z=1+p*.06;ctx.save();ctx.translate(640,360);ctx.scale(z,z);ctx.translate(-640,-360)
    ctx.fillStyle=f.side?'#3a0d08':'#06243a';ctx.fillRect(0,0,1280,720)
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,720);ctx.lineTo(0,430);ctx.lineTo(1280,120);ctx.lineTo(1280,720);ctx.fill()
    ctx.fillStyle='#f4ead0';ctx.beginPath();ctx.arc(980,250,110,0,tau);ctx.fill();ctx.fillStyle=f.side?'#3a0d08':'#06243a';ctx.beginPath();ctx.arc(1010,235,88,0,tau);ctx.fill()
    ctx.strokeStyle='#f4ead0';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(260,640);ctx.lineTo(860,300);ctx.stroke();ctx.fillStyle='#f4ead0';ctx.beginPath();ctx.arc(880,288,38,0,tau);ctx.fill()
    ctx.font='900 64px Impact, "Arial Black", sans-serif';ctx.lineWidth=6;ctx.strokeStyle='#000';ctx.strokeText(me.name.toUpperCase(),70,130);ctx.fillStyle='#f4ead0';ctx.fillText(me.name.toUpperCase(),70,130)
    ctx.font='900 30px Impact, "Arial Black", sans-serif';ctx.fillStyle='#f4ead0';const words=b.text.toUpperCase().split(' ');let line='',y=200
    for(const w of words){if(ctx.measureText(line+w).width>560){ctx.fillText(line,70,y);y+=38;line=''}line+=w+' '}ctx.fillText(line,70,y);ctx.restore()
  }
  function mosaic(t,p,b){
    bg('#0a0a12','#04040a');const cols=48,rows=22,w=1280/cols,h=520/rows,emb=(x,y)=>{const dx=x/cols-.5,dy=(y/rows-.5)*.55;const r=Math.hypot(dx,dy);return r<.16||(Math.abs(dy+dx*.5)<.035&&dx<.0&&dx>-.42)}
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const wave=Math.sin(t*3-x*.25-y*.1),on=emb(x,y);ctx.fillStyle=on?(wave>-.6?'#f4ead0':'#999'):((x+y)%2?color:'#1a2a3a');ctx.globalAlpha=on?1:.55+.45*Math.max(0,wave);ctx.fillRect(x*w+1,110+y*h+1,w-2,h-2)}
    ctx.globalAlpha=1;ctx.fillStyle='#f4ead0';ctx.font='bold 20px "Segoe UI", sans-serif';ctx.textAlign='center';ctx.fillText(me.name.toUpperCase()+' • '+payloads[f.type][0].toUpperCase(),640,92);ctx.textAlign='left'
  }
  // hybrid countdown: the 3D bridge with great numerals over it
  function bigDigits(t,p,b){
    dctx.clearRect(0,0,1280,720)
    if(countdown!=='hybrid'||b.shot!=='crew')return
    const cd={'k.4':3,'k.5':2,'k.6':1,'k.7':0}[b.id],n=cd??Math.max(4,10-Math.floor(p*7))
    dctx.save();dctx.textAlign='center';dctx.font='bold 210px Consolas, monospace';dctx.shadowColor=color;dctx.shadowBlur=40;dctx.fillStyle=color+'dd';dctx.fillText(String(n),640,420)
    dctx.shadowBlur=0;dctx.font='bold 18px Consolas, monospace';dctx.fillStyle='#e8f6ff';dctx.fillText('T – '+String(n).padStart(2,'0')+'   •   '+ph.method.toUpperCase()+'   •   Δv '+ph.dv_kms+' km/s',640,470);dctx.restore()
  }
  let lastShot='',roared=false,lastSub='',pulse=0,cheered=new Set()
  const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;')
  function words(b,t){
    const pl=b.plan;if(!pl||!pl.words.length)return {html:esc(b.text),wi:-1,acc:0}
    const wt=oration.timeline(pl,Math.max(.4,b.t1-b.t0)),lt=t-b.t0
    let wi=-1;for(let i=0;i<wt.length;i++)if(lt>=wt[i].a-.04)wi=i
    if(lt>wt.at(-1).b+.3)wi=-2
    const html=pl.words.map((w,i)=>`<span class="w${w.acc}${i===wi?' now':''}${i<wi||wi===-2?' said':''}">${esc(w.w)}</span>`).join(' ')
    return {html,wi,acc:wi>=0?pl.words[wi].acc:0,climax:wi>=0&&wi===pl.climax,reg:pl.register}
  }
  function frame(now){
    if(done)return
    const t=(now-started)/1000,b=tl.beats.find(x=>t>=x.t0-.2&&t<x.t1+.45)||tl.beats.findLast(x=>t>=x.t0)||tl.beats[0]
    if(t>=tl.end){stop();return}
    for(const x of tl.beats)if(t>=x.t0&&!played.has(x.id)){played.add(x.id);voice(x);if(x.shot==='launch'&&!roared){roared=true;setTimeout(roar,700)}}
    const p=Math.min(1,Math.max(0,(t-b.t0)/Math.max(.1,b.t1-b.t0)))
    host.dataset.shot=b.shot   // v0.52 rehearsal: lets the pilot (and tests) see which shot is on screen
    const wd=t>=b.t0-.05?(settings.get('karaoke')?words(b,t):{html:esc(b.text),wi:-1,acc:0}):{html:'',wi:-1,acc:0}
    pulse=Math.max(pulse*.9,wd.acc>=3?1:wd.acc===2?.5:0)
    if(wd.climax&&!cheered.has(b.id)&&(b.shot==='leader'||b.shot==='host'||b.shot==='launch')&&['rally','cry','threat'].includes(wd.reg)){cheered.add(b.id);roar(.18)}
    const is2D=plan2D.has(b.shot)||(countdown==='classic'&&b.shot==='crew')
    if(cv3)cv3.style.visibility=threeD&&!is2D?'visible':'hidden'
    if(threeD&&!is2D){threeD.render(t,pulse);fhost.style.display='none'}
    else if(is2D){fhost.style.display='none';if(b.shot==='card')card(t,p,b);else if(b.shot==='radio')radio(t,p,b);else if(b.shot==='poster')poster(t,p,b);else if(b.shot==='mosaic')mosaic(t,p,b);else crew(t,p,b)}
    else{
      const shot=b.shot;fhost.style.display=shot==='leader'?'block':'none'
      if(shot==='leader'){leader(t,p);fhost.style.transform=`translate(-50%,-50%) scale(${1.25+.18*p+.08*pulse})`}
      else if(shot==='host')hostShot(t,p,b.id.startsWith('x'))
      else if(shot==='crew')crew(t,p,b)
      else if(shot==='physics')phys(t,p)
      else launch(t,p)
      if(shot!==lastShot){lastShot=shot;ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720)}
    }
    sub.querySelector('small').textContent=(opt.intercepted?'Intercepted • ':'')+me.name+(b.cite?'':' • '+(b.callout?'crew channel':b.shot==='crew'?'to the crews':b.shot==='host'?'to the host':'to the war council'))
    const subHtml=t>=b.t0-.2?(wd.html||esc(b.text)):''
    if(subHtml!==lastSub){lastSub=subHtml;sub.querySelector('p').innerHTML=subHtml}
    sub.style.setProperty('--pulse',pulse.toFixed(2))
    bigDigits(t,p,b);lfx.draw(t)
    host.dataset.style=look.id;host.dataset.countdown=countdown
    sub.querySelector('em').textContent=b.cite?'— '+b.cite:''
    raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  return {stop,speech:sp,timeline:tl,physics:ph,look,countdown}
}
export function enabled(){return !!settings.get('councils')}   // v0.56: Settings, not the old one-way 'cold.council' flag
/**
 * Plays a sequence of pre-rendered species voiceover clips (e.g. Ship Captain / Starbase Commander / Literary battle quotes)
 * from the packed Polyasset `orate` + LibriVox voice banks. Returns a stop() cleanup function.
 */
export function speakSequence(voiceName, clipIds, volumeFn){
  const playback=player(volumeFn)
  let stopped=false
  ;(async()=>{for(const id of clipIds){if(stopped)break;await playback.play(voiceName,id).catch(()=>{})}})()
  return ()=>{stopped=true;playback.stop()}
}
export function selfCheck(){
  return oration.selfCheck()&&Object.keys(oration.verified).length>=40&&typeof physics==='function'&&Object.keys(packIndex).length>=5
}
