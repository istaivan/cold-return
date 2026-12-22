import fs from 'node:fs'
import {chromium} from 'playwright-core'
import {serve} from './serve.mjs'
import assert from 'node:assert/strict'
// Muted pilot. It plays through visible controls and visible intel only: the intercepted formation (e.seen),
// never the hidden one. --take records a real-time session of at least five minutes, playing consecutive
// campaigns when one war ends sooner. Every frame keeps its screencast timestamp so tools/video.py can cut real time.
const rehearse=process.argv.includes('--rehearse'), take=rehearse||process.argv.includes('--take'), quick=process.argv.includes('--first')
const version=fs.readFileSync('VERSION','utf8').trim()
const out=rehearse?'_out/rehearse-v'+version.replace('.',''):take?'promo/v'+version:'_out/play'
const REAL=300, LIMIT=take?16*60e3:6*60e3
fs.mkdirSync(out,{recursive:true})
const server=await serve()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-crash-reporter','--disable-breakpad']})
const p=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[],marks=[],times=[],log=msg=>{console.log(msg);fs.appendFileSync('_out/play.log',new Date().toISOString()+' '+msg+'\n')}
p.on('requestfailed',req=>{if(!req.url().startsWith('blob:'))log('request failed '+req.url().slice(0,155))})
p.on('pageerror',e=>{errors.push(e.message);log(e.stack)})
p.on('console',m=>{if(m.type()==='error')log(m.text())})
p.setDefaultTimeout(7000)
const sleep=ms=>p.waitForTimeout(ms)
let start=0,frames=0,cdp
const elapsed=()=>(Date.now()-start)/1000
// Real time is what the screencast actually covered, from its own frame timestamps, not the wall clock.
const span=()=>times.length>1?times.at(-1)-times[0]:0
const shot=async name=>{
  await sleep(240)
  if(take&&!rehearse&&fs.existsSync(out+'/'+name+'.png'))throw Error('keep forever '+name)
  await p.screenshot({path:out+'/'+name+'.png'})
  marks.push([name,elapsed()]);log('shot '+name)
}
const once=async name=>{if(!marks.some(([n])=>n===name))await shot(name)}
async function click(id,ms=1100){
  // v0.59 rehearsal fix: at 100x the game redraws its controls each cycle, so a button found a moment ago can be
  // replaced before the click. Look it up again (up to three times) instead of failing on a detached element.
  let b=null
  for(let k=0;k<3&&!b;k++){
    const loc=p.locator(id.startsWith('#')||id.startsWith('[')?id:'[data-a="'+id+'"]').first()
    try{
      if(!await loc.count()||!await loc.isVisible()||!await loc.isEnabled())return false
      await loc.scrollIntoViewIfNeeded({timeout:2000})
      b=await loc.boundingBox()
    }catch(err){if(!/not attached|detached|Target closed/i.test(err.message))throw err;await sleep(150)}
  }
  if(!b)return false
  await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5,{steps:take?7:1})
  await p.mouse.click(b.x+b.width*.5,b.y+b.height*.5)
  await sleep(take?ms:75)
  return true
}
const state=()=>p.evaluate(()=>window.cold.state)
// Draft like a player reading the cards: hull when hurt, otherwise attack, intel and fleets.
// War Council: watch the first three addresses through (the take keeps stills), then skip future councils as a player might.
let councils=0
async function council(){
  if(!await p.locator('#council').isVisible().catch(()=>false))return false
  councils++
  if(take&&councils<=1){
    // v0.52 rehearsal: one still of each shot (the first rehearsal's fixed timings caught the leader three times)
    const want={leader:'21_council_leader',host:'22_council_host',crew:'23_council_crew',physics:'24_council_physics',launch:'25_council_launch',card:'28_council_style',radio:'28_council_style',poster:'28_council_style',mosaic:'28_council_style'}
    for(let w=0;w<240&&await p.locator('#council').isVisible().catch(()=>false);w++){
      const shot=await p.locator('#council').getAttribute('data-shot').catch(()=>null)
      if(shot&&want[shot]&&!marks.some(([n])=>n===want[shot])){await sleep(1400);await once(want[shot])}
      await sleep(500)
    }
  }else{
    await p.locator('#council [data-c="'+(take?'never':'skip')+'"]').click().catch(()=>{});await sleep(take?700:40)
  }
  await sleep(take?600:30)
  return true
}
// v0.58: stray comets are rare (1% a cycle in most systems), so a five-minute take may never meet one. After the real-time
// recording has stopped, three strikes are STAGED on the live campaign state through the real sim module
// (live/src/strays.js strayImpact) and the real cutscene: the stills say _staged in their names. Natural strikes met in
// play are kept as 39_stray.
async function gallery(){
  const cases=[['40_stray_moon_staged','moon','green',false],['41_stray_giant_staged','giant','fragment',false],['42_stray_extinction_staged','home1','giant',true]]
  for(const [name,kind,cls,ext] of cases){
    await p.evaluate(async([kind,cls,ext])=>{
      const S=await import('/src/strays.js'),G=await import('/src/sim.js'),s=window.cold.state
      s.result='';s.ending=undefined;s.event=null;for(const c of s.civs){c.extinct=undefined;c.hp=Math.max(c.hp,40);c.tech=0;c.pd=0;c.bases=(c.bases||[]).filter(b=>b!=='mirror');c.deflections=0}
      if(s.flux===undefined)S.initStrays(s)
      const pi=s.planets.findIndex(q=>q.side===-1&&q.moons>0)
      let target
      if(kind==='moon')target={kind:'moon',planet:Math.max(0,pi),side:-1}
      else if(kind==='giant'){let j=s.planets.findIndex(q=>q.side===-1&&/gas|giant|ringed/i.test(q.kind));if(j<0){j=s.planets.findIndex(q=>q.side===-1);s.planets[j].kind='Gas'};target={kind:'planet',planet:j,side:-1}}
      else target={kind:'home',planet:s.planets.findIndex(q=>q.side===1),side:1}
      const n=(s.strayCount||0)+1;s.strayCount=n
      const st={n,wid:900+n,slot:0,cls,plain:false,spotted:s.t-40,end:s.t,target,extinction:ext}
      s.strays=[st]
      const ev=S.strayImpact(s,st,{tell:(s,m)=>s.log.unshift([s.t,m]),strikeExile:()=>{},colonySites:G.colonySites})
      if(ev){s.event=ev;if(ext){s.result='Victory';s.ending='extinction'}}
      document.querySelector('[data-a^="speed-"]')?.click()
    },[kind,cls,ext])
    await sleep(5600);await shot(name);await click('pick-0',600)
  }
}
const draftOrder=a=>a.hp<a.max*.33?[0,5,1,7,4,2,3,6]:[1,6,7,0,5,4,2,3]
async function campaign(n){
  let battles=0,events=0,approaches=0,s
  if(n>0){await click('confirm',1500);log('campaign '+(n+1)+' at '+elapsed().toFixed(0)+' s')}
  // v0.53: pause to capture the photoreal 3D D20 (+ optional D4) Serendipity roll at campaign start!
  if(await p.locator('[data-a="acceptd20"]').isVisible().catch(()=>false)){
    if(!n)for(let k=0;k<12&&(await state()).serendipity<.72;k++){
      if(!await click('reroll',600))break
    }
    await sleep(take?1700:200)
    if(!n)await once('26_d20_serendipity')
    await click('acceptd20',900)
  }
  s=await state()
  if(!n){
    assert(await click('watch',900))
    const rows=await p.locator('[data-track]').allInnerTexts()
    const targets=rows.map((text,i)=>({i,n:text.match(/[+-]?\d+\.\d+/g)?.map(Number)})).filter(x=>x.n?.[0]<0)
    const best=targets.sort((a,b)=>b.n[1]-a.n[1])[0]
    assert(best)
    await click('[data-track="'+best.i+'"]',900)
    const slider=p.locator('#wslider')
    await slider.press('Home');await sleep(take?650:30);await slider.press('End')
    await once('35_farwatch')
    await click('[data-reward="echo"]',850)
    assert((await state()).scanUntil>0)
    await click('close',350)
  }
  if(n)await click('scan')
  s=await state()
  await click('core-'+s.civs[1].weak)
  if(!n&&await click('base',850))await once('32_starbase')
  await click('launch',350)
  await council()
  // v0.51 takes: a competent player researches toward shipyards at once (the tour does it in campaign 1)
  if(n>0)await click('focus')
  if(!(await state()).event)await click('speed-0')
  if(!n){
    await shot('08_launch')
    if((await state()).event)await click('pick-0')
    await p.mouse.move(355,340);await p.mouse.down();await p.mouse.move(458,370,{steps:12});await p.mouse.up();await p.mouse.wheel(0,-70);await click('tilt');await shot('09_orbit')
    await click('system',2200);await shot('10_transfer');await click('close')
    await click('life',2000);await shot('11_species')
    await click('side-1',2000);await shot('12_rival');await click('close')
    await click('focus')
    await click('help',1700);await click('close')
    await click('#band',1300);await click('#skip');await click('#band')
    await click('log');await shot('13_log')
    if(await click('archive',800)){await once('36_lucasta');await click('readall',950);await click('silence',300)}
    await click('close')
    if(quick)return {battles,events,s:await state()}
  }
  for(let j=0;j<90;j++){
    if(await council())continue
    if(await p.locator('#address').count()){
      if(take||!marks.some(([n])=>n==='37_flightdeck')){
        await sleep(2800);await once('37_flightdeck')
        await p.waitForSelector('#address[data-stage="bridge"]',{timeout:19000})
        await once('38_hologram')
        if(take)await sleep(3100)
      }
      await click('#address button',300)
      continue
    }
    if(await p.locator('[data-a="closebattle"]').isVisible().catch(()=>false)){
      await sleep(take?2600:120)
      await once('27_battle_cutscene')
      await click('closebattle',800)
      continue
    }
    s=await state()
    if(s.event?.kind==='stray'){
      // v0.58: a stray comet that belonged to no one struck something (it can end the war by extinction): watch, carry on
      await sleep(take?3800:60);await once('39_stray');await sleep(take?2400:20)
      await click('pick-0');continue
    }
    if(s.event?.kind==='graze'){
      // v0.59: a near miss: hear the leader's comeback and the crowd, then seize the comet if we can afford it
      await sleep(take?2900:60);await once('43_near_miss');await sleep(take?2300:0)   // the still catches the comet crossing the limb
      const can=await p.locator('[data-a="pick-0"]').isEnabled().catch(()=>false)
      await sleep(take?1400:20);await click(can?'pick-0':'pick-1');continue
    }
    if(s.event?.kind==='fortune'){await sleep(take?2600:40);await once('44_fortune');await click('pick-0');continue}
    if(s.result)break
    const a=s.civs[0],e=s.event
    if(e?.kind==='near'){
      // Final approach: watch the first few comets wake (or stay frozen), then skip as a player would.
      approaches++
      await once(e.awake?'19_comet':'20_cold')
      await sleep(take?3400:20)
      await click('pick-'+(approaches>=3?1:0))
      continue
    }
    if(e?.kind==='impact'&&take&&!marks.some(([n])=>n==='30_ground_zero')){
      // v0.55: the ground-zero act at the struck spot: the column rising and the shockwave crossing the terrain
      await sleep(2600);await once('30_ground_zero');await sleep(900);await once('31_shockwave')
    }
    if(e?.kind==='battle'&&await p.locator('#address').count())continue
    if(e){
      const war=e.kind==='battle'
      if(war&&++battles===1)await once('16_battle')
      if(!war&&++events===1)await once('14_adapt')
      if(events===5&&!war)await once('17_adapted')
      const pick=war?(e.seen>=0?(e.seen+1)%3:1):e.draw.indexOf(draftOrder(a).find(k=>e.draw.includes(k)))
      await sleep(take?2250:20)
      await click('pick-'+pick)
      continue
    }
    if(a.tech>=(s.serendipity>=.72?6:3)&&a.focus!==3)await click('focus')
    if(!a.bases.length&&a.ore>=28&&await click('base',850)){await once('32_starbase');continue}
    if(a.scans<3&&a.ore>31)await click('scan')
    if(a.mines<2&&a.ore>=48)await click('mine')
    if(s.serendipity>=.04&&a.tech>=1&&(a.pd||0)<2&&a.ore>=40)await click('pd')
    if(s.serendipity>=.04&&a.tech>=1&&s.flight.some(f=>f.side===1&&f.kind!=='missile'&&!f.fractured)&&a.ore>=32)await click('deflect')
    if(s.serendipity>=.04&&a.tech>=2&&s.t>=(a.mReady||0)&&a.ore>=38){await click('mtgt');await click('missile')}
    if(s.serendipity>=.04&&a.tech>=2&&(a.colonies||0)<1&&a.ore>=48)await click('colony')
    if(a.hp<a.max*.4&&a.ore>=45)await click('repair')
    // v0.55: raise a starbase now and then, arm a stratagem before a launch, and carry the war to other suns once both sides hold FTL
    const STB=['tug','picket','mirror','driver','ark','yard','gate'],ST=['sling','decoy','dark','frag','dive','gatethrow','feint','truce','sabotage']
    if(a.ore>=40&&(a.bases||[]).length<4){
      for(let k=0;k<7;k++){const ss=await state(),want=STB.findIndex(id=>!(ss.civs[0].bases||[]).includes(id));const cur=await p.locator('[data-a="base"]').isEnabled().catch(()=>false);if(cur)break;await click('bsel',take?250:20);if(want<0)break}
      if(await click('base',take?700:40))await once('32_starbase')
    }
    if(!a.armed&&a.ore>=12&&(a.ready>s.t||a.ore>=32||a.ore<20)){
      for(let k=0;k<9;k++){const ok=await p.locator('[data-a="strat"]').isEnabled().catch(()=>false);const lbl=await p.locator('[data-a="gsel"]').innerText().catch(()=>'');if(ok&&/Slingshot|Fragmentation|Sunward|Decoy|Gate/.test(lbl))break;await click('gsel',take?220:20)}
      if(await click('strat',take?600:40))await once('33_stratagem')
    }
    if(s.ftlWar&&a.ftl&&(!marks.some(([n])=>n==='34_sectors')||(a.ships>=2&&a.ore>=14))&&await p.locator('[data-a="sectors"]').isVisible().catch(()=>false)){
      await click('sectors',take?1600:60)
      const k=s.neighbors.findIndex(nb=>nb.garrison[0]&&nb.garrison[1])>=0?s.neighbors.findIndex(nb=>nb.garrison[0]&&nb.garrison[1]):s.neighbors.findIndex(nb=>nb.control!==0&&!nb.arrive[0].length)
      if(k>=0){await click('sector-'+k,take?1400:40);await click('warp-'+k,take?1400:40)}
      await once('34_sectors');await click('close',take?600:30)
    }
    if(a.ore>44)await click(s.serendipity>=.15&&a.tech>=3?'fleet':'shield')
    if(events>=2)await once('15_defense')
    if(a.ready<=s.t&&a.ore>=20){if(a.scans>=3||s.scanUntil>s.t)await click('core-'+s.civs[1].weak);await click('launch',200)}
    if(!(await state()).event&&!(await state()).result){
      if(take){
        // 100x keeps the home governor working; 10x bursts cost about 4 points of win rate (v0.51 finding)
        await click('speed-100',2600)
        if(!(await state()).event&&!(await state()).result)await click('jump')
      }else await click('jump')
    }
    if(j%4===0)log('cycle '+s.turn+' hull '+s.civs.map(c=>c.hp)+' frame '+frames+' t '+elapsed().toFixed(0)+' s')
  }
  s=await state()
  if(!s.result){await shot('stopped');log('Last decision '+s.event?.kind+' turn '+s.turn)}
  assert(s.result);assert(events>0)
  log('campaign '+(n+1)+' '+s.result+' year '+s.t+' battles '+battles+' drafts '+events+' seed '+s.seed+' at '+elapsed().toFixed(0)+' s')
  return {battles,events,approaches,s}
}
// Clear old frames BEFORE any clock starts. Deleting thousands of JPEGs once took about 80 s and was counted as play (v0.51 take1).
if(take&&fs.existsSync('_out/frames'))fs.renameSync('_out/frames','_out/frames-before-'+Date.now())
try{
  await p.goto('http://127.0.0.1:'+server.address().port+'/')
  await p.waitForFunction(()=>window.cold!=null,null,{timeout:20000})
  const checks=await p.evaluate(()=>window.cold.selfCheck())
  log(JSON.stringify(checks))
  await shot('01_title');await shot('02_hero')
  for(let i=1;i<=5;i++){await click('page-'+i);await shot('0'+(i+2)+'_brief')}
  await click('page-0')
  start=Date.now()
  if(take){
    const dir='_out/frames';fs.mkdirSync(dir,{recursive:true})
    cdp=await p.context().newCDPSession(p)
    cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
      cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
      fs.writeFileSync(dir+'/'+String(frames++).padStart(6,'0')+'.jpg',Buffer.from(data,'base64'))
      times.push(metadata.timestamp)
    })
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:1280,maxHeight:720,everyNthFrame:2})
  }
  await click('start')
  const runs=[]
  for(let n=0;n<6;n++){
    const r=await campaign(n)
    runs.push(r)
    if(quick)break
    if(n===0)await shot('18_result')
    // Play on to the next system until the real-time session reaches five minutes.
    if(!take||span()>=REAL+8||Date.now()-start>LIMIT)break
  }
  if(quick){log('FIRST OK');assert(Object.values(checks).every(Boolean))}
  else{
    const s=runs.at(-1).s
    assert(runs.reduce((a,r)=>a+r.battles,0)>0)
    if(take){
      await sleep(3400);await cdp.send('Page.stopScreencast')
      fs.writeFileSync('_out/frames/times.json',JSON.stringify(times))
      const seconds=span()
      assert(seconds>=REAL,'real-time session '+seconds.toFixed(1)+' s of screencast is shorter than five minutes')
      fs.writeFileSync(out+'/phase_marks.json',JSON.stringify({marks:marks.slice(7),frames,seconds,wall:elapsed(),realtime:true,
        campaigns:runs.map(r=>({seed:r.s.seed,result:r.s.result,year:r.s.t,battles:r.battles,drafts:r.events,approaches:r.approaches}))},null,2))
    }
    await click('home');await p.reload();await p.waitForFunction(()=>window.cold!=null)
    await click('start');assert.equal((await state()).result,s.result)
    if(take)await gallery()
    assert(Object.values(checks).every(Boolean));assert.deepEqual(errors,[])
    log('PLAY OK '+runs.map(r=>r.s.result).join('+')+' year '+s.t+' battles '+runs.map(r=>r.battles).join('+')+' drafts '+runs.map(r=>r.events).join('+')+' seed '+s.seed+(take?' real '+span().toFixed(0)+' s of screencast':''))
  }
}finally{await browser.close();server.close()}
