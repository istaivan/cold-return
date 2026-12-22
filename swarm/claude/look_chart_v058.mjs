// claude • v0.58: the chart's wanderers in a young, high-flux system, a few wearing real classes, and one inbound stray.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from '../../tools/serve.mjs'
const seed=+process.argv[2]||1
const out='_out/look-v058';fs.mkdirSync(out,{recursive:true})
const server=await serve(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('cold.settings',JSON.stringify({councils:false,migrated056:1}))})
await p.reload();await p.waitForFunction(()=>window.cold,null,{timeout:20000})
await p.click('[data-a="start"]');await p.waitForTimeout(900);if(await p.locator('[data-a="acceptd20"]').count())await p.click('[data-a="acceptd20"]');await p.waitForTimeout(600)
const info=await p.evaluate(async(seed)=>{const S=await import('/src/strays.js'),s=window.cold.state
  s.seed=seed;S.initStrays(s);['green','blue','oort','fragment','binary','dark','giant'].forEach((c,k)=>{s.wild[3+k*4].plain=false;s.wild[3+k*4].cls=c})
  s.strays=[{n:1,slot:1,cls:'green',plain:false,spotted:s.t,end:s.t+120,target:{kind:'home',planet:s.planets.findIndex(q=>q.side===1),side:1}}]
  s.t+=60;document.querySelector('[data-a="speed-0"]')?.click()
  return {flux:s.flux,cause:s.fluxCause,wild:s.wild.length}},seed)
await p.waitForTimeout(3500)
await p.screenshot({path:out+'/chart_young.png'})
const st=await p.evaluate(()=>window.__coldSpace?.stats())
console.log(JSON.stringify(info),JSON.stringify(st),'errors',errors.length?errors:'none')
await browser.close();server.close()
