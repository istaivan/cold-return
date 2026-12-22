import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-networking','--disable-breakpad']})
try {
  const page=await browser.newPage({viewport:{width:1340,height:1000},reducedMotion:'reduce',offline:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror', e=>errors.push(e.message))
  await page.goto(new URL('index.html',import.meta.url).href)
  await page.waitForFunction(()=>window.checks?.comet===true)
  await page.screenshot({path:fileURLToPath(new URL('preview.png',import.meta.url)),fullPage:true})
  // Chrome assigns opaque origins to local files. Serve the same bytes in
  // memory on one origin for pixel reads, keeping networking disabled.
  await page.route('https://comet.invalid/**', route=>{
    const name=new URL(route.request().url()).pathname.slice(1)
    if(!/^(index\.html|comet\.js|assets\/[a-z0-9-]+\.png)$/.test(name))return route.abort()
    return route.fulfill({path:fileURLToPath(new URL(name,import.meta.url))})
  })
  await page.goto('https://comet.invalid/index.html')
  await page.waitForFunction(()=>window.checks?.comet===true)
  const signal=()=>page.evaluate(()=>{
    const c=document.querySelector('canvas').getContext('2d')
    const b=c.getImageData(690,112,520,250).data
    let energy=0
    for(let i=0;i<b.length;i+=4) energy+=b[i]+b[i+1]+b[i+2]
    return energy
  })
  await page.locator('#labels').click()
  const near=await signal()
  await page.locator('#distance').fill('10')
  const far=await signal()
  assert(near>1.4*far)
  await page.locator('#distance').fill('2')
  assert.match(await page.locator('#flux').textContent(),/^25\.0%/)
  await page.locator('#motion').click()
  await page.waitForFunction(()=>time>.1)
  await page.locator('#motion').click()
  const catalog=JSON.parse(readFileSync(new URL('assets/catalog.json',import.meta.url)))
  for (const [name,s] of Object.entries(catalog)){
    const data=readFileSync(new URL('assets/'+name+(s.rate?'.wav':'.png'),import.meta.url)).toString('base64')
    const good=await page.evaluate(async({data,s})=>{
      if(s.rate){
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
        const wave=await new OfflineAudioContext(1,44100,44100).decodeAudioData(bytes.buffer)
        return Math.abs(wave.duration-s.seconds)<.001 && wave.getChannelData(0).some(v=>Math.abs(v)>.02)
      }
      const image=new Image()
      image.src='data:image/png;base64,'+data
      await image.decode()
      return image.naturalWidth===s.width && image.naturalHeight===s.height
    },{data,s})
    assert(good,name)
  }
  assert.deepEqual(errors,[])
  console.log('COMET OK',Object.keys(catalog).length,'twins. Near/far tail brightness ratio', (near/far).toFixed(2))
} finally {await browser.close()}
