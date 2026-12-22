import * as T from '../space/vendor/three.module.min.js'
import {catalogue,epoch,nearest,commit} from './survey.js'
let plate
export async function ready(){
  try{
    const r=await fetch('watch/rime.doi')
    const d=decodeDOI(await r.arrayBuffer())
    if(d.width===256&&d.height===128)plate=d.rgba
  }catch{}
}
function surface(seed){
  const geo=new T.SphereGeometry(1,112,64)
  const {position:p,uv}=geo.attributes,colors=[]
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const j=4*((Math.floor(256*u)+seed)%256+256*Math.round(v*127))
    const h=(plate?.[j]??128)/255
    const mineral=(plate?.[j+1]??140)/255
    const frost=h**2
    colors.push(.08+.72*frost,.11+.67*mineral,.12+.85*h)
    const radius=.78+h*.32+.06*Math.cos(p.getX(i)*8+p.getY(i)*4+seed)
    p.setXYZ(i,p.getX(i)*radius*1.17,p.getY(i)*radius*.91,p.getZ(i)*radius)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}
const tag=i=>'ABC'[i]
export function panel(s,m){
  const rows=catalogue(s,m),report=s.watch?.epoch===epoch(s)?s.watch:null
  return `<div class="mask"><div id="watch"><div class="row spread"><div><small>OORT CLOUD &nbsp; / &nbsp; WINDOW ${epoch(s)+1} &nbsp; • &nbsp; Y ${s.t}</small><h2>Farwatch</h2></div>
    <div class="wsummary">${s.cloud.toLocaleString('en-US')} AU &nbsp; / &nbsp; CLOUD SCALE<br>${s.name} &nbsp; • &nbsp; 1 AU BASELINE${s.flux!==undefined?`<br>INFALL ${(s.flux*100).toFixed(s.flux<.1?1:0)}% / CYCLE &nbsp; • &nbsp; ${(s.wild||[]).length} WANDERERS${s.fluxCause?' &nbsp; • &nbsp; '+({young:'YOUNG SYSTEM',shower:'COMET SHOWER',migration:'MIGRATING GIANT',breakup:'SHATTERED DWARF',companion:'WIDE COMPANION'}[s.fluxCause]||''):''}`:''}</div><button data-a="close">Close ×</button></div>
    <div class="wcols"><div class="wfield"><div id="wsky"></div>
    <div class="wlegend"><small>STEREO PLATES &nbsp; / &nbsp; <b id="wtag">A</b></small><br>Drag to rotate • distances compressed</div>
    <div id="wdetail"></div><div class="wbaseline"><label for="wslider">Receiver A</label><input id="wslider" type="range" min="0" max="100" value="100"><label for="wslider">Receiver B</label></div></div>
    <div class="wread"><h3>Find the nearest inbound ice</h3><p>Only negative speeds approach the star. Of those, the nearest shifts the most against the background stars.</p>
    <div class="wdata"><span>Track</span><span>Radial km/s</span><span>Shift</span></div>
    ${rows.map((r,i)=>`<button class="wdata" data-track="${i}"><b>${tag(i)}</b><span class="${r.drift<0?'ice':'fire'}">${r.drift>0?'+':''}${r.drift.toFixed(3)}</span><span>${r.shift.toFixed(1)}″</span></button>`).join('')}
    ${report?`<div class="wresult"><b class="${report.ok?'ice':'fire'}">${report.ok?'LOCKED':'MISSED'} • ${tag(report.solution)} / ${rows[report.solution].range} AU</b><br>${report.line}<br>Next window in ${5-s.turn%5} cycles.</div>`:
    `<div class="tiny">ONE ATTEMPT • SPEND THE FIX ON</div><div class="row"><button class="hot" data-reward="echo">4 cycles of intel</button><button data-reward="tug" ${s.civs[0].watchTug?'disabled':''}>30% faster reload</button></div>`}
    </div></div><div class="wfoot">An archived sky survey • Receiver displacement is magnified. Orbit fitting calibrates local instruments. No object travels here instantly.</div></div></div>`
}
export function mount(root,s,m,onCommit){
  const rows=catalogue(s,m),find=q=>root.querySelector(q),host=find('#wsky')
  let k=s.watch?.epoch===epoch(s)?s.watch.index:0,angle=0,pitch=.14,held=null,frame
  const canvas=document.createElement('canvas'),W=608,H=411
  canvas.width=W;canvas.height=H;host.append(canvas)
  const ctx=canvas.getContext('2d')
  let r,scene,cam,ice
  try{
    r=new T.WebGLRenderer({alpha:true,antialias:true})
    r.setSize(234,213);r.domElement.className='wrock';host.append(r.domElement)
    scene=new T.Scene()
    cam=new T.PerspectiveCamera(37,234/213,.1,20);cam.position.z=4.1
    ice=new T.Mesh(surface(s.seed%256),new T.MeshStandardMaterial({vertexColors:true,roughness:.84}))
    scene.add(ice,new T.AmbientLight(0x5078a5,.38))
    for(const [color,light,x,y,z] of [[0xffcc99,4,-3,4,1],[0x5adaff,6,3,0,-2]]){
      const l=new T.DirectionalLight(color,light);l.position.set(x,y,z);scene.add(l)
    }
  }catch{r=null}
  let z=s.seed>>>0
  const rand=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const dots=Array.from({length:2450},()=>{
    const a=rand()*6.283,b=2*rand()-1,q=Math.sqrt(1-b*b),d=94+rand()*65
    return [Math.sin(a)*q*d,b*d,Math.cos(a)*q*d,rand()]
  })
  const pick=i=>{
    k=i
    for(const btn of root.querySelectorAll('[data-track]')){
      const selected=+btn.dataset.track===k
      btn.classList.toggle('active',selected);btn.setAttribute('aria-pressed',String(selected))
    }
    const a=rows[i]
    find('#wtag').textContent=tag(i)
    find('#wdetail').textContent=`${tag(i)} / ${(a.lat*180/Math.PI).toFixed(1)}° LAT  ·  ${a.drift<0?'INBOUND':'OUTBOUND'}`
    if(ice){ice.geometry.dispose();ice.geometry=surface((s.seed+i*71)%256)}
  }
  root.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>pick(+b.dataset.track))
  root.querySelectorAll('[data-reward]').forEach(b=>b.onclick=()=>onCommit(k,b.dataset.reward))
  pick(k)
  canvas.onpointerdown=e=>{held=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
  canvas.onpointerup=canvas.onpointercancel=()=>held=null
  canvas.onpointermove=e=>{if(held){angle+=(e.clientX-held[0])*.011;pitch+=(e.clientY-held[1])*.009;held=[e.clientX,e.clientY]}}
  const draw=t=>{
    frame=requestAnimationFrame(draw)
    if(!held)angle+=.0014
    const c=Math.cos(angle),sn=Math.sin(angle),ct=Math.cos(pitch),st=Math.sin(pitch)
    const project=([x,y,z])=>[189+x*c+z*sn,198+y*ct-(z*c-x*sn)*st,y*st+(z*c-x*sn)*ct]
    const grad=ctx.createRadialGradient(185,198,0,185,198,365)
    grad.addColorStop(0,'#153758');grad.addColorStop(.72,'#040f20');grad.addColorStop(1,'#020916')
    ctx.fillStyle=grad;ctx.fillRect(0,0,W,H)
    ctx.fillStyle='#8ae8f7'
    for(const d of dots){const [x,y,depth]=project(d);ctx.globalAlpha=.33+depth/600;const a=d[3]**4*1.75+.66;ctx.fillRect(x,y,a,a)}
    ctx.globalAlpha=1
    ctx.strokeStyle='#6096ae69'
    for(const radius of [50,94,154]){
      ctx.beginPath()
      for(let i=0;i<=90;i++){const a=i*Math.PI/45;const [x,y]=project([radius*Math.cos(a),0,radius*Math.sin(a)]);ctx.lineTo(x,y)}
      ctx.stroke()
    }
    ctx.fillStyle='#ffdaa1';ctx.shadowColor='#ffa35d';ctx.shadowBlur=15;ctx.beginPath();ctx.arc(189,198,6,0,7);ctx.fill();ctx.shadowBlur=0
    rows.forEach((a,i)=>{
      const [x,y]=project(a.xyz.map(n=>n*(94+60*(a.range/s.cloud-.8))))
      ctx.fillStyle=ctx.strokeStyle=i===k?'#ffad7a':'#9adce4'
      ctx.beginPath();ctx.arc(x,y,i===k?10:6,0,7);ctx.stroke()
      ctx.font='bold 16px Consolas';ctx.fillText(tag(i),x+10,y-10)
      if(i===k){ctx.setLineDash([2,5]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(389,118);ctx.stroke();ctx.setLineDash([])}
    })
    if(r){ice.rotation.set(.37+pitch,t*.00018+angle+rows[k].twist,.34);r.render(scene,cam)}
    const a=rows[k],shift=a.shift*.92,dx=shift*+find('#wslider').value/100
    ctx.fillStyle='#b9cfde';ctx.font='13px Consolas';ctx.fillText('PARALLAX  /  ARCSEC',378,270)
    ctx.strokeStyle='#47738f';ctx.strokeRect(378,284,207,48)
    for(let i=0;i<200;i+=10)ctx.fillRect(392+i,324,1,i%50?4:8)
    ctx.fillStyle='#ff9467';ctx.fillRect(392,293,2,24)
    ctx.fillStyle='#83f5ff';ctx.fillRect(392+dx,293,3,24);ctx.fillRect(392,304,dx,1)
  }
  draw(0)
  return ()=>{cancelAnimationFrame(frame);ice?.geometry.dispose();ice?.material.dispose();r?.dispose();r?.forceContextLoss()}
}
export function selfCheck(s,m){
  const rows=catalogue(s,m)
  const c=structuredClone(s)
  if(!plate||!commit(c,m,nearest(rows),'tug')||!c.civs[0].watchTug||commit(c,m,0,'echo'))return false
  const a=surface(7)
  const relief=new Set()
  for(let i=0;i<a.attributes.color.count;i+=11)relief.add(a.attributes.color.getX(i))
  const ok=a.attributes.position.count>5000&&relief.size>70
  a.dispose()
  return ok
}
