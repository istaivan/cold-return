import * as g from './sim.js'
import * as view from './orbits.js'
import * as radio from './radio.js'
import * as tactical from './tactical.js'
import * as council from './council.js'
import * as fauna from '../fauna/view.js'
import { buildCreatureMesh } from '../fauna/geometry.js'
import * as comet from '../comet/flight.js'
import * as ships from '../fleet/ships.js'
import * as battle3d from '../fleet/battle3d.js'
import { composeBattleVoiceover } from '../fleet/quotes.js'
import * as d20 from '../dice/d20.js'
import * as impact3d from '../impact/view.js'
import * as stray3d from '../stray/view.js'
import {COMEBACKS,cite as comebackCite,say as comebackSay} from '../speech/comebacks.js'
import {voices as voiceLen} from '../speech/voices.js'
import {lines as orLines} from '../speech/oration.js'
import {kinds as cometKinds,byId as cometKind} from '../comet/catalog.js'
import {mountCopyright,selfCheck as copyrightCheck} from './copyright.js'
import * as eggs from './eggs.js'
import {counts,version} from './counts.js'
import {specFor,describe as bodyOf,CLADES,DOCTRINES,BIOMES,voiceFor} from '../fauna/clades.js'
import * as watch from '../watch/view.js'
import {commit as lockWatch,epoch as watchEpoch} from '../watch/survey.js'
import {STARBASES,STRATAGEMS,moonById,PLANET_NOTES,siteValue,selfCheck as strategyCheck} from './strategy.js'
import * as prosody from '../speech/prosody.js'
import * as settings from './settings.js'
import * as looks from './looks.js'
import * as sector from '../space/sector.js'
import {index as voicePacks,library,player,selfCheck as audioCheck} from '../speech/channel.js'
import * as address from '../fleet/address.js'
const received=new WeakSet()
const authors=[...new Set(library.map(x=>x.a))]
let reader=0

const $=q=>document.querySelector(q),ui=$('#ui'),key='cold.campaign.055'
let bSel=0,gSel=0,phageView=1,sectorIdx=0,pendingNotice=''
const clipCount=Object.values(voicePacks||{}).reduce((a,v)=>a+Object.keys(v).length,0)
let s,page=0,speed=0,carry=0,tab='',type=0,mTarget=0,shipIdx=0,tilt=.48,enemy=0,cleanup,cleanupShip=null,cleanupVoice=null,d20Inst=null,lastBattleCtx=null,map,mode='title',loaded=false,cache,heard
function resize(){$('#game').style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/1280,innerHeight/720)+')'}
resize();window.onresize=resize
let sighted=new Set(),seenLaunches=0,councilOn=false,notice=''
try{sighted=new Set(JSON.parse(localStorage.getItem('cold.comets')||'[]'))}catch{}
function sight(id){if(id&&!sighted.has(id)){sighted.add(id);try{localStorage.setItem('cold.comets',JSON.stringify([...sighted]))}catch{}}}
function save(){
  cache=JSON.stringify(s)
  try{localStorage.setItem(key,cache)}catch{}
}
try { cache=localStorage.getItem(key);if(cache&&!JSON.parse(cache).civs)cache=null }catch{cache=null}
const B=(id,text,cls='',off=false)=>`<button data-a="${id}" class="${cls}" ${off?'disabled':''}>${text}</button>`
const choose=(id,names,k)=>names.map((x,i)=>B(id+'-'+i,x,i===k?'active':'')).join('')
const pages=[
 ['First light'],
 ['The long winter','Your people live beneath the crust of a wandering dwarf planet. The inner world called your orbit “a clerical error.” Then it began moving ice.','Your reply is a snowball several kilometers across. Roll a procedural D20 at campaign start to set Technological Serendipity — from pure snowball purists to late-game warp starfleets.'],
 ['Command','Pick a core and launch. Most comets are wandering bodies intercepted by your tug ships and vectored sharply onto target. At medium and high serendipity, deploy nuclear missiles (targeting homeworlds, ore mines, starbases or colonies), nuclear comet deflectors, close-orbit PD, and colonies.','Break the rival hull or lead after 38 cycles. Fleet engagements are auto-fought 3D GalCiv-style modular battles shaped by your species genetics and mutations.'],
 ['Field science','Orbits use Kepler periods and true 3D inclinations. Travel compression, planetary population (200–340 HP), close-orbit PD, and drive eras scale smoothly along the Serendipity continuum via our Zig Wasm kernel.','Scan to intercept enemy telemetry. Comets wake as they fall starward. Exobiology, machine/cyborg evolution, and modular starship components are procedurally synthesized offline.'],
 ['Winter GenJam 2026','Snowball is literal here. Redirect frozen comets across a generated star system in this AI-assisted browser game.','New for the jam • campaign, 3D orbital map, 3D May Day parades, D20 serendipity roller, modular 3D fleets and original art. Reused • Phaser, Three.js (MIT), DPS tools, instrumentals, public-domain MIDI and LibriVox/Gutenberg speech corpus provenance. Honest timeline: everything through v0.58 was built before we opened a Pylon account, and the first Pylon commit is a labelled baseline of that earlier work.'],
 ['Flight manifest','Douglas P. Stoothoff   /   Design & 100 instrumentals<br>200 PD MIDI + 16 LibriVox human speech references   /   See LICENSES.md<br>Code assistance • Gemini (Agy), Claude, Codex & Cursor',Object.entries(counts).map(([k,v])=>k+' '+v).join('   ·   ')+' lines<br>Polyitch • C + WAT + Zig   /   Polyasset 1.45 • DXF fleet + orate with predictive prosody ('+clipCount.toLocaleString()+' voice clips)'],
 ['Chain of command','The premise text came first: Douglas, 20 December, 10:27 PM. On the 21st the primary seat went to whoever had budget left.<br><b>Astra (Codex)</b> • v0.50, shipped 7:28 AM<br><b>Claude</b> • v0.51 at 8:45 and v0.52 at 10:12<br><b>Gemini (AGY)</b> • v0.53 at 11:10 and v0.54 at 12:25 PM<br><b>Claude</b> built v0.55 • <b>Astra</b> shipped it at 4:19<br><b>Claude</b> built v0.56 • <b>Astra</b> folded it into v0.57 at 5:52<br><b>Claude</b> • v0.58 at 7:54 and v0.59 that night','<b>Delegated work.</b> Cursor (Grok Build) ran the swarm board and mail, caught two seats each told they were primary, then wrote the jam page, a quote corpus and 16 LibriVox readings that give the alien voices human timbre. Codex built the comet-science pack and promo tooling. Gemini built the species and the 3D chart before it led. Claude verified releases when it was not primary. Douglas designed and directed it all, wrote the 100 instrumentals, and made <b>pylonadd</b>: one command that commits through Pylon, mirrors to GitHub and pushes to hypolayer. Pylon came after v0.58; the full chronicle is in ROADMAP.md.','dense']
]
function clearActive(){
  cleanup?.();cleanup=null
  cleanupShip?.();cleanupShip=null
  cleanupVoice?.();cleanupVoice=null
  d20Inst?.dispose?.();d20Inst=null
}
// v0.58: the copyright line below the title (live/src/copyright.js). A visit is an arrival at the title from anywhere else.
let cprStop=null,cprVisit=0,lastView=''
function title(){
  $('#game').style.backgroundImage='';mode='title';speed=0;tab='';clearActive();cprStop?.();cprStop=null
  const [h,p,q,cls]=pages[page],last=pages.length-1
  ui.innerHTML=(page?`<div class="shade"></div><div class="splash"><div class="eyebrow">Field manual &nbsp; 0${page} / 0${last}</div><h2>${h}</h2><p class="${cls||''}">${p}</p><p class="${cls||''}">${q}</p><div class="cta row">${B('page-'+(page-1),'← Back')}${B('page-'+((page+1)%pages.length),page===last?'Title ↗':'Next →','hot')}${B('start',cache?'Resume':'Play')}</div></div>`:
  `<div class="title"><div class="eyebrow">An interplanetary strategy game</div><h1>COLD<span>RETURN</span></h1><canvas id="cprt" class="cprt" role="img" aria-label="(c) 2026 Douglas P. Stoothoff"></canvas><p>Two civilizations. A thousand winters.<br>Roll Serendipity. Send the first snowball across the void.</p><div class="row cta">${B('start',cache?'Resume →':'New campaign →','hot')}${cache?B('new','New game'):''}${B('page-1','Briefing')}</div></div>`)+
  `<div class="dots row">${pages.map(([n],i)=>`<button aria-label="${n}" data-a="page-${i}" class="${i===page?'active':''}"></button>`).join('')}<small>${h}</small></div><small class="version">WINTER GENJAM &nbsp; / &nbsp; V${version}</small>`
  if(!page){if(lastView!=='title')cprVisit++;lastView='title';const c=$('#cprt');if(c)cprStop=mountCopyright(c,{visit:cprVisit,onEgg:foundEgg})}else lastView='page'+page
}
function newGame(openD20=true){
  const seed=crypto.getRandomValues(new Uint32Array(1))[0]
  s=g.create(seed);if(!settings.get('approaches'))s.quiet=1;seenLaunches=0;type=0;mTarget=0;speed=0;tab=openD20?'d20':'';page=0;save()
}
// v0.58: stray comets (live/src/strays.js, live/stray/view.js). A wanderer from the chart that belonged to no one.
function strayModal(e){
  const ck=cometKind(e.cls),r=e.res,ext=r.ext,art=n=>(/^[aeiou]/i.test(n)?'an ':'a ')+n
  const head=(ext?'EXTINCTION-LEVEL STRAY • ':'Stray comet • ')+(e.st.plain?'Plain long-period comet':ck.name)+' • '+r.where
  const who=e.st.plain?'One of the plain white wanderers on our chart':'One of the wanderers on our chart, '+art(ck.name)+' like '+ck.exemplar+','
  return modal(head,`<div id="stray3d" class="${ext?'ext':''}"></div><p><b class="${ext?'fire':'ice'}">It belonged to no one.</b> ${who} turned inward ${e.t-e.st.spotted} years ago and struck ${r.where}${r.diverted?', after '+g.divertedPhrase(s,r.diverted):''}.</p><p>${r.lines.join(' ')}</p><p class="tiny">${e.st.plain?'':ck.fact+' • '}${g.fluxText(s)}</p>${B('pick-0',s.result?'The end of the war →':'Continue →','hot')}`,false)
}
function strayLines(e){
  const t=e.target,r=e.res,k=t.kind
  const mid=r.ending==='split'||(r.ext&&k==='planet'&&!r.giant)?'st.c.split':r.ending==='chicxulub'?'st.c.extinct':k==='home'?(t.side?'st.c.rival':'st.c.home'):k==='moon'?(r.shattered?'st.c.ring':'st.c.moon'):r.giant?'st.c.giant':k==='base'||k==='pd'?'st.c.base':k==='fleet'||k==='garrison'?'st.c.fleet':k==='mines'?'st.c.mines':'st.c.hit'
  return [e.st.n%2?'st.c.0':'st.c.1',mid,...(s.fluxCause==='young'&&e.st.n%3===0?['st.c.young']:[])]
}
function mountStrayScene(e){
  const t=e.target,r=e.res
  if((t.kind==='home'||t.kind==='colony')&&!r.ext){
    const side=t.side,struck=s.civs[side],ck=cometKind(e.cls),pf={tilt:(e.st.n*37)%60-30,start:e.st.spotted}
    const loc=t.kind==='home'?impact3d.computeImpactLocale(s,pf,side):null
    cleanup=impact3d.mountImpact($('#stray3d'),{seed:s.seed+e.st.n*131,payloadType:0,targetKind:t.kind==='home'?struck.kind:(s.planets[t.planet]?.kind||'Terran'),targetSide:side,localeInfo:loc,hit:r.hit||14,clade:struck.machine?null:struck.clade,
      style:looks.choose('impact',settings.get('impactStyle'),s.seed,e.st.n*13+1),shock:looks.choose('shock',settings.get('shockStyle'),s.seed,e.st.n*17+2,{payload:0,kind:struck.kind}),natural:{tint:e.st.plain?'#e6f7ff':(ck.look.tint||'#e6f7ff'),label:'Stray '+(e.st.plain?'comet':ck.name)}})
  }else cleanup=stray3d.mountStray($('#stray3d'),stray3d.sceneFor(s,e))
  if(settings.get('battleVoice'))cleanupVoice=council.speakSequence('crew',strayLines(e),radio.volume)
}
// v0.59: reversals of fortune (live/src/fortune.js). A comet missed us narrowly: the leader mocks it, the high
// command reports it, a real comeback lands, the crowd laughs in our own species' sound, and we may seize the comet.
function grazeAddress(e){
  const n=e.g.n,me=s.civs[0],k=(s.seed+n*7)>>>0
  const lead='nm.lead.'+(k%8),cb=COMEBACKS[(k*13+n)%COMEBACKS.length],cmd='nm.cmd.'+((k>>>3)%5)
  return {voice:voiceFor(me,0),lead,cb,cmd}
}
function grazeModal(e){
  const gz=e.g,ck=cometKind(gz.plain?'halley':gz.cls),me=s.civs[0],foe=s.civs[1],ad=grazeAddress(e)
  const who=gz.source==='rival'?foe.name+'\'s '+g.payloads[gz.type][0]:gz.source==='deflected'?'The comet we knocked aside':gz.source==='unannounced'?'A wanderer nobody saw coming':'A stray comet'
  const can=me.ore>=gz.cost&&gz.reversals<3
  const line=(tag,text,cls='')=>`<div class="nm-line ${cls}"><small>${tag}</small> ${text}</div>`
  return modal(`Near miss • ${gz.plain?'a plain long-period comet':ck.name} • ${gz.km.toLocaleString('en-US')} km`,`<div id="stray3d"></div>
  <p><b class="ice">${who} missed ${me.name} by ${gz.km.toLocaleString('en-US')} km.</b> ${gz.reversals?'It has already been turned '+gz.reversals+(gz.reversals>1?' times':' time')+'. ':''}${gz.free?'It passed so close that our tugs can catch it for nothing.':'Catching it costs a short tug burn: '+gz.cost+' ore.'}</p>
  <div class="nm-address">${line('LEADER',nmText(ad.lead))}${line('LEADER',comebackSay(ad.cb,(s.seed+gz.n)%6)+' <em>'+comebackCite(ad.cb)+'</em>')}${line('CROWD','laughter','crowd')}${line('HIGH COMMAND',nmText(ad.cmd))}</div>
  <div class="row cta">${B('pick-0',can?(gz.free?'Seize it • throw it at '+foe.name+' (free)':'Seize it • throw it at '+foe.name+' (−'+gz.cost+' ore)'):'Seize it (need '+gz.cost+' ore)','hot',!can)}${B('pick-1','Let it pass')}</div>`,false)
}
const nmText=id=>orLines[id]?.t||''
function mountGrazeScene(e){
  cleanup=stray3d.mountStray($('#stray3d'),stray3d.sceneForGraze(s,e.g))
  if(!settings.get('battleVoice'))return
  const ad=grazeAddress(e),dur=id=>(voiceLen[ad.voice]?.[id]||3)
  const timers=[],stops=[]
  let laugh=null
  stops.push(council.speakSequence(ad.voice,[ad.lead,ad.cb.id],radio.volume))
  timers.push(setTimeout(()=>{laugh=new Audio('speech/laugh/'+ad.voice+'.opus');laugh.volume=Math.min(1,radio.volume()*0.85);laugh.play().catch(()=>{})},(dur(ad.lead)+dur(ad.cb.id))*1000+250))
  timers.push(setTimeout(()=>{stops.push(council.speakSequence(ad.voice,[ad.cmd],radio.volume))},(dur(ad.lead)+dur(ad.cb.id)+2.6)*1000+250))
  cleanupVoice=()=>{timers.forEach(clearTimeout);stops.forEach(f=>f?.());if(laugh){laugh.pause();laugh.src=''}}
}
function fortuneModal(e){
  const good=['trove','ocean','greenhouse','plenty','miracle','cure'].includes(e.id)
  return modal('Fortune • '+e.name,`<div class="fortune ${e.id==='miracle'?'miracle':''}"><div class="fortune-mark">${e.id==='miracle'?'✦':good?'❄':'✧'}</div><p>${e.line}</p></div><p class="tiny">Fortune comes more often to whoever is behind, and rarely saves a dying world. The rival can be lucky too.</p>${B('pick-0','Continue →','hot')}`,false)
}
function extinctionText(){
  const c=s.civs.find(x=>x.extinct);if(!c)return ''
  return `<b class="fire">Extinction.</b> ${c.name} ${c.extinct.kind==='split'?'was split in half':'died as the dinosaurs died'} by a ${cometKind(c.extinct.cls).name.toLowerCase()} that belonged to no one. ${c===s.civs[0]?'No one survived to answer.':'There is no one left to surrender.'}<br>`
}
function modal(title,content,close=true){
  return `<div class="mask"><div class="modal"><div class="spread row"><small>Cold Return &nbsp; / &nbsp; ${s.name} &nbsp; / &nbsp; Year ${s.t}</small>${close?B('close','Close ×'):''}</div><h2>${title}</h2>${content}</div></div>`
}
function overlay(a,b,intel){
  const e=s.event,band=g.serendipityBand(s.serendipity)
  if(tab==='d20'){
    const roll=d20.decomposeRoll(s.serendipity),st=d20.pickStyle(s.seed^0x4d20),st4=roll.d4Face?d20.pickStyle(s.seed^0x4d20^0x77d4):null
    return modal('Technological Serendipity Roll • D20'+(roll.d4Face?' + D4':''),`<div class="row"><div id="d20box"></div><section><canvas id="serentype" width="560" height="86" style="display:block;width:100%;max-width:560px;height:86px;margin-bottom:6px;background:#061221;border:1px solid #264862;border-radius:5px"></canvas><small>D20: ${st.title}</small><div class="tiny">${st.subtitle} • Font: ${st.font.name}</div>${st4?`<small class="fire">D4: ${st4.title}</small><div class="tiny">${st4.subtitle} • Font: ${st4.font.name}</div>`:''}<p><b class="ice">${band.label}</b> • ${band.desc}</p><p class="tiny">Starting population & hull: <b>${a.max} HP (${a.popB}B)</b> • Drive ceiling: <b>${band.drive}</b> • Max tech: <b>${s.maxTech}</b><br>${s.serendipity<.04?'Pure snowball war: neither side bothers with missiles or starships.':s.serendipity<.25?'Near-low continuum: ~5% non-comet strikes & slow off-world colonies; ~95% planetary comets.':'Full continuum: nuclear missiles, comet deflectors, close-orbit PD, colonies & modular 3D armadas.'}</p><div class="row cta">${B('reroll','🎲 Roll New Dice')}${B('acceptd20','Enter System →','hot')}</div></section></div>`,false)
  }
  if(tab==='battlerecap'&&s.lastBattleReport){
    const r=s.lastBattleReport,ctx=lastBattleCtx||{},vLabel=ctx.venue==='starbase'?'STARBASE SIEGE CUTSCENE':ctx.venue==='deep_space'?(ctx.ftlSystem?'FTL INTERSTELLAR CLASH • '+ctx.ftlSystem.name.toUpperCase():'DEEP SPACE INTERCEPT CUTSCENE'):'LOW ORBIT BATTLE CUTSCENE'
    const winName=r.winner===0?a.name:r.winner===1?b.name:'Stalemate'
    const vo=composeBattleVoiceover(s.seed,s.turn*37+1,ctx.venue,r.winner===0?'victory':'defiant')
    const hl=(r.highlights&&r.highlights.length)?r.highlights.slice(0,3):(r.rounds||[]).slice(0,3).map(rd=>`Round ${rd.round}: ${rd.alive[0]} vs ${rd.alive[1]} vessels standing`)
    return `<div class="battle"><div id="battle3d"></div><div class="battle-hud"><small>${vLabel} • YEAR ${s.t} • ${(r.rounds||[]).length} ROUNDS</small><h2>${r.winner===0?'FLEET VICTORY':r.winner===1?'FLEET DEFEAT':'MUTUAL ATTRITION'} • ${winName}</h2><div class="battle-quote">${vo.map(q=>`<small>${q.role} • ${winName.toUpperCase()}</small><p>“${q.text}”</p><em>${q.cite}</em>`).join('<div style="height:4px"></div>')}</div>${r.outcome&&r.outcome.id!=='decisive'?`<div class="battle-outcome"><b>${r.outcome.name}</b> • ${r.outcome.text}${r.outcome.escaped?.some(Boolean)?' • '+Math.max(...r.outcome.escaped)+' '+(r.outcome.escaped[0]?a.name:b.name)+(Math.max(...r.outcome.escaped)===1?' ship escaped and will regroup':' ships escaped and will regroup')+(r.outcome.refuge?' at '+r.outcome.refuge:''):''}</div>`:''}<div class="row spread fleet-rosters"><div class="roster ice"><b>${a.name} Survivors: ${r.survivors[0]}</b> • ${ctx.homeForm||'Lance'}<br>${hl.map(line=>`• ${line}`).join('<br>')}</div><div class="roster fire"><b>${b.name} Survivors: ${r.survivors[1]}</b> • ${ctx.rivalForm||'Screen'}<br>Hull damage dealt: <b>${r.hullDamage||0}</b><br><span class="tiny">${r.summary}</span></div></div><div class="cards">${B('closebattle','<h3>Continue Campaign →</h3><span>Return to Orbital Command</span>','hot')}</div></div></div>`
  }
  if(tab==='reset')return modal('Leave this system?',`<p>A new campaign replaces your saved orbit and rolls a fresh D20 Serendipity die.</p>${B('confirm','New system & D20 roll','hot')}`)
  if(e?.kind==='stray')return strayModal(e)
  if(e?.kind==='graze')return grazeModal(e)
  if(e?.kind==='fortune')return fortuneModal(e)
  if(s.result)return modal(s.result,`<p>${s.result==='Victory'&&a.hp>0&&a.hp<=a.max*.05?'<b class="ice">By a thread.</b> Victory with almost nothing left. The historians will call it inevitable.<br>':''}${s.ending==='extinction'?extinctionText():''}${s.result==='Victory'?'The inner fleet has signaled surrender. Snowfall is once again a weather report.':'The last dispatch has crossed the dark.'}</p><h3>${a.hp} : ${b.hp} hull &nbsp; / &nbsp; ${s.hits} impacts &nbsp; / &nbsp; ${s.t} years</h3><p>Serendipity ${Math.round(s.serendipity*100)}% (${band.label}) • ${s.deflections||0} comets deflected • ${s.missiles||0} nuclear salvos</p><p>${a.deck.map(i=>g.cards[i][0]).join(' • ')}</p>${B('confirm','Another system →','hot')} ${B('home','Title')}`,false)
  if(e?.kind==='near'){
    const r=comet.distanceAt(s.inner,s.outer,0,(s.t-e.f.start)/(e.f.end-e.f.start))
    const ck=cometKind(e.f.cls)
    return modal('Final approach • '+g.payloads[e.f.type][0]+' • '+ck.name,`<div id="forecast"></div><p>${e.inert?'One year from '+e.target+'. Like '+ck.exemplar+', it barely outgasses at all: '+ck.fact:e.awake?'One year from '+e.target+'. Sunlit ice is sublimating: gas lifts dust from active patches into a coma, a curved dust tail and a straight ion tail.':e.stir?'One year from '+e.target+' and stirring. At '+r.toFixed(1)+' AU water stays frozen, but carbon monoxide and other volatile ices vent faint tails.':'One year from '+e.target+' and still a quiet nucleus. At '+r.toFixed(1)+' AU this starlight is too faint for water ice to sublimate.'}</p><div class="row">${B('pick-0','Continue →','hot')}&nbsp;${B('pick-1','Continue • skip future approaches')}</div>`,false)
  }
  if(e?.kind==='impact'){
    const struckSide=1-e.f.side,struck=s.civs[struckSide]
    const loc=impact3d.computeImpactLocale(s,e.f,struckSide)
    return modal(e.target+' took '+e.hit+' damage • '+loc.locale,`<div id="impact3d"></div>${e.phageMutated?`<div class="phage-alert">🧬 BIO-PHAGE MUTATION ×${e.phageMutated.count} INFLICTED ON ${struck.name.toUpperCase()} LIFE FORMS → <b>${e.phageMutated.name}</b> (${e.phageMutated.desc})</div>`:''}<p class="tiny">${impact3d.aftermathText(e.f.type,struck.kind,!!struck.machine,loc,e.phageMutated)}<br>${g.payloads[e.f.type][0]} impact • ${e.block} shields spent${e.pdChip?' • −'+e.pdChip+' PD':''} • affinity ${e.bonus>0?'+':''}${e.bonus}. Both species adapt.</p><h3>Choose your next trait</h3><div class="cards">${e.draw.map((id,i)=>{
      const [n,plus,minus]=g.cards[id]
      return B('pick-'+i,`<small>Mutation / 0${i+1}</small><h3>${n}</h3><span class="ice">${plus}</span><span class="fire">${minus}</span>`)
    }).join('')}</div>`,false)
  }
  if(e){
    const fl=e.fleets||[ships.designFleet(s,0),ships.designFleet(s,1)]
    const shipList=f=>f.classes.map(c=>`<b>${c.name}</b> <small>${c.roleLabel}</small> • ${c.weapon} / ${c.ability.name}`).join('<br>')
    const vTitle=e.venue==='starbase'?'Starbase Siege':e.venue==='deep_space'?(e.ftlSystem?'FTL Sector: '+e.ftlSystem.name:'Deep Space Intercept'):'Low Orbit Over '+(e.arenaPlanet?.name||s.planets[2].name)
    const vo=composeBattleVoiceover(s.seed,s.turn*19+5,e.venue)
    return `<div class="battle"><div id="battle3d"></div><div class="battle-hud"><small>Auto-fought 3D fleet engagement • year ${s.t} • ${fl[0].driveEra} • ${vTitle.toUpperCase()}</small><h2>Battle of ${e.ftlSystem?e.ftlSystem.name:(e.arenaPlanet?.name||s.planets[2].name)}</h2><div class="battle-quote">${vo.map((q,idx)=>`<small>${q.role}${idx===0?(e.seen>=0?' • INTERCEPTED '+g.formations[e.seen].toUpperCase()+' ('+Math.round(e.trust*100)+'%)':' • ENEMY FORMATION UNKNOWN'):''}</small><p>“${q.text}”</p><em>${q.cite}</em>`).join('<div style="height:4px"></div>')}</div><div class="row spread fleet-rosters"><div class="roster ice"><b>${a.name} (${e.garrison?e.garrison[0]+' ships in '+e.ftlSystem.name:a.ships+' ships'}${a.pd&&!e.garrison?' + '+a.pd+' PD Starbase':''})</b><br>${shipList(fl[0])}</div><div class="roster fire"><b>${b.name} (${e.garrison?(intel?e.garrison[1]:'?')+' ships in '+e.ftlSystem.name:(intel?b.ships:'?')+' ships'}${b.pd&&!e.garrison?' + '+b.pd+' PD Starbase':''})</b><br>${shipList(fl[1])}</div></div><div class="cards">${g.formations.map((n,i)=>B('pick-'+i,`<h3>${n}</h3><span class="ice">Beats ${g.formations[(i+2)%3]} • Play 3D Battle Cutscene</span>`)).join('')}</div></div></div>`
  }
  if(tab==='watch')return watch.panel(s,g.math)
  if(tab==='system'){
    const v=g.math.cr_speed(s.inner,(s.inner+s.outer)/2,s.mass)
    const ftlHtml=s.ftlUnlocked&&s.neighbors?.length?`<h3 style="margin-top:14px">FTL Linked Star Systems</h3><table><tr><th>Star System</th><th>Star</th><th>Dist</th><th>Worlds &amp; Control</th></tr>${s.neighbors.map(nb=>`<tr><td class="ice">${nb.name}</td><td>${nb.starType}</td><td>${nb.ly} ly</td><td>${nb.planets.map(pl=>`${pl.name} (${pl.kind})${pl.colony===0?' <b class="ice">[HOME]</b>':pl.colony===1?' <b class="fire">[RIVAL]</b>':''}`).join(' · ')}</td></tr>`).join('')}</table><p class="tiny">Open <b>Sectors</b> to send fleets between stars.</p>`:''
    return modal('Transfer solution & Serendipity',`<p>${s.stars.map(x=>x.type).join(' + ')} • ${s.mass.toFixed(2)} solar masses • Earth flux near ${s.hz.toFixed(2)} AU • Serendipity <b class="ice">${Math.round(s.serendipity*100)}% (${band.label})</b><br>Half ellipse ${s.coast.toFixed(2)} y (current transit ${g.transitYears(s,0)} y) • inner crossing ${v.toFixed(2)} km/s • light time ${g.math.delay(s.outer-s.inner).toFixed(2)} h</p><table><tr><th>Body</th><th>Class</th><th>AU</th><th>Period / y</th><th>Tilt</th><th>Moons</th></tr>${s.planets.map(p=>{const mt=(p.moonTypes||[]).map(moonById).filter(Boolean),v=siteValue(p);return `<tr class="${p.side===0?'ice':p.side===1?'fire':p.colony===0||p.outpost===0?'ice':p.colony===1||p.outpost===1?'fire':''}"><td>${p.name}${p.colony===0?' [HOME COL]':p.colony===1?' [RIVAL COL]':p.outpost===0?' [HOME OUTPOST]':p.outpost===1?' [RIVAL OUTPOST]':''}</td><td>${p.kind}</td><td>${p.a.toFixed(2)}</td><td>${p.period.toFixed(2)}</td><td>${p.tilt.toFixed(1)}°</td><td title="${mt.map(m=>m.name+': '+m.note).join('\n')}">${p.moons}${mt.length?' <span class="tiny">'+[...new Set(mt.map(m=>m.name.split(' ')[0]))].slice(0,3).join(', ')+(v.ore||v.hull?' (+'+v.ore+' ore'+(v.hull?', +'+v.hull+' hull':'')+')':'')+'</span>':''}</td></tr>`}).join('')}</table><p class="tiny">${s.planets.filter(p=>PLANET_NOTES[p.kind]).map(p=>'<b>'+p.kind+'</b> '+PLANET_NOTES[p.kind]).join(' • ')}</p>${ftlHtml}${s.polar?'<p class="fire">Polar geometry • our orbit stands '+s.polar+'° to theirs. Our snowballs fall from far above their sky.</p>':''}<p class="tiny">${g.fluxText(s)}${(s.strayLog||[]).length?' • '+s.strayLog.length+' stray strike'+(s.strayLog.length>1?'s':'')+' so far':''}</p><p class="tiny">Seed ${s.seed} • ${s.intercepts||0} tug-intercepted comets • ${s.deflections||0} comets deflected • ${s.missiles||0} nuclear salvos</p>`)
  }
  if(tab==='sectors'&&s.neighbors?.length){
    const nb=s.neighbors[sectorIdx%s.neighbors.length],own=k=>k===0?'<b class="ice">ours</b>':k===1?'<b class="fire">theirs</b>':'unclaimed'
    const canWarp=a.ftl&&a.ships>=2&&a.ore>=14
    return modal('Sectors • the war between stars',`<div class="row"><canvas id="cluster" width="420" height="250" style="width:420px;height:250px;background:#040b16;border:1px solid #23415a;border-radius:5px"></canvas><div id="sector3d" style="width:520px;height:250px"></div></div>
     <p class="tiny">${s.ftlWar?'<b class="fire">Both worlds hold FTL.</b> Garrisons claim suns; where both garrison a sun it is fought over each cycle, and the largest clash is yours to command.':a.ftl?'We can cross between stars; the rival cannot yet. Claim what you can.':'The lanes are open, but our drives cannot yet cross them (FTL needs tech 6).'} Home fleet ${a.ships} ships • rival ${intel?b.ships:'?'} • systems held ${a.systems||0} : ${b.systems||0}</p>
     <table><tr><th></th><th>System</th><th>Star</th><th>Dist</th><th>Feature</th><th>Held</th><th>Garrison</th><th></th></tr>${s.neighbors.map((x,k)=>`<tr class="${k===sectorIdx?'active':''}"><td>${B('sector-'+k,k===sectorIdx?'◉':'○')}</td><td class="ice">${x.name}</td><td>${x.starType}</td><td>${x.ly} ly</td><td title="${g.FEATURES[x.feature][1]}">${g.FEATURES[x.feature][0]}</td><td>${own(x.control)}</td><td>${x.garrison[0]} : ${intel||x.control===0?x.garrison[1]:'?'}${x.arrive[0].length?' <small>(+'+x.arrive[0].reduce((q,y)=>q+y.n,0)+' en route)</small>':''}${x.garrison[0]&&x.garrison[1]?' <b class="fire">contested</b>':''}</td><td>${B('warp-'+k,'Warp fleet · 14',canWarp?'hot':'',!canWarp)}</td></tr>`).join('')}</table>
     <p class="tiny">${nb.name}: ${nb.planets.map(p=>p.name+' ('+p.kind+(p.moons?', '+p.moons+' moons':'')+')').join(' · ')} • yields ${nb.yield} ore a cycle • ${g.FEATURES[nb.feature][1]}</p>`)
  }
  if(tab==='life'){
    const c=s.civs[enemy],fl=ships.designFleet(s,enemy)
    const arch=buildCreatureMesh(specFor(s,enemy)).archetypeName,bd=bodyOf(c),seenMind=!enemy||intel
    const bio=fauna.lore(c.kind,{machine:!!c.machine,cyborg:!!c.cyborg,phage:phageView?c.phage||0:0,phageTraits:c.phageTraits||[],clade:c.machine?null:c.clade,archetype:arch})
    const curShip=fl.classes[shipIdx%fl.classes.length]
    return modal('Field specimens & 3D Modular Shipyard',`<div class="row"><div id="fauna"></div><section><div class="row">${choose('side',['Home','Rival'],enemy)}</div><br><h3>${bio.name}</h3><small>${arch} • ${c.machine?'Machine':bd.clade} • ${BIOMES[c.kind]?.label||c.kind}</small><p>${bio.description}</p><p class="tiny"><b>Body plan</b> ${c.machine?'articulated machine chassis':bd.plan}. <b>Ships</b> ${c.machine?'plated lattice hulls':bd.ship}. <b>Starbases</b> ${c.machine?'cubic relay grids':bd.base}.<br><b>Doctrine</b> ${seenMind?`<span class="ice">${bd.doctrine}</span>: ${bd.mind}`:'unknown until scanned'}</p>${(c.phage||0)>0?`<div class="phage-alert">🧬 Bio-Phage Strains (×${c.phage}): ${(c.phageTraits||[]).join(' · ')} &nbsp;${B('phage',phageView?'Show before phage':'Show after phage')}</div>`:''}${c.machine?'<p class="fire">Machine civilization • articulated plating, pure carrier speech.</p>':c.cyborg?'<p class="ice">Part-machine cyborg • grafted conduits & hybrid voice.</p>':''}<p class="tiny">${enemy&&!intel?'Scan to reveal affinities.':'Weak to '+g.payloads[c.weak][0]+' • resists '+g.payloads[c.resist][0]} • ${c.deck.length} adaptations</p><div class="shipyard-row"><div id="ship3d"></div><div><small>${fl.driveEra}</small><br><b>${curShip.name}</b> <span class="tiny">(${curShip.roleLabel})</span><div class="tiny">${curShip.hull} · ${curShip.weapon}<br>Ability: ${curShip.ability.name}</div><div class="row" style="margin-top:6px">${B('nextship','Next Ship Class ↻')}</div></div></div></section></div>`)
  }
  if(tab==='comet'){
    const f=flight()
    if(!f||f.kind==='missile')return modal('Comet activity','<p>No comet is in flight. Launch a snowball to follow it starward.</p>'+B('atlas','Comet field guide • '+sighted.size+' / '+cometKinds.length))
    const k=cometKind(f.cls),hidden=f.side&&!intel
    return modal('Comet activity',`<div id="forecast"></div><p class="tiny">${hidden?'Rival unidentified comet':(f.side?'Rival ':'Our ')+g.payloads[f.type][0]+' aboard '+k.name+(f.intercept?' (tug-intercepted wanderer)':'')+' • like '+k.exemplar+' • '+k.fact} • arrives year ${f.end} &nbsp;${B('atlas','Field guide • '+sighted.size+' / '+cometKinds.length)}</p>`)
  }
  if(tab==='atlas')return modal('Comet field guide • '+sighted.size+' / '+cometKinds.length+' sighted',`<p>Every known class of comet and comet-like body. Sightings carry over between campaigns.</p><div class="scroll">${cometKinds.map(k=>sighted.has(k.id)?`<div><b class="ice">${k.name}</b> &nbsp;<small>${k.exemplar}</small><br>${k.fact}</div>`:`<div class="dimrow"><b>Unsighted</b> &nbsp;<small>${'•'.repeat(Math.max(1,Math.round(6-k.weight/3)))} rarity</small></div>`).join('')}</div>`)
  if(tab==='archive'){
    const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;')
    const entries=library.filter(q=>q.a===authors[reader])
    return modal('Command archive',`<div class="row">${B('reader-'+((reader+authors.length-1)%authors.length),'‹')}<b>${authors[reader]}</b>${B('reader-'+((reader+1)%authors.length),'›')}<div class="space"></div>${B('readall',reader?'Read selection':'Read To Lucasta','hot')}${B('silence','Stop')}</div><div class="scroll">${entries.map(q=>'<div class="reading">'+B('read-'+library.indexOf(q),'▶')+' &nbsp; '+esc(q.w)+'<p>'+esc(q.t).replaceAll(' / ','<br>')+'</p></div>').join('')}</div>`)
  }
  if(tab==='log')return modal('Dispatches',`${B('archive','Command archive · '+library.length+' readings','hot')}<p>${s.flight.length} in flight • ${a.deck.length} traits • Serendipity ${Math.round(s.serendipity*100)}% • ${s.turn} / 38 cycles</p><div class="scroll">${s.log.map(([t,m])=>`<div><small>Y ${t}</small> &nbsp; ${m}</div>`).join('')}</div>`)
  if(tab==='settings'){
    const on=k=>settings.get(k)?'On':'Off'
    const fam=(k,list)=>{const v=settings.get(k)||'mixed';return v==='mixed'?'Mixed ('+list.length+')':(list.find(x=>x.id===v)?.name||v)}
    const row=(k,label,desc,val)=>`<tr><td><b>${label}</b><br><span class="tiny">${desc}</span></td><td style="text-align:right">${B('set-'+k,val,val==='Off'?'':'active')}</td></tr>`
    const odd=eggs.summary()
    return modal('⚙ Settings',`<p class="tiny">Anything you switch off can be switched back on here. Choices stay with this browser or desktop profile. <b class="ice">Oddities found: ${odd.n}/${odd.total}</b>${odd.n?' • '+odd.names.join(' • '):' • some are hidden in the campaign, some in your hands'}</p><table>
      ${settings.ROWS.map(([k,l,d])=>row(k,l,d,k==='countdown'?settings.COUNTDOWN_LABEL[settings.get(k)]:on(k))).join('')}
      ${row('speechStyle','War Council style','16 stagings, each composing the address its own way: May Day review, signal fan, torchlight, newsreel, radio, posters, throne, bridge, hologram, elders, sermon, ultimatum, laconic decree, funeral, mass games, storm',fam('speechStyle',looks.SPEECH_STYLES))}
      ${row('arrivalStyle','Flag officer arrival','Choose the flight deck opening before the bridge relay',fam('arrivalStyle',address.styles))}
      ${row('battleStyle','Battle cutscene style','Cinematic orbit, tactical plot, chase, gun camera, thermal, newsreel, slow motion, wireframe',fam('battleStyle',looks.BATTLE_STYLES))}
      ${row('impactStyle','Impact framing','Ground level, aerial, among the crowd, dusk, night, storm, telephoto, observatory',fam('impactStyle',looks.IMPACT_STYLES))}
      ${row('shockStyle','Shockwave style','Mixed follows the payload: dust wall, condensation ring, pyroclastic surge, ring of fire, water wall, plasma ring, spore bloom, glass shatter',fam('shockStyle',looks.SHOCK_STYLES))}
    </table>`)
  }
  if(tab==='help')return modal('Command guide',`<p>${pages[2][1]}</p><p>${pages[2][2]}</p><p><b>v0.59 • Reversals of fortune.</b> A comet that barely misses our world (theirs, one we knocked aside, a stray, or one nobody saw coming) can be seized and thrown back at them: free when the miss was a whisker, otherwise a few ore. It keeps its payload, hits harder and arrives sooner, and they may seize it back. The leader mocks the miss with a real comeback from history while the crowd laughs. Sixteen fortunes come more often to whoever is behind: ice troves, hidden oceans, refugee fleets, solar storms, defectors, and once, for a dying world, the ice that holds. Sixteen oddities are hidden; ⚙ Settings counts the ones you have found.</p><p><b>v0.58 • Stray comets.</b> The white wanderers on the chart belong to no one. About once in a hundred cycles one of them turns inward and strikes: a moon, a world, either homeworld, a colony, a starbase, the mines, a fleet, or a garrison under another sun. Some systems are far busier: a young system still in its heavy bombardment, a comet shower, a migrating giant. The Transfer table and Farwatch show this system's infall. Tugs, PD and the mirror array can nudge a stray off your assets. Very rarely a stray is extinction-level: it splits a world in half, or ends it as the dinosaurs ended, and that side's war is over. ⚙ Settings turns the cutscenes off (the strikes still happen).</p><p><b>v0.57.</b> The flight deck receives the flag officer before battle. To stations skips to formations. Find poetry and letters under Dispatches → Command archive.</p><p><b>v0.56.</b> ⚙ Settings switches back on anything you switched off (War Councils, broadcasts, final approaches, the recharge pause, battle voices) and picks styles: 16 War Council stagings, 3 countdowns, 8 battle cutscene styles, 8 impact framings and 8 shockwaves, each Mixed by default. Colonies grow, sometimes in booms; a homeworld that falls can fight on from its colonies and retake itself; beaten fleets may scatter and regroup.</p><p><b>v0.55.</b> 🏗 cycles seven starbase types (Raise builds one of each); ♟ cycles nine stratagems (Arm rides your next comet, Use acts at once). Each species has a body plan and a doctrine: insects swarm, packs hunt the weak, herds close ranks, raptors raid, tides stack their strikes, drifts spread, stone endures, machines counter your last formation. Repeat a formation and the rival will read it. Once both worlds hold FTL, Sectors sends fleets to claim and defend other suns.</p><p>Serendipity (${Math.round(s.serendipity*100)}% • ${band.label}) governs planetary population (200–340 HP), tech rate, travel compression, nuclear missiles, comet deflection, close-orbit PD, colonies, and late-game starfleets. Space pauses • 1–4 set pace • Esc closes a view.</p>`)
  return ''
}
const flight=()=>s.flight.find(f=>!f.side&&f.kind!=='missile')||s.flight.find(f=>f.kind!=='missile')
const hasB=(c,id)=>(c.bases||[]).includes(id)
// v0.59: oddities (live/src/eggs.js). The campaign's are hashed in the sim; these answer the player.
function foundEgg(id){
  const fresh=eggs.mark(id),e=eggs.info(id)
  if(id==='konami')eggs.snow($('#game'))
  if(s&&mode!=='title'&&['konami','snowball','sun','midnight'].includes(id))s.log.unshift([s.t,'Oddity • '+e.name+'. '+e.line])
  if(fresh){notice='Oddity found ('+eggs.summary().n+'/'+eggs.EGGS.length+') • '+e.name+' • '+e.line;if(mode==='play'&&!s?.event&&!tab)render()}
}
function render(){
  clearActive();cprStop?.();cprStop=null;lastView='play'
  for(const id of s?.eggs||[])if(eggs.mark(id))notice='Oddity found ('+eggs.summary().n+'/'+eggs.EGGS.length+') • '+eggs.info(id).name+' • '+eggs.info(id).line
  if(s?.result==='Victory'&&s.civs[0].hp>0&&s.civs[0].hp<=s.civs[0].max*.05)eggs.mark('thread')
  if(tab==='d20'&&s?.serendipity===1)eggs.mark('twenty')
  if(s?.event?.kind==='fortune'&&!settings.get('fortunes')){notice='Fortune • '+s.event.name+' • '+s.event.line;g.decide(s,0);save()}
  if(s?.event?.kind==='stray'&&!settings.get('strays')){const r=s.event.res;g.decide(s,0);notice='Stray comet • '+r.lines[0]+' (⚙ Settings shows these cutscenes)';save()}
  if(pendingNotice&&s&&!tab){notice=pendingNotice;pendingNotice=''}
  const [a,b]=s.civs,intel=g.surveyed(s),e=s.event,band=g.serendipityBand(s.serendipity)
  for(const f of s.flight)if(f.kind!=='missile'&&(!f.side||intel))sight(f.cls)
  $('#game').style.backgroundImage='radial-gradient(ellipse at 37% 50%,#122b43,#030b16 68%)'
  mode=(e?.kind==='battle'||tab==='battlerecap')?'battle':'play'
  if(e||s.result||tab)speed=0
  const hull=(c,i)=>`<div class="${i?'fire':'ice'}"><b>${i?'RIVAL':'HOME'} &nbsp; ${c.hp}/${c.max} <small>${c.popB}B</small></b><div class="bar"><i style="width:${c.hp/c.max*100}%"></i></div></div>`
  const buy=(id,label,cost,off=false)=>B(id,label+' · '+cost,'',off||a.ore<cost)
  const inboundComet=s.flight.some(f=>f.side===1&&f.kind!=='missile'&&!f.fractured&&g.visible(s,f,0))
  const sb=STARBASES[bSel%STARBASES.length],sg=STRATAGEMS[gSel%STRATAGEMS.length]
  const sbOk=g.baseOk(s,a,sb)&&a.ore>=sb.cost,sgOk=g.stratOk(s,a,sg,0)
  const truce=s.truceUntil>s.t
  const canNuke=s.serendipity>=.04&&a.tech>=2&&s.t>=(a.mReady||0)
  const canDeflect=s.serendipity>=.04&&a.tech>=1&&inboundComet
  const canPd=s.serendipity>=.04&&a.tech>=1&&(a.pd||0)<6
  const canCol=s.serendipity>=.04&&a.tech>=2&&(a.colonies||0)<5&&(s.planets.some(p=>p.side===-1&&p.colony===undefined)||(s.ftlUnlocked&&s.neighbors?.some(nb=>nb.planets.some(p=>p.colony===undefined))))
  ui.innerHTML=mode==='battle'?overlay(a,b,intel):`<div class="top row">${B('home','◀ Title')}<strong>COLD RETURN</strong>${hull(a,0)}${hull(b,1)}<div class="space"></div>${B('system','Orbits')}${B('life','Species')}${B('comet','Comet',flight()?'':'dim')}${s.ftlUnlocked?B('sectors','Sectors',s.ftlWar?'hot':''):''}${B('log','Log')}${B('help','Guide')}${B('settings','⚙','',false)}${B('tilt','Tilt ↕')}</div>
  <div class="caption"><h3>${s.name}</h3><small>${s.stars.length} star${s.stars.length===1?'':'s'} / Serendipity ${Math.round(s.serendipity*100)}% · ${band.label}</small><br><span class="sub">${intel?'Weak to '+g.payloads[b.weak][0]+' • '+b.ships+' rival ships • '+(b.pd||0)+' PD':'Scan for rival weaknesses'}</span><br>${B('watch',s.watch?.epoch===watchEpoch(s)?(a.watchTug?'Farwatch / tug ready':'Farwatch / archived'):'Farwatch / Oort survey')}</div>
  <div class="panel"><div class="row spread"><small>${a.name} command</small><b class="fire">${a.ore} ore</b></div>
  <h3>Snowball array</h3><div class="grid core-row">${choose('core',g.payloads.slice(0,4).map(x=>x[0]),type)}</div><p>${g.payloads[type][2]}</p>
  ${B('launch',truce?'Truce until year '+s.truceUntil:s.t<a.ready?'Recharging • '+(a.ready-s.t)+' y':'Launch · 20 ore  /  '+g.transitYears(s,0)+' y'+(a.armed?' • '+g.STRATAGEMS.find(x=>x.id===a.armed).name:'')+' →','hot full',truce||s.t<a.ready||a.ore<20)}
  <small class="statline">${a.mines} mines · ${a.shield} shld · ${a.pd||0} PD · ${a.colonies||0} col · ${a.ships} ships</small>
  <div class="grid">${buy('mine','Outpost',28,a.mines>=6)}${buy('shield','Shield',18,a.shield>=5)}${buy('scan','Scan',12)}${buy('fleet',s.serendipity<.15?'Comet Era':a.tech<3?'Tech 3':'Fleet',24,s.serendipity<.15||a.tech<3)}${buy('repair','Repair',24,a.hp>=a.max)}${B('focus','↻ '+g.focus[a.focus],'active')}</div>
  ${s.serendipity>=.04?`<div class="grid ser-row">${buy('missile','Missile',22,!canNuke)}${B('mtgt','🎯 '+g.missileTargets[mTarget],'')}${B('deflect','Deflect · 16',canDeflect&&a.ore>=16?'hot':'',!canDeflect||a.ore<16)}${buy('pd','PD Ring',22,!canPd)}${buy('colony','Colony',30,!canCol)}${B('d20show','🎲 D20','')}</div>`:`<div class="tiny">Zero Serendipity (0%) • pure snowball war</div>`}
  <div class="grid strat-row">${B('bsel','🏗 '+sb.name,'',false)}${B('base',hasB(a,sb.id)?'Built':'Raise · '+sb.cost,sbOk?'hot':'',!sbOk)}${B('gsel','♟ '+sg.name,'',false)}${B('strat',a.armed===sg.id?'Armed':(sg.kind==='launch'?'Arm · ':'Use · ')+sg.cost,sgOk?'hot':'',!sgOk)}</div>
  <div class="tiny strat-note" title="${sb.name}: ${sb.effect}
${sg.name}: ${sg.effect}">${hasB(a,sb.id)?'✓ ':''}${sb.effect} • ${sg.effect}</div>
  <div class="tiny">Tech ${a.tech}/${s.maxTech} • ${g.advances[a.tech]} / +${11+a.mines*3+4*(a.colonies||0)+(a.focus===0?5:0)} ore/cy</div></div>
  <div class="log">${notice||s.log[0][1]}</div><canvas id="tac" width="472" height="312" aria-label="Tactical display"></canvas>
  <div class="time row"><h3>Year <span id="year">${s.t}</span></h3><small>Cycle ${s.turn}/38</small><div class="space"></div><span class="sub">${speed>=100?'Governor / 24 ore reserve':speed?'Manual orders':'Paused'}</span>
  ${[0,1,10,100,1000].map(n=>B('speed-'+n,n?n+'×':'Ⅱ',n===speed?'active':'')).join('')}${B('jump','Next contact  ⇥','hot')}</div>${overlay(a,b,intel)}`
  if(e&&e!==heard)radio.cue(e.kind==='impact'||e.kind==='stray'||e.kind==='graze'?'contact':e.kind==='near'||e.kind==='fortune'?'vent-open':'ion-lock')
  heard=e
  queueMicrotask(checkCouncil)
  if($('#watch'))cleanup=watch.mount($('#watch'),s,g.math,(k,reward)=>{
    if(lockWatch(s,g.math,k,reward)){radio.cue('survey');save();render()}
  })
  if($('#d20box')){
    const r=d20.decomposeRoll(s.serendipity),st=d20.pickStyle(s.seed^0x4d20)
    d20Inst=d20.mountD20($('#d20box'),{seed:s.seed^0x4d20,targetRoll:r.d20Face,d4Roll:r.d4Face})
    radio.diceRoll(st.metal,r.d4Face>0,r.d20Face)
    const tc=$('#serentype')
    if(tc){
      const ctx=tc.getContext('2d');ctx.clearRect(0,0,560,86)
      const label=r.d4Face?`${r.basePct}% + ${r.d4Face}% = ${r.pct}%`:`${r.pct}% SERENDIPITY`
      d20.drawCustomText(ctx,label,280,34,34,st.font,st.ink,'#061221')
      const f2=d20.pickCustomFont(s.seed^0x9931)
      d20.drawCustomText(ctx,g.serendipityBand(s.serendipity).label.slice(0,22),280,68,16,f2,'#8de9ee','#061221')
    }
  }
  if($('#battle3d')&&tab!=='battlerecap'&&e?.kind==='battle'&&settings.get('arrivals')&&!received.has(e)){
    received.add(e)
    const node=$('#battle3d').parentNode
    node.inert=true
    try{cleanup=address.mount(ui,s,e,()=>settings.get('battleVoice')?radio.volume():0,render,settings.get('arrivalStyle'));return}
    catch(err){$('#address')?.remove();node.inert=false;console.error(err);throw err}
  }
  if($('#battle3d')){
    const bstyle=looks.choose('battle',settings.get('battleStyle'),s.seed,(lastBattleCtx?.turn??s.turn)*13+7)
    const opts=tab==='battlerecap'?{...(lastBattleCtx||{}),report:s.lastBattleReport,replay:true,style:bstyle}:{venue:e?.venue,arenaPlanet:e?.arenaPlanet,ftlSystem:e?.ftlSystem,style:bstyle}
    cleanup=battle3d.mountBattle($('#battle3d'),s,opts)
    // Speak the Ship Captain / Starbase Commander / Literary battle quote(s) in the active species voice!
    const speakCiv=tab==='battlerecap'&&s.lastBattleReport?.winner===1?b:a
    const spVoice=voiceFor(speakCiv,speakCiv===a?0:1)   // v0.55: the body plan's throat (new worlds have no world voice of their own)
    const vo=tab==='battlerecap'
      ?composeBattleVoiceover(s.seed,s.turn*37+1,opts.venue,s.lastBattleReport?.winner===0?'victory':'defiant')
      :composeBattleVoiceover(s.seed,s.turn*19+5,opts.venue)
    if(settings.get('battleVoice'))cleanupVoice=council.speakSequence(spVoice,vo.map(q=>q.id),radio.volume)
  }
  if($('#impact3d')&&e?.kind==='impact'){const struckSide=1-e.f.side,struck=s.civs[struckSide],loc=impact3d.computeImpactLocale(s,e.f,struckSide);cleanup=impact3d.mountImpact($('#impact3d'),{seed:s.seed+s.hits,payloadType:e.f.type,targetKind:struck.kind,targetSide:struckSide,localeInfo:loc,hit:e.hit,clade:struck.machine?null:struck.clade,
    style:looks.choose('impact',settings.get('impactStyle'),s.seed,s.hits*7+3),shock:looks.choose('shock',settings.get('shockStyle'),s.seed,s.hits*11+5,{payload:e.f.type,sea:/Ocean|Archipelago|Coastal|Shelf/.test(loc.locale)||struck.kind==='ocean',kind:struck.kind})})}
  if($('#stray3d')&&e?.kind==='stray')mountStrayScene(e)
  if($('#stray3d')&&e?.kind==='graze')mountGrazeScene(e)
  if($('#forecast'))cleanup=comet.mountFlight($('#forecast'),s,e?.kind==='near'?e.f:flight(),'comet/assets/')
  if($('#fauna')){const c=s.civs[enemy];cleanup=fauna.mount($('#fauna'),specFor(s,enemy,(c.phage||0)>0&&!phageView?{phage:0}:{}))}
  if($('#sector3d')&&s.neighbors?.[sectorIdx]){cleanup=sector.mount($('#sector3d'),s,sectorIdx)}
  if($('#cluster'))sector.drawCluster($('#cluster'),s,sectorIdx)
  if($('#ship3d')){const fl=ships.designFleet(s,enemy);cleanupShip=battle3d.mountShipPreview($('#ship3d'),fl.classes[shipIdx%fl.classes.length])}
}
function checkCouncil(){
  if(!s||councilOn||mode==='title'||s.result||tab==='d20')return
  if(s.launches<seenLaunches)seenLaunches=0
  const fresh=s.launches-seenLaunches;seenLaunches=s.launches
  if(fresh<=0||!council.enabled())return
  const f=s.flight.slice(-fresh).find(x=>x.kind!=='missile'&&(!x.side||(g.surveyed(s)&&settings.get('rivalCouncils'))))
  if(!f)return
  councilOn=true;speed=0
  council.play($('#council'),s,f,{volume:radio.volume,intercepted:!!f.side,onNever:()=>{notice='War Councils are off • turn them back on in ⚙ Settings'},onDone:()=>{councilOn=false;render()}})
}
function act(cmd){
  const [id,arg]=cmd.split('-'),n=+arg
  notice=''
  if(['read','readall','silence'].includes(id)){
    cleanupVoice?.();const out=player(radio.volume);let stopped=false
    cleanupVoice=()=>{stopped=true;out.stop()}
    const list=id==='silence'?[]:id==='read'?[library[n]]:reader?library.filter(q=>q.a===authors[reader]):library.slice(0,3)
    ;(async()=>{for(const q of list){if(stopped)break;await out.play('archive',q.id).catch(()=>{})}})()
    return
  }
  if(id==='scan')radio.cue('survey')
  else if(id==='deflect')radio.cue('fracture')
  else if(id==='missile')radio.cue('grains')
  else if(id==='colony'||id==='pd')radio.cue('frost')
  else radio.blip(id==='launch'?172:490)
  if(id==='page'){page=n;title();return}
  if(id==='home'){save();page=0;title();return}
  if(id==='start'||id==='new'){
    radio.start()
    if(cache){s=JSON.parse(cache);seenLaunches=s.launches||0;tab=id==='new'?'reset':''}else newGame(true)
  }else if(id==='confirm')newGame(true)
  else if(id==='reroll'){newGame(true)}
  else if(id==='acceptd20'||id==='close'||id==='closebattle'){tab='';phageView=1}
  else if(id==='nextship')shipIdx++
  else if(id==='d20show')tab='d20'
  else if(id==='mtgt')mTarget=(mTarget+1)%g.missileTargets.length
  else if(id==='bsel')bSel=(bSel+1)%STARBASES.length
  else if(id==='gsel')gSel=(gSel+1)%STRATAGEMS.length
  else if(id==='base')g.order(s,'base',bSel)
  else if(id==='strat')g.order(s,'strat',gSel)
  else if(id==='sectors')tab='sectors'
  else if(id==='sector')sectorIdx=n
  else if(id==='warp'){sectorIdx=n;g.order(s,'warp',n)}
  else if(id==='phage')phageView=phageView?0:1
  else if(id==='reader'||id==='archive'){reader=n||0;tab='archive'}
  else if(id==='settings')tab='settings'
  else if(id==='set'){
    const k=arg,fams={arrivalStyle:address.styles,speechStyle:looks.SPEECH_STYLES,battleStyle:looks.BATTLE_STYLES,impactStyle:looks.IMPACT_STYLES,shockStyle:looks.SHOCK_STYLES}
    if(fams[k]){const ids=['mixed',...fams[k].map(x=>x.id)],cur=settings.get(k)||'mixed';settings.set(k,ids[(ids.indexOf(cur)+1)%ids.length])}
    else settings.toggle(k)
    if(k==='approaches'&&s)s.quiet=settings.get('approaches')?0:1
  }
  else if(['system','life','help','log','comet','atlas','watch'].includes(id))tab=id
  else if(id==='side')enemy=n
  else if(id==='core')type=n
  else if(id==='speed')speed=n
  else if(id==='tilt')tilt=tilt>.6?.24:tilt+.22
  else if(id==='jump'){g.advance(s,1e6,true);speed=0}
  else if(id==='pick'){
    const wasBattle=s.event?.kind==='battle'
    if(wasBattle)lastBattleCtx={turn:s.turn,venue:s.event.venue,arenaPlanet:s.event.arenaPlanet,ftlSystem:s.event.ftlSystem,homeForm:g.formations[n],rivalForm:g.formations[s.event.enemy]}
    if(s.event?.kind==='near'&&n===1)notice='Final approaches skipped for this campaign • ⚙ Settings turns them back on'
    g.decide(s,n);speed=0
    if(wasBattle&&!s.result&&s.lastBattleReport)tab='battlerecap'
  }
  else if(id==='focus')g.order(s,'focus',(s.civs[0].focus+1)%4)
  else if(id==='missile')g.order(s,'missile',mTarget)
  else if(g.order(s,id,type)&&id==='launch'){if(!speed)speed=Math.min(100,g.transitYears(s,0)<160?10:100);if(new Date().getHours()===0)foundEgg('midnight')}
  save();render()
}
ui.onclick=e=>{const b=e.target.closest('button[data-a]');if(b&&!b.disabled)act(b.dataset.a)}
window.onkeydown=e=>{
  if(e.repeat||e.target.tagName==='INPUT')return
  {const egg=eggs.key(e.key);if(egg)foundEgg(egg)}
  if($('#address')){if(e.key==='Escape')$('#address button').click();return}
  if(councilOn){if(e.key==='Escape')$('#council [data-c="skip"]')?.click();return}
  if(mode==='title'){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')act('page-'+((page+(e.key==='ArrowRight'?1:pages.length-1))%pages.length))
    if(e.key==='Enter'&&e.target.tagName!=='BUTTON')act('start')
  }else if(tab==='d20'&&e.key==='Enter')act('acceptd20')
  else if(tab&&e.key==='Escape')act('close')
  else if(!s.event&&!s.result&&!tab){
    if(e.code==='Space'){e.preventDefault();act('speed-'+(speed?0:100))}
    if('1234'.includes(e.key))act('speed-'+10**(+e.key-1))
  }
}
function frame(dt){
  if(speed&&mode==='play'&&!councilOn){
    carry+=dt*speed/1000
    const years=Math.floor(carry)
    if(years){
      carry-=years
      const turn=s.turn,ready=s.civs[0].ready,old=s.t
      g.advance(s,years,speed>=100)
      if(settings.get('rechargePause')&&speed<100&&old<ready&&ready<=s.t&&!s.event&&!s.result){speed=0;notice='Launcher recharged • paused: at 1× and 10× no governor launches for you'}
      if(s.event||s.result||turn!==s.turn||(old<ready&&ready<=s.t)){save();render()}
      else $('#year').textContent=s.t
    }
  }
  if(map){
    map.host.style.display=mode==='play'?'block':'none'
    if(mode==='play')map.renderer.render(s,performance.now(),tilt)
  }
  const tac=mode==='play'&&document.getElementById('tac')
  if(tac)tactical.draw(tac,s,performance.now())
  return {s,tilt,mode:map&&mode==='play'?'map':mode}
}
async function cometCheck(){
  try{const v=window.CometView(document.createElement('canvas'),'comet/assets/');await v.ready;return comet.selfCheck()&&v.selfCheck()}catch{return false}
}
async function init(){
  pendingNotice=settings.takeNotice()   // v0.56: tell the player, once in play, that their old "Skip future councils" was reset
  await watch.ready()
  title()
  const wasm=await import('../polyitch/polyitch_glue.js')
  try{
    const {modules:m}=window.polyitch||await wasm.initPolyitch()
    loaded=g.adopt(m.orbit_kernel,m.signal,m.serendipity_kernel)
  }catch{}
  view.boot('stage',frame)
  await council.boot()
  {const c=document.createElement('div');c.id='council';$('#game').append(c)}
  try{
    const space=await import('../space/view.js')
    const host=document.createElement('div')
    host.id='space';host.style.cssText='position:absolute;left:0;top:72px;width:900px;height:500px;display:none'
    $('#ui').before(host)
    const renderer=space.mount(host);if(renderer.selfCheck())map={host,renderer};else renderer.dispose()
    host.addEventListener('click',ev=>{const r=host.getBoundingClientRect(),dx=ev.clientX-r.left-r.width/2,dy=ev.clientY-r.top-r.height/2;if(Math.hypot(dx,dy)<70){const egg=eggs.starClick();if(egg)foundEgg(egg)}})   // v0.59: the star noticed
  }catch(err){console.warn('Chart view',err.message)}
  window.cold={get state(){return s},async selfCheck(){
    for(let i=0;i<60&&!view.selfCheck();i++)await new Promise(r=>setTimeout(r,50))
    return {copyright:copyrightCheck(),strays:g.straysCheck()&&stray3d.selfCheck(),fortune:g.fortuneCheck()&&COMEBACKS.length===50&&eggs.selfCheck(),archive:audioCheck(),shipboard:address.selfCheck(),farwatch:watch.selfCheck(g.create(174),g.math),kernel:loaded,simulation:g.selfCheck(),phaser:view.selfCheck(),fauna:!!(await fauna.selfCheck()),sound:await radio.selfCheck(),manifest:counts.JavaScript>0,comet:await cometCheck(),council:council.selfCheck(),chart:map?map.renderer.selfCheck():view.selfCheck(),fleet:ships.selfCheck()&&battle3d.selfCheck(),d20:d20.selfCheck(),impact:impact3d.selfCheck(),prosody:prosody.selfCheck(),looks:looks.selfCheck()&&settings.selfCheck(),strategy:strategyCheck()&&sector.selfCheck()}
  }}
}
init()
