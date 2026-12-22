// claude • the Chain of command splash page and the jam page (honest Pylon line). _out/look-v058/splash_*.png
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from '../../tools/serve.mjs'
const out='_out/look-v058';fs.mkdirSync(out,{recursive:true})
const server=await serve(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForSelector('[data-a="page-6"]',{timeout:15000})
await p.click('[data-a="page-6"]');await p.waitForTimeout(500);await p.screenshot({path:out+'/splash_chain.png'})
await p.click('[data-a="page-4"]');await p.waitForTimeout(400);await p.screenshot({path:out+'/splash_jam.png'})
await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft')
const at=await p.evaluate(()=>document.querySelector('.eyebrow')?.textContent)
console.log('after 5 x ArrowLeft from page 4:',at,'errors',errors.length?errors:'none')
await browser.close();server.close()
