import * as T from '../space/vendor/three.module.min.js'
import {makePlanetTextures} from '../space/textures.js'
import {buildModularShip3D} from './battle3d.js'
import {designFleet} from './ships.js'
import {buildThreeSpeciesLeader,buildSpeciesRankGeometry} from '../council/view.js'
import {specFor,voiceFor} from '../fauna/clades.js'
import {lines} from '../speech/oration.js'
import {replies,cue,player,durations} from '../speech/channel.js'

export const styles=['Shuttle reception','Elevator watch','Flight line','Pressure lock','Inspection party','Gallery salute'].map((name,i)=>({name,id:'deck'+i}))
export function plan(s,e,choice){
 const n=(Math.imul(s.seed^(s.turn*1949),0x45d9f3b)>>>0)
 const pick=styles.findIndex(v=>v.id===choice)
 const kind=pick<0?(s.seed+Math.floor(s.turn/3))%styles.length:pick
 const graze=n%32===0?replies[(n>>>10)%replies.length]:null
 return {kind,graze,quote:cue(s,0,e,11),place:e.venue==='deep_space'?e.ftlSystem?.name||'Deep space':(e.venue==='starbase'?'Bastion / ':'Orbit / ')+(e.arenaPlanet?.name||'Home')}
}
const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const up=new T.Vector3(0,1,0)
export function mount(parent,s,e,volume,onDone,choice,preview=null){
 const {kind,graze,quote,place}=preview||plan(s,e,choice)
 const el=document.createElement('section')
 el.id='address'
 el.innerHTML='<div class="deckhead"><b></b><span></span></div><button data-cut>To stations  ›</button><div class="deckline"><small></small><p></p><em></em></div>'
 parent.append(el)
 const label=el.querySelector('b'),sub=el.querySelector('p'),credit=el.querySelector('em'),source=el.querySelector('small')
 const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 r.setSize(1280,720);el.prepend(r.domElement)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,16/9,.09,280),trash=[]
 scene.background=new T.Color(0x030815)
 const add=(parent,obj,x=0,y=0,z=0)=>{parent.add(obj);obj.position.set(x,y,z);return obj}
 const group=(par,...xyz)=>add(par,new T.Group(),...xyz)
 const material=(color,glow=false)=>glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.44,metalness:.55})
 const hull=material(0x30465e),edge=material(0x8194a3),dark=material(0x0b1424),copper=material(0xb65d31)
 const ice=material(0x79edff,true),amber=material(0xffab42,true),hot=material(0xff583a,true),white=material(0xfff5d7,true)
 const boxG=new T.BoxGeometry(),cylG=new T.CylinderGeometry(1,1,1,36)
 function box(p,m,x,y,z,w,h,d,g=boxG){const b=add(p,new T.Mesh(g,m),x,y,z);b.scale.set(w,h,d);return b}
 function span(b,a,c){b.position.lerpVectors(a,c,.5);b.scale.y=a.distanceTo(c);b.quaternion.setFromUnitVectors(up,c.clone().sub(a).normalize())}
 const floor=group(scene),bridge=group(scene),bay=group(scene)
 add(scene,new T.HemisphereLight(0xc8e9ff,0x676a83,1.8))
 add(scene,new T.DirectionalLight(0xffecc8,2.45),-4,8,5)
 add(scene,new T.DirectionalLight(0x66cfff,4),5,3,-5)
 const flash=add(scene,new T.PointLight(0xff7534,0,22),0,3,1)
 // The open end of the unpressurised flight deck faces the engagement.
 box(floor,dark,0,-.2,2,32,.36,26)
 for(let i=-5;i<=5;i++){
  box(floor,i%2?hull:dark,i*2.55,-.024,2,2.5,.04,25)
  for(const k of [-1,1])box(floor,amber,k*1.98,.015,2+i*1.6,.09,.02,.88)
 }
 for(const k of [-1,1]){
  box(floor,ice,k*2.22,.01,1,.035,.025,21)
  box(floor,hull,k*10,4,0,.7,10,26)
  for(let j=0;j<6;j++){
   const z=10-j*4
   box(floor,hull,k*9,4.6,z,1,10,.7)
   box(floor,edge,k*7.9,7.6,z,.65,4,.6).rotation.z=k*.72
   box(floor,hull,k*4.4,8.9,z,9,1,.72)
   box(floor,j%2?ice:white,k*4.6,8.36,z,4,.05,.22)
   box(floor,amber,k*8.4,4,z,.12,2,.25)
   box(bay,copper,k*7,1.15,z,1.9,2.3,2)
   for(const h of [.45,1.7])box(bay,dark,k*7,h,z,2.04,.22,2.08)
  }
  box(floor,edge,k*7.8,3.6,-9,.45,8,.52).rotation.z=-k*.24
  box(floor,ice,k*7.55,3.6,-8.72,.04,8,.04).rotation.z=-k*.24
  box(bridge,edge,k*4.9,4,-7,.22,10,.36).rotation.z=k*.25
 }
 box(floor,hull,0,9.4,0,24,.28,26)
 const stars=[]
 for(let i=1;i<6500;i++)stars.push(Math.sin(i*141.7)*133,Math.sin(i*329.15)*63,-80-(i%69))
 add(scene,new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({color:0xb5e2ff,size:.15})))
 if(e.venue!=='deep_space'||e.ftlSystem){
  const tex=makePlanetTextures(e.arenaPlanet?.kind||'Terran',s.seed+7,-1)
  trash.push(tex.map,tex.emissiveMap)
  add(scene,new T.Mesh(new T.SphereGeometry(21,48,32),new T.MeshStandardMaterial({map:tex.map})),18,-12,-55)
 }
 const fleet=designFleet(s,0),enemy=designFleet(s,1)
 function vessel(p,bp,length){
  const ship=buildModularShip3D(bp,trash),g=group(p)
  const bounds=new T.Box3().setFromObject(ship)
  ship.position.sub(bounds.getCenter(new T.Vector3()));g.add(ship)
  const d=bounds.getSize(new T.Vector3());g.scale.setScalar(length/Math.max(d.x,d.y,d.z))
  g.rotation.y=Math.PI/2;return g
 }
 const craft=Array.from({length:6},(_,i)=>vessel(scene,(i%2?enemy:fleet).classes[i%3],i<2?5:3))
 const rays=craft.map((_,i)=>box(scene,i%2?hot:ice,0,0,0,.035,1,.035))
 const burst=add(scene,new T.Mesh(new T.SphereGeometry(1,18,10),white))
 const ember=Array.from({length:32},(_,i)=>box(scene,i%3?amber:hot,0,0,0,.065,.065,.26))
 const hit=new T.Vector3()
 function outside(t){
  const phase=t%4.8,age=phase-2.15
  craft.forEach((g,i)=>{
   const dir=i%2?-1:1
   g.position.set(dir*((phase-2.4)*(i<2?3:4)+(i<2?-6:4-i)),i<2?5+i*1.1:2.8+(i-2)*1.4,-21-i*3)
   g.rotation.z=.17*Math.sin(t+i);g.rotation.y=dir*Math.PI*.5
   g.visible=i!==1||age<0
  })
  rays.forEach((b,i)=>{
   const a=craft[i],c=craft[i^1]
   b.visible=a.visible&&c.visible&&((t*2.7+i*.174)%1<.28||i===0&&age>-.24&&age<0)
   if(b.visible)span(b,a.position,c.position)
  })
  hit.set(6.75,6.1,-24)
  burst.visible=age>=0&&age<.54
  burst.position.copy(hit);burst.scale.setScalar(.15+Math.max(0,Math.sin(age*5.82))*1.65)
  ember.forEach((p,i)=>{
   p.visible=age>=0
   if(!p.visible)return
   const a=i*2.4,v=age*(1+i%7)
   p.position.copy(hit).add(new T.Vector3(Math.cos(a)*v-age*3,Math.sin(a)*v,v*Math.sin(3*i)))
   p.rotation.set(a+age,i+age*3,age);p.scale.setScalar(.13*(1-age/3))
  })
  flash.intensity=age>=0&&age<.35?48*(1-age/.35):0
 }
 const body={...specFor(s,0),side:0,seed:s.seed,tech:s.civs[0].tech}
 function officer(p,h){
  const g=group(p),mesh=buildThreeSpeciesLeader(body,trash)
  const b=new T.Box3().setFromObject(mesh),sz=b.getSize(new T.Vector3()),mid=b.getCenter(new T.Vector3())
  mesh.position.set(-mid.x,-b.min.y,-mid.z);g.add(mesh);g.scale.setScalar(h/Math.max(sz.y,sz.x*.96,sz.z*.86))
  return g
 }
 const chief=officer(bay,2.45),xo=officer(bay,1.87)
 xo.children[0].material.color.set(0xdca360)
 const ranks=buildSpeciesRankGeometry(body.kind,body.machine,body.cyborg,trash,body.clade)
 const troop=material(0x668fb1),dummy=new T.Object3D()
 function detail(p,n){
   return ranks.parts.map(geo=>{const inst=new T.InstancedMesh(geo,troop,n);inst.frustumCulled=false;trash.push(inst);return add(p,inst)})
 }
 const muster=detail(bay,72),watch=detail(bridge,8)
 function rank(inst,i,x,z,angle,h){
   dummy.scale.setScalar(h);dummy.rotation.y=angle;dummy.position.set(x,ranks.hoverY*h,z);dummy.updateMatrix()
   for(const m of inst)m.setMatrixAt(i,dummy.matrix)
 }
 for(let i=0;i<8;i++)rank(watch,i,(i%2?1:-1)*(2.85+Math.floor(i/2)*.78),2.8-(i%3)*1.25,i%2?-2:2,1.94)
 // A cargo tender, two hydraulic shutters, fold-out ramp and outriggers.
 const tender=group(bay,0,0,-5.2)
 box(tender,hull,0,2.45,-1,5.8,4.2,3.1)
 box(tender,dark,0,2.4,.63,3.8,3.45,.2)
 const leaves=[]
 for(const k of [-1,1]){
  const leaf=group(tender)
  box(leaf,edge,0,2.37,.83,1.88,3.42,.18)
  box(leaf,copper,.83*k,2.4,.95,.17,3.39,.1)
  leaves.push(leaf)
  box(tender,edge,k*3.2,2.75,-1,.91,3,4).rotation.z=k*.26
  box(tender,dark,k*2.78,1.1,-1,1.1,2.2,1.8)
  box(tender,white,k*2.82,1.27,.08,.72,.1,.08)
  box(tender,ice,k*1.5,4.34,.65,2.3,.09,.2)
  vessel(bay,fleet.classes[0],4.2).position.set(k*6.1,3.35,-3.4)
 }
 const ramp=box(tender,edge,0,.33,2.68,3.7,.1,4);ramp.rotation.x=.153
 const dais=box(bay,dark,0,.06,0,2,.14,2,cylG)
 const projection=officer(bridge,3.7)
 const holo=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{clock:{value:0}},
 vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 n;uniform float clock;void main(){float rim=pow(1.-abs(normalize(n).z),1.6);float h=sin(gl_FragCoord.y*1.9+clock*3.);float v=.43+.26*dot(normalize(n),normalize(vec3(.5,.8,.7)))+.14*h+rim;gl_FragColor=vec4(.22*v,v,1.32*v,.82+.14*h);}'})
 projection.children[0].material=holo
 projection.position.set(0,1.23,-1.6)
 for(const [h,w,m] of [[.55,2.3,hull],[1.08,2.36,ice],[1.14,2.35,dark],[1.2,1.65,ice]])
  box(bridge,m,0,h,-1.6,w,h<1?1.1:.07,w,cylG)
 for(const k of [-1,1])for(let j=0;j<3;j++){
  const desk=group(bridge,k*(3.6+j*1.65),.68,1.8-j*.95)
  desk.rotation.y=-k*.6
  box(desk,hull,0,0,0,1.57,1.25,.62)
  box(desk,dark,0,.72,0,1.55,.93,.12).rotation.x=-.41
  for(let i=0;i<6;i++)box(desk,i%3?ice:amber,-.58+i*.22,.74,.095,.11,.19+.09*(i%4),.046).rotation.x=-.41
 }
 const stray=box(scene,hot,0,0,0,.06,1,.06)
 const start=performance.now(),radio=player(volume),v=voiceFor(s.civs[0],0)
 const opening='st.'+(s.civs[0].hp<s.civs[0].max*.3?'desperate':s.hits?'even':'first')+'.0'
 const intro=lines[opening]&&durations[v]?.[opening]?opening:'b.0'
 const lead={t:lines[intro].t,id:intro,clip:[0,0,durations[v][intro]],voice:v}
 let now=-1,raf,done=false
 const beats=graze?[lead,graze,lead,quote]:[lead,quote]
 const times=[1.85]
 for(let i=0;i<beats.length;i++)times.push(times[i]+(graze&&i===0?1.67:beats[i].clip[2]+.42))
 const cut=graze?times[2]+1.4:5.7,finish=Math.max(cut+4,times.at(-1)+.6)
 el.querySelector('span').textContent=place+'   /   Y '+s.t+'   /   '+s.civs[0].name
 function frame(ms){
  if(done)return
  const t=(ms-start)/1000
  if(t>finish){stop(true);return}
  const deck=t<cut
  el.dataset.stage=deck?'hangar':'bridge';el.dataset.style=styles[kind].id
  label.textContent=deck?styles[kind].name:'Command relay'
  bridge.visible=!deck;bay.visible=deck;outside(t)
  const i=beats.findLastIndex((_,idx)=>t>=times[idx])
  if(now!==i){
    now=i
    const q=beats[i]
    source.textContent=q===graze?'MEDICAL CHANNEL  /  STAND DOWN':q===quote?'COMMAND ARCHIVE':'FLAG OFFICER'
    sub.textContent=q.t.replaceAll(' / ',' ');credit.textContent=q===quote?q.a+'   /   '+q.w:''
    radio.play(q.voice||'archive',q.id).catch(()=>{})
  }
  const p=smooth((t-.82)/3.15),u=t-times[1],w=graze&&u>0?Math.exp(-u*3.2):0
  if(deck){
   const sliding=kind===0||kind===3,high=kind===5
   tender.visible=sliding;dais.visible=!sliding
   leaves.forEach((leaf,j)=>leaf.position.x=(j?1:-1)*(.952+1.87*smooth(t/.97)))
   const x=kind===2?-4*(1-p):kind===4?3.4*(1-p):0
   const z=sliding?-4.24+4.6*p:kind===1||high?0:-3+3*p
   const y=sliding?.14+.62*(1-p):kind===1?-2.5+2.66*smooth(t/1.94):high?1.32:.15
   if(high){dais.position.y=.65;dais.scale.y=1.3}
   chief.position.set(x,y+.043*Math.abs(Math.sin(t*7)),z);chief.rotation.set(w*.45,.27*Math.sin(1.7*t),-w*.28)
   xo.position.set(x+1.98-.26*Math.sin(Math.PI*clamp(u/2))*(graze?1:0),y,z-.48)
   xo.rotation.y=graze&&u>0&&u<2?-1.15:-.24
   for(let j=0;j<72;j++){
    const k=j%2?1:-1,rw=Math.floor(j/6),col=Math.floor(j/2)%3
    rank(muster,j,k*(2.58+col*.97+(kind===4?Math.sin(rw*.3):0)),rw*.94-1,-k*(1.1+.9*smooth((t-rw*.065)/1.6)),1.58)
   }
   for(const m of muster)m.instanceMatrix.needsUpdate=true
   cam.position.set([-.95,2,-1.4,1.5,-1,0][kind]*(1-p),[2.3,4.2,2.1,1.5,3.4,4][kind]+p*.6,10-3.8*p)
   cam.lookAt(x*.62+.58,y+1.38,z)
  }else{
   const a=t-cut
   holo.uniforms.clock.value=t;projection.rotation.y=.35*Math.sin(a*.8)
   cam.position.set(2.5*Math.cos(a*.47),3.28+.32*Math.sin(a),9-2.2*smooth(a/6))
   cam.lookAt(0,2.8,-1.6)
  }
  stray.visible=!!graze&&u>-.17&&u<.12
  if(stray.visible){span(stray,new T.Vector3(-5,5,-20),new T.Vector3(.52,2,.6));flash.intensity=64}
  r.render(scene,cam);raf=requestAnimationFrame(frame)
 }
 function stop(next=false){
  if(done)return
  done=true;cancelAnimationFrame(raf);radio.stop()
  scene.traverse(o=>{if(o.geometry)trash.push(o.geometry);if(o.material)trash.push(...[].concat(o.material))})
  new Set(trash).forEach(m=>m?.dispose?.());r.dispose();r.forceContextLoss();el.remove()
  if(next)onDone()
 }
 el.querySelector('button').onclick=()=>stop(true)
 frame(start)
 return ()=>stop(false)
}
export function selfCheck(){
 const s={seed:101,turn:8,launches:3,hits:1,civs:[{hp:120,max:200}]}
 const seq=Array.from({length:192},(_,seed)=>plan({...s,seed},{venue:'orbit'}))
 return new Set(seq.map(x=>x.kind)).size===6&&seq.filter(x=>x.graze).length===6
}
