// claude • v0.58: the dinosaur-killer only, frames through its aftermath (after the firestorm fix). _out/look-v058/strays/chx_*.png
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from '../../tools/serve.mjs'
const out='_out/look-v058/strays';fs.mkdirSync(out,{recursive:true})
const server=await serve(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('cold.settings',JSON.stringify({councils:false,migrated056:1}))})
await p.reload();await p.waitForFunction(()=>window.cold,null,{timeout:20000})
await p.click('[data-a="start"]');await p.waitForTimeout(900);if(await p.locator('[data-a="acceptd20"]').count())await p.click('[data-a="acceptd20"]');await p.waitForTimeout(600)
await p.evaluate(async()=>{const S=await import('/src/strays.js'),G=await import('/src/sim.js'),s=window.cold.state
  const target={kind:'home',planet:s.planets.findIndex(q=>q.side===1),side:1},st={n:7,wid:1,slot:0,cls:'giant',plain:false,spotted:s.t-30,end:s.t,target,extinction:true}
  s.strays=[st];let ev=S.strayImpact(s,st,{tell:(s,m)=>s.log.unshift([s.t,m]),strikeExile:()=>{},colonySites:G.colonySites})
  ev.res.ending='chicxulub';s.event=ev;document.querySelector('[data-a^="speed-"]')?.click()})
for(const t of [3.6,5.0,7.0,9.5]){await p.waitForTimeout(t*1000-(t===3.6?0:[3.6,5.0,7.0,9.5][[3.6,5.0,7.0,9.5].indexOf(t)-1]*1000));await p.screenshot({path:`${out}/chx_${t}.png`,clip:{x:150,y:160,width:980,height:260}})}
console.log('mode',await p.evaluate(()=>document.querySelector('#stray3d')?.dataset.mode),'errors',errors.length?errors:'none')
await browser.close();server.close()
