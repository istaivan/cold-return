// claude • v0.58 look at the title-screen copyright line: stills through a cascade, then away to the briefing and back
// (each return is a new visit). Muted, headless, local server only. Output: _out/look-v058/.
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from '../../tools/serve.mjs'
const out='_out/look-v058';fs.mkdirSync(out,{recursive:true})
const server=await serve()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'})
await p.waitForSelector('#cprt',{timeout:15000})
const info=async()=>p.evaluate(()=>{const c=document.querySelector('#cprt');return c?{...c.dataset}:null})
const clip={x:60,y:240,width:700,height:200}
for(const [i,ms] of [[0,700],[1,500],[2,500],[3,700],[4,1600]].entries()){await p.waitForTimeout(ms[1]);await p.screenshot({path:`${out}/cprt_v1_${i}.png`,clip})}
console.log('visit 1',JSON.stringify(await info()))
for(let v=2;v<=4;v++){
  await p.click('[data-a="page-1"]');await p.waitForTimeout(400)
  await p.click('[data-a="page-0"]');await p.waitForTimeout(1500)
  await p.screenshot({path:`${out}/cprt_v${v}_mid.png`,clip})
  await p.waitForTimeout(3000);await p.screenshot({path:`${out}/cprt_v${v}_rest.png`,clip})
  console.log('visit '+v,JSON.stringify(await info()))
}
await p.screenshot({path:`${out}/title_full.png`})
const check=await p.evaluate(async()=>{for(let i=0;i<80&&!window.cold;i++)await new Promise(r=>setTimeout(r,100));return window.cold?(await window.cold.selfCheck()).copyright:null})
console.log('copyright selfCheck',check,'errors',errors.length?errors:'none')
await browser.close();server.close()
