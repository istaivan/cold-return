// claude • v0.58 look at every stray-comet cutscene: a live campaign, then each kind of strike built through the real
// sim module (live/src/strays.js strayImpact) and shown through the real modal. Approach, impact and aftermath stills.
// Muted, headless, local server only. Output: _out/look-v058/strays/.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from '../../tools/serve.mjs'
const out='_out/look-v058/strays';fs.mkdirSync(out,{recursive:true})
const server=await serve()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'})
await p.evaluate(()=>{localStorage.clear();localStorage.setItem('cold.settings',JSON.stringify({councils:false,migrated056:1}))})
await p.reload({waitUntil:'load'})
await p.waitForFunction(()=>window.cold,null,{timeout:20000})
await p.click('[data-a="start"]');await p.waitForTimeout(900)
if(await p.locator('[data-a="acceptd20"]').count())await p.click('[data-a="acceptd20"]')
await p.waitForTimeout(800)
const cases=[
  ['moon','moon',{cls:'green'}],
  ['shatter','moon',{cls:'fragment',extinction:true}],
  ['planet','planet',{cls:'oort'}],
  ['scar','giant',{cls:'fragment'}],
  ['base','base',{cls:'blue'}],
  ['mines','mines',{cls:'rock'}],
  ['fleet','fleet',{cls:'binary'}],
  ['home','home1',{cls:'halley',plain:true}],
  ['chicxulub','home1',{cls:'giant',extinction:true}],
  ['split','home0',{cls:'giant',extinction:true}],
]
const report=[]
for(const [name,kind,o] of cases){
  if(name==='split'){await p.evaluate(()=>{localStorage.removeItem('cold.v1')});}
  const info=await p.evaluate(async([kind,o])=>{
    const S=await import('/src/strays.js'),G=await import('/src/sim.js'),s=window.cold.state
    s.result='';s.ending=undefined;for(const c of s.civs){c.extinct=undefined;c.hp=Math.max(c.hp,40)}
    if(s.flux===undefined)S.initStrays(s)
    const c0=s.civs[0],c1=s.civs[1];c1.bases=['yard','dock'];c1.tech=0;c1.pd=0;c1.mines=3;c0.ships=6;c0.tech=0;c0.pd=0
    let target
    const pi=s.planets.findIndex(q=>q.side===-1&&q.moons>0)
    if(kind==='moon'){target={kind:'moon',planet:pi>=0?pi:0,side:-1}}
    else if(kind==='planet'){const j=s.planets.findIndex(q=>q.side===-1&&!/gas|giant|ringed/i.test(q.kind));target={kind:'planet',planet:j,side:-1}}
    else if(kind==='giant'){let j=s.planets.findIndex(q=>q.side===-1&&/gas|giant|ringed/i.test(q.kind));if(j<0){j=s.planets.findIndex(q=>q.side===-1);s.planets[j].kind='Gas'};target={kind:'planet',planet:j,side:-1}}
    else if(kind==='base')target={kind:'base',side:1,base:'yard'}
    else if(kind==='mines')target={kind:'mines',side:1}
    else if(kind==='fleet')target={kind:'fleet',side:0}
    else if(kind==='home1')target={kind:'home',planet:s.planets.findIndex(q=>q.side===1),side:1}
    else target={kind:'home',planet:s.planets.findIndex(q=>q.side===0),side:0}
    const n=(s.strayCount||0)+1;s.strayCount=n
    const st={n,wid:900+n,slot:0,cls:o.cls,plain:!!o.plain,spotted:s.t-40,end:s.t,target,extinction:!!o.extinction}
    s.strays=[st]
    const ev=S.strayImpact(s,st,{tell:(s,m)=>s.log.unshift([s.t,m]),strikeExile:()=>{},colonySites:G.colonySites})
    if(!ev)return {diverted:true}
    s.event=ev
    if(o.extinction&&target.kind==='home'){s.result=target.side?'Victory':'Defeat';s.ending='extinction'}
    document.querySelector('[data-a^="speed-"]')?.click()
    return {mode:ev.res.ending||ev.target.kind,lines:ev.res.lines,where:ev.res.where}
  },[kind,o])
  await p.waitForTimeout(250)
  const has=await p.locator('#stray3d').count()
  for(const [tag,ms] of [['a',1300],['b',2300],['c',3200]]){await p.waitForTimeout(ms);await p.screenshot({path:`${out}/${name}_${tag}.png`})}
  const mode=await p.evaluate(()=>document.querySelector('#stray3d')?.dataset.mode||'ground-zero')
  report.push({name,mode,has,info})
  console.log(name,JSON.stringify({mode,has,where:info.where,lines:info.lines}))
  if(await p.locator('[data-a="pick-0"]').count())await p.click('[data-a="pick-0"]')
  await p.waitForTimeout(500)
  if(name==='split'||name==='chicxulub')await p.screenshot({path:`${out}/${name}_result.png`})
}
fs.writeFileSync(out+'/REPORT.json',JSON.stringify({report,errors},null,1))
console.log('errors',errors.length?errors.slice(0,6):'none')
await browser.close();server.close()
