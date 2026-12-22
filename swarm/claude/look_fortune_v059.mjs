// claude • v0.59 look: a near miss (modal, flyby cutscene, seize), a fortune card, and the Konami oddity with the
// Settings count. Muted, headless, local server. _out/look-v059/*.png
import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from '../../tools/serve.mjs'
const out='_out/look-v059';fs.mkdirSync(out,{recursive:true})
const server=await serve(),browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.evaluate(()=>{localStorage.clear();localStorage.setItem('cold.settings',JSON.stringify({councils:false,migrated056:1}))})
await p.reload();await p.waitForFunction(()=>window.cold,null,{timeout:20000})
for(const k of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'])await p.keyboard.press(k)
await p.waitForTimeout(1200);await p.screenshot({path:out+'/konami_title.png'})
await p.click('[data-a="start"]');await p.waitForTimeout(900);if(await p.locator('[data-a="acceptd20"]').count())await p.click('[data-a="acceptd20"]');await p.waitForTimeout(600)
const before=await p.evaluate(async()=>{const F=await import('/src/fortune.js'),s=window.cold.state
  s.civs[0].ore=40;const g=F.makeGraze(s,0,{cls:'green',type:2,force:5,source:'rival'});g.free=false;g.cost=5;s.event={kind:'graze',g}
  document.querySelector('[data-a="speed-0"]')?.click();return s.flight.length})
await p.waitForTimeout(1500);await p.screenshot({path:out+'/near_miss_a.png'})
await p.waitForTimeout(2200);await p.screenshot({path:out+'/near_miss_b.png'})
await p.click('[data-a="pick-0"]');await p.waitForTimeout(500)
const after=await p.evaluate(()=>{const s=window.cold.state,f=s.flight.at(-1);return {flights:s.flight.length,reversal:f?.reversal,type:f?.type,ore:s.civs[0].ore,log:s.log[0][1]}})
await p.evaluate(()=>{const s=window.cold.state;s.civs[0].hp=20;s.event={kind:'fortune',id:'miracle',name:'The ice holds',line:'The ice beneath the capital held when nothing else did. Engineers seal the deep shelters: the world is restored to 70 hull (+50). It will not happen twice.',side:0,t:s.t};document.querySelector('[data-a="speed-0"]')?.click()})
await p.waitForTimeout(700);await p.screenshot({path:out+'/fortune.png'})
await p.click('[data-a="pick-0"]');await p.waitForTimeout(300);await p.click('[data-a="settings"]');await p.waitForTimeout(500);await p.screenshot({path:out+'/settings_oddities.png'})
console.log('flights',before,'->',JSON.stringify(after),'errors',errors.length?errors.slice(0,5):'none')
await browser.close();server.close()
