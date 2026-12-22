// Playwright serves patched responses from memory. No build, server or game writes.
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { selfCheck, distanceAt } from './flight.js'
import * as sim from '../../../live/src/sim.js'
assert(selfCheck())
for(let seed=1;seed<=96;seed++){
  const {inner,outer}=sim.create(seed)
  let previous=outer+1
  for(let i=0;i<=50;i++){
    const d=distanceAt(inner,outer,0,i/50)
    assert(d<previous && d>=inner-1e-9 && d<=outer+1e-9)
    assert(Math.abs(d-distanceAt(inner,outer,1,1-i/50))<1e-8)
    previous=d
  }
}
const live=new URL('../../../live/',import.meta.url)
const here=new URL('.',import.meta.url)
function inject(js){
  const edits=[
    ["if(tab==='log')return", "if(tab==='forecast')return modal('Comet activity','<div id=\"forecast\"></div>');if(tab==='log')return"],
    ["Dispatches',","Dispatches',"+' (s.flight.length?B("forecast","Comet activity"):"")+'],
    ["if($('#fauna'))","if($('#forecast'))cleanup=mountFlight($('#forecast'),s,s.flight[0],'/lab/assets/');if($('#fauna'))"],
    ["['system','life','help','log']","['system','life','help','log','forecast']"],
    ["manifest:counts.JavaScript>0","manifest:counts.JavaScript>0,comet:flightCheck()"]
  ]
  for(const [a,b] of edits){assert(js.includes(a),a);js=js.replace(a,b)}
  return "import {mountFlight,selfCheck as flightCheck} from '/lab/flight.js'\n"+js
}
const main=inject(readFileSync(new URL('src/main.js',live),'utf8'))
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--disable-background-networking','--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
  const errors=[]
  page.setDefaultTimeout(8000)
  page.on('pageerror',error=>errors.push(error.message))
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    const name=url.pathname.slice(1)||'index.html'
    if(url.origin!=='https://cold.invalid'|| !/^[a-z0-9_.\/-]+$/i.test(name)||name.includes('..'))return route.abort()
    if(name==='index.html')return route.fulfill({contentType:'text/html',body:readFileSync(new URL(name,live),'utf8').replace('</head>','<script src="/lab/comet.js"></script></head>')})
    if(name==='src/main.js')return route.fulfill({body:main,contentType:'text/javascript'})
    return route.fulfill({path:fileURLToPath(name.startsWith('lab/')?new URL(name.slice(4),here):new URL(name,live))})
  })
  await page.goto('https://cold.invalid/')
  await page.waitForFunction(()=>window.cold)
  assert((await page.evaluate(()=>window.cold.selfCheck())).comet)
  const click=id=>page.locator('[data-a="'+id+'"]').click()
  await click('start')
  // Only the preview selects an illustrative system. Generate each via normal controls.
  for(let tries=0;tries<20;tries++){
    if(await page.evaluate(()=>cold.state.inner/cold.state.hz<1.8))break
    await click('home')
    await click('new')
    await click('confirm')
  }
  await click('launch')
  await click('speed-0')
  await click('log')
  await click('forecast')
  await page.waitForFunction(()=>document.querySelector('#forecast canvas')?.getContext('2d').getImageData(0,0,1,1).data[3]===255)
  const before=await page.evaluate(()=>JSON.stringify(cold.state))
  const text=page.locator('#forecast .sub')
  const current=await text.textContent()
  await page.locator('#forecast input').fill('0')
  assert.match(await text.textContent(),/^Forecast/)
  await page.screenshot({path:fileURLToPath(new URL('in-game.png',here))})
  await page.locator('#forecast button').click()
  assert.equal(await text.textContent(),current)
  await click('close')
  assert.equal(await page.evaluate(()=>JSON.stringify(cold.state)),before)
  assert.deepEqual(errors,[])
  console.log('FLIGHT OK 96 seeds, launch, log, forecast, now, close, unchanged campaign')
} finally {await browser.close()}
