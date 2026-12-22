// Cold Return • deterministic campaign. All distances AU and times Julian years.
// v0.53: Technological Serendipity continuum (0.0 pure-comet -> nuclear missiles/deflection -> 3000 AD ion -> Starfleet warp),
// comet intercept-and-vectoring trajectories, close-orbit PD defenses, and GalCiv 2/3-style modular auto-fought space battles.
// v0.55 (claude): body plans and doctrines (live/fauna/clades.js), seven worlds, 22 planet classes and 12 moon types,
// seven starbase types and nine stratagems (live/src/strategy.js), and the war between stars: each side earns FTL on its own,
// and once both hold it, garrisons warp between neighboring systems, claim and lose suns, and fight for contested ones.
export const HULL=200, B0=8, BK=3, TRUST=.75
import {distanceAt} from '../comet/flight.js'
import {classFor,byId,article} from '../comet/catalog.js'
import {designFleet,resolveAutoBattle} from '../fleet/ships.js'
import {pickCaptainQuote,pickStarbaseQuote} from '../fleet/quotes.js'
import {cladeFor,doctrineFor,DOCTRINES,CLADES,BIOMES} from '../fauna/clades.js'
import {STARBASES,baseById,STRATAGEMS,stratById,PLANET_CLASSES,GIANTS,moonTypesFor,siteValue} from './strategy.js'
import {initStrays,strayCycle,strayImpact,fluxText,divertedPhrase,selfCheck as straysCheck} from './strays.js'
export {fluxText,straysCheck,divertedPhrase}
import {missChance,makeGraze,resolveGraze,aiGraze,unannounced,fortuneCycle,FORTUNES,selfCheck as fortuneCheck} from './fortune.js'
export {FORTUNES,fortuneCheck}
import {eggCycle} from './eggs.js'
export {STARBASES,STRATAGEMS}

// Seed-derived choices that must not touch the campaign dice when hashing side properties.
const hash=(seed,salt)=>{let h=Math.imul((seed^salt)>>>0,0x9e3779b1)>>>0;h=Math.imul(h^h>>>15,0x85ebca6b)>>>0;return((h^h>>>13)>>>0)/4294967296}

export function wake(s,f){
  if(f.kind==='missile')return 0
  if(f.strat==='dive')return 1
  const au=distanceAt(s.inner,s.outer,f.side,Math.min(1,(s.t-f.start)/Math.max(1,f.end-f.start)))/s.hz
  return (.76/(1+(au/2.55)**5)+.24/(1+(au/6)**3))*byId(f.cls).look.gain
}

// Byte-exact JS twins for C (orbit_kernel.wasm), WAT (signal.wasm), and Zig (serendipity_kernel.wasm).
export const twin = {
  cr_year:(a,m)=>Math.sqrt(a*a*a/m),
  cr_coast:(a,b,m)=>Math.sqrt(((a+b)*.5)*((a+b)*.5)*((a+b)*.5)/m)*.5,
  cr_speed:(r,a,m)=>29.78469183*Math.sqrt(Math.max(0,m*(2/r-1/a))),
  parallax:d=>206264.80624709636/d,
  radial:(x,y,z,u,v,w)=>(x*u+y*v+z*w)/Math.sqrt(x*x+y*y+z*z),
  delay:d=>d*499.004783836/3600,
  cr_hull_cap:seren=>{const s=seren<0?0:seren>1?1:seren;return 200+Math.floor(s*140)},
  cr_max_tech:seren=>seren<.15?2:seren<.40?4:seren<.65?6:seren<.85?7:8,
  cr_tech_rate:(seren,focus)=>{const s=seren<0?0:seren>1?1:seren;const b=.55+s*1.15;return focus>.5?b*1.65:b},
  cr_transit_scale:(seren,tech)=>{const s=seren<0?0:seren>1?1:seren;const t=tech<0?0:tech>8?8:tech;const sc=1-s*(t/8)*.84;return sc<.14?.14:sc},
  cr_missile_years:(coast,seren,tech)=>{const c=coast<1?1:coast;const s=seren<0?0:seren>1?1:seren;const t=tech<0?0:tech>8?8:tech;const sc=1-s*(t/8)*.84;const f=Math.floor(c*(.42-s*.22)*(sc<.14?.14:sc));return f<6?6:f},
  cr_deflect_prob:(pd,tech,seren)=>{const p=.22+pd*.10+tech*.035+seren*.12;return p<.18?.18:p>.88?.88:p},
  cr_ship_rating:(atk,def,spd,tech,seren)=>atk*1.25+def*1.1+spd*.85+tech*1.5+seren*4.0
}
export let math=twin
export function adopt(a,b,c) {
  const graft={...a,...b,...c}
  const argsFor={
    cr_year:i=>[i/7,i/20+.2],
    cr_coast:i=>[i/7,i*2,i/20+.2],
    cr_speed:i=>[i/7,i*2,i/20+.2],
    parallax:i=>[i*57+2000],radial:i=>[i,-i*3,2*i,i/3,1/i,4],
    delay:i=>[i*3.5],
    cr_hull_cap:i=>[i/100],
    cr_max_tech:i=>[i/100],
    cr_tech_rate:i=>[i/100,i%2],
    cr_transit_scale:i=>[i/100,(i%9)],
    cr_missile_years:i=>[10+i*5,i/100,(i%9)],
    cr_deflect_prob:i=>[i%7,i%9,i/100],
    cr_ship_rating:i=>[i%15,i%12,i%10,i%9,i/100]
  }
  for(const k of Object.keys(twin)){
    if(typeof graft[k]!=='function') return false
    for(let i=1;i<100;i++){
      const args=argsFor[k](i)
      if(!Object.is(graft[k](...args),twin[k](...args))) return false
    }
  }
  math=graft
  return true
}

export function serendipityBand(v){
  if(v<.15)return {id:0,code:'stone',label:'Stone & Ice',drive:'Comet tugs only',desc:'Zero curiosity beyond lobbing snowballs until one world falls.'}
  if(v<.40)return {id:1,code:'atomic',label:'Atomic Vigil',drive:'Nuclear pulse & missiles',desc:'Nuclear missiles and comet-deflection interceptors enter the sky.'}
  if(v<.65)return {id:2,code:'ion',label:'Ion Frontier (3000 AD)',drive:'Ion-propelled ships',desc:'Realistic 3000 AD ion drives, railguns, and close-orbit point-defense rings.'}
  if(v<.85)return {id:3,code:'torch',label:'Fusion Torch Armada',drive:'Fusion torch drives',desc:'Dense planetary populations, starbases, and rapid multi-class fleets.'}
  return {id:4,code:'warp',label:'Warp Continuum',drive:'Late-game Warp Starfleet',desc:'Gradually climbs from snowballs to near-Star-Trek warp fleets in the late war.'}
}

export const phageMutations=[
  ['Spore-Crowned','Bioluminescent dream-spore antlers erupt from the dorsal crown'],
  ['Chitin-Spliced','Emerald-violet phage cysts fuse asymmetrically across outer plating'],
  ['Symbiont Tendrils','Writhing luminous phage filaments sprout along the lower limbs'],
  ['Mycelial Rift-Glow','Mutagenic emerald veins pulse directly through the core thorax'],
  ['Spore-Pod Bloom','Clustered emerald-magenta fruiting pods bloom across the shoulders'],
  ['Chimera Drift','Deep bio-phage rewriting alters body silhouette and cellular tissue']
]
export const payloads=[
  ['Rime','Ice mass','A dense nucleus. Steady damage, even through countermeasures.',22],
  ['Bloom','Dream spores','A fictional symbiont. Siphon 6 hull from the impact.',15],
  ['Ember','Basalt core','Molten cargo. Scorches one more mine on a direct hit.',18],
  ['Veil','Vapor shell','Ionized mist. Bypasses all shields and steals a scan.',16],
  ['Atom','Nuclear warhead','Fast direct missile strike. Interceptable by close-orbit PD.',18]
]
export const focus=['Industry','Research','Bulwark','Armada']
export const formations=['Lance','Screen','Flank']
export const missileTargets=['Homeworld','Ore Mines','Starbase PD','Colony']
export const advances=['Gravity tugs','Foundries','Nuclear silos','Ion drives','Deep fleets','Mirror sails','Ice citadels','Fusion torches','Warp nacelles']
export const cards=[
 ['Mirror scales','+7 maximum hull, +12 repair','−2 attack',c=>{c.max+=7;c.hp=Math.min(c.max,c.hp+12);c.power-=2}],
 ['Glass marrow','+6 attack','−6 maximum hull',c=>{c.power+=6;c.max-=6;c.hp=Math.min(c.max,c.hp)}],
 ['Tidal ears','+1 scan, +2 ships','−8 ore',c=>{c.scans++;c.ships+=2;c.ore=Math.max(0,c.ore-8)}],
 ['Mantle gills','+1 mining station','−4 hull',c=>{c.mines++;c.hp=Math.max(1,c.hp-4)}],
 ['Vacuum fins','+3 ships, +1 attack','−1 shield layer',c=>{c.ships+=3;c.power++;c.shield=Math.max(0,c.shield-1)}],
 ['Spiral shell','+2 shield layers','−1 ship',c=>{c.shield+=2;c.ships=Math.max(0,c.ships-1)}],
 ['Long memory','+1 tech level','−5 hull',c=>{c.tech=Math.min(8,c.tech+1);c.hp=Math.max(1,c.hp-5)}],
 ['Snow eyes','+2 attack, +1 scan','−1 shield layer',c=>{c.power+=2;c.scans++;c.shield=Math.max(0,c.shield-1)}]
]
// v0.55 neighboring-system features for the war between stars
export const FEATURES=[
  ['Comet nursery','A dense Oort cloud: a Gate Throw from here carries +2 damage.'],
  ['Binary suns','Two stars feed the colonies: +2 ore each cycle to the holder.'],
  ['Derelict armada','An ancient fleet adrift: the first to claim it gains 3 ships.'],
  ['Emission nebula','Glowing gas hides fleets: defenders fight with +20% strength.'],
  ['Ancient relay','A listening post older than either people: the holder gains a scan.'],
  ['Pulsar beacon','A spinning neutron star times every jump: fleets arrive a cycle sooner.'],
  ['Rogue giant','A starless giant drifting through: its moons are rich, +3 ore to the holder.']
]

export function roll(s) {
  s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0
  return s.rng/4294967296
}

function innerBiome(seed,moon,inner,hz){
  if(moon)return 'cloud'
  const base=inner>hz*1.5?'ocean':'volcanic',h=hash(seed,0xb10e)
  if(h<.16)return inner<hz*1.6?'desert':'crystal'
  if(h<.32)return inner>hz*.7&&inner<hz*2.4?'jungle':base
  if(h<.42)return 'crystal'
  return base
}

export function create(seed) {
  // D20 (clean multiples of 5%) + optional D4 (+1..+4% on ~55% of sessions) for full 0..100% serendipity continuum!
  const d20Raw=Math.floor(hash(seed,0x5e2e)*20)+1
  const useD4=d20Raw>1&&d20Raw<20&&hash(seed,0x77d4)<.55
  const d4Add=useD4?(Math.floor(hash(seed,0x44a1)*4)+1):0
  const pct=d20Raw===1?0:d20Raw===20?100:Math.min(99,(d20Raw-1)*5+d4Add)
  const serendipity=pct/100
  const maxTech=Math.round(math.cr_max_tech(serendipity))
  const startHull=Math.round(math.cr_hull_cap(serendipity))
  const band=serendipityBand(serendipity)
  const s={
    seed,rng:seed>>>0,t:0,next:0,civs:[],flight:[],planets:[],stars:[],log:[],event:null,result:'',
    turn:0,hits:0,seen:0,scanUntil:0,launches:0,polar:0,
    serendipity,maxTech,serenCode:band.code,deflections:0,intercepts:0,missiles:0,
    lastImpact:null,lastBattleReport:null,lastDeflect:null,
    ftlUnlocked:false,neighbors:[],ftlWar:false,lastFtl:null,truceUntil:0,lastForm:-1,version:'0.59'
  }
  const r=()=>roll(s),pick=a=>a[Math.floor(r()*a.length)]
  const name=()=>pick(['Ae','Va','Su','Ion','Ke','Iri','Or','Vol','Zy','Ca','Khe','Ry'])+pick(['ra','lis','nd','mere','th','os','dra','lin','tis','vora','ron','na'])
  s.name=name()+' '+(10+Math.floor(r()*89))
  const n=r()<.58?1:2+Math.floor(r()**2*4)
  for(let i=0;i<n;i++){
    const [type,m,color]=pick([['Red dwarf',.42,'#ff7958'],['Amber dwarf',.77,'#ffbd66'],['Yellow star',1,'#ffe09d'],['White dwarf',.62,'#e4eeff'],['Blue giant',3,'#92c7ff']])
    s.stars.push({type,m,color,tilt:r()*80})
  }
  s.mass=s.stars.reduce((a,b)=>a+b.m,0)
  s.hz=Math.sqrt(s.stars.reduce((a,b)=>a+(b.type==='White dwarf'?.006:b.m**3.5),0))
  const moon=r()<.28
  s.inner=moon?8+r()*12:.72+r()*2.55
  s.belt=32+r()*18
  s.outer=s.belt*(1+r()*11)
  s.dust=2+r()*4
  s.cloud=2000+Math.floor(r()*6000)
  s.rare=r()<.055
  s.coast=math.cr_coast(s.outer,s.inner,s.mass)
  s.step=Math.ceil(Math.max(55,s.coast*.34))
  s.first=Math.ceil(s.coast)
  s.next=s.step
  const body=(a,kind,side=-1)=>({name:name(),a,kind,side,tilt:(r()-.5)*(side===0?66:24),phase:r()*6.28,
    moons:Math.floor(r()**2*14),period:math.cr_year(a,s.mass)})
  // FreeOrion-inspired taxonomy (14) plus eight exoplanet classes (v0.55)
  for(let i=0;i<6;i++) s.planets.push(body(.32*2.5**i*(.88+r()*.24),pick(PLANET_CLASSES)))
  const kinds=['ice',innerBiome(seed,moon,s.inner,s.hz)]
  for(let i=0;i<2;i++){
    const b=body(i?s.inner:s.outer,i?moon?'Giant • inhabited moon':'Inner world':'Rogue dwarf',i)
    if(moon&&i)b.moons+=1
    s.planets.push(b)
    const popB=+((startHull/200)*2.4+(i?1.2:0)).toFixed(1)
    const clade=cladeFor(seed,i,kinds[i])
    s.civs.push({
      name:b.name,kind:kinds[i],clade,doctrine:doctrineFor(seed,i,clade,false),weak:Math.floor(r()*4),resist:0,ore:50,hp:startHull,max:startHull,popB,
      shield:0,pd:0,colonies:0,ships:0,tech:0,xp:0,mines:0,power:0,focus:i?1:0,scans:0,deck:[],ready:0,mReady:0,
      deflections:0,missiles:0,battlesWon:0,battlesLost:0,phage:0,phageTraits:[],
      bases:[],armed:null,sReady:0,ftl:false,moonOre:0,moonXp:0,lastBase:null,systems:0
    })
    const c=s.civs[i]; c.resist=(c.weak+1+Math.floor(r()*3))%4
  }
  if(hash(seed,0x51ed)<.1){
    const d=s.planets.find(p=>p.side===0),i=s.planets.find(p=>p.side===1)
    d.tilt=i.tilt+(hash(seed,0xa11)<.5?-1:1)*(76+28*hash(seed,0xb0b))
    s.polar=Math.round(Math.abs(d.tilt-i.tilt))
  }
  s.planets.sort((a,b)=>a.a-b.a)
  s.planets.forEach((p,j)=>{p.moonTypes=moonTypesFor(seed,j,p.moons)})
  tell(s,'The inner world has declined our invitation to be farther away.')
  tell(s,'Serendipity '+Math.round(serendipity*100)+'% • '+band.label+' (HP '+startHull+', max tech '+maxTech+').')
  if(s.polar)tell(s,'Polar geometry • our orbit stands '+s.polar+'° to theirs. Every snowball falls from above their sky.')
  if(hash(seed,0x3ac1)<.07){s.civs[1].machine=1;s.civs[1].doctrine='calculus';tell(s,'Their signals carry no breath. The inner world is ruled by machines.')}
  for(const [i,c] of s.civs.entries())if(!c.machine&&hash(seed,0x51b0+i)<.05){c.cyborg=1;tell(s,i?'Their envoys speak half in voice, half in carrier tone.':'Our own crust-born have grafted engines to their nerves.')}
  initStrays(s)   // v0.58: the wandering comets and this system's stray flux (live/src/strays.js)
  if(s.fluxCause)tell(s,fluxText(s))
  const me=s.civs[0],them=s.civs[1]
  tell(s,'Our people are '+(CLADES[me.clade]?.label||'').toLowerCase()+' ('+CLADES[me.clade]?.plan+'). Their world is '+(BIOMES[them.kind]?.label||them.kind).toLowerCase()+'; its people are '+(them.machine?'machines':(CLADES[them.clade]?.label||'').toLowerCase())+'.')
  return s
}

// v0.56 (claude, Douglas 2026-12-21): colonies on planets and on their moons grow, sometimes all at once; a homeworld
// that falls is not the end if its colonies are strong enough, because they fight on in exile and can retake it; fleets
// that lose a battle may scatter and regroup, retreat in good order, make a last stand, or both sides may disengage.
// All of it works for colonies and garrisons under other suns in the war between stars.
export const COLONY_EVENTS=[
  ['boom','A mining boom on {site}: settlers arrive on every freighter.',1.5,null],
  ['births','The first generation born on {site} has come of age.',1.3,null],
  ['subocean','An ocean found under the ice of a moon of {site}: the colony floods outward.',1.8,'subocean'],
  ['geyser','Greenhouses fed by the geysers of a moon of {site} double the harvest.',1.7,'geyser'],
  ['hazy','Hydrocarbon lakes on a hazy moon of {site} fuel a new city.',1.5,'hazy'],
  ['terraform','Terraforming takes hold on {site}: the air will soon be breathable.',1.6,'planet'],
  ['refugees','Refugees from the stricken homeworld reach {site}.',1.6,'refuge']
]
const GOOD_WORLDS=new Set(['Terran','Ocean','SuperEarth','Hycean','Eyeball','Swamp','Tundra','Desert'])
export function colonySites(s,side){
  const out=s.planets.filter(p=>p.colony===side)
  for(const nb of s.neighbors||[])for(const p of nb.planets)if(p.colony===side)out.push(p)
  return out
}
export const colonyPop=(s,side)=>+colonySites(s,side).reduce((a,p)=>a+(p.pop||0),0).toFixed(2)
const popCap=p=>.25+Math.min(6,p.moons||0)*.08+(GOOD_WORLDS.has(p.kind)?.45:0)
function settle(p,c){p.pop=+(.05+Math.min(3,(p.moonTypes||[]).length)*.02+(GOOD_WORLDS.has(p.kind)?.04:0)).toFixed(3);c.colPop=(c.colPop||0)+p.pop}
function growColonies(s,i){
  const c=s.civs[i],sites=colonySites(s,i)
  let gain=0
  for(const p of sites){
    if(p.pop===undefined)settle(p,c)
    const cap=popCap(p),before=p.pop
    p.pop=Math.min(cap,p.pop*(1.05+.05*(1-p.pop/cap)))
    if(roll(s)<.14){
      const fits=COLONY_EVENTS.filter(([,, ,need])=>!need||(need==='planet'?GOOD_WORLDS.has(p.kind):need==='refuge'?c.hp<c.max*.6||c.exile:(p.moonTypes||[]).includes(need)))
      const ev=fits[Math.floor(roll(s)*fits.length)]
      if(ev){p.pop=Math.min(cap*1.15,p.pop*ev[2]+.02);s.lastBoom={side:i,t:s.t,site:p.name};tell(s,c.name+' • '+ev[1].replace('{site}',p.name)+' ('+p.pop.toFixed(2)+'B)')}
    }
    gain+=p.pop-before
  }
  if(gain>0){const h=Math.round(gain*20);c.max+=h;c.hp=c.exile?c.hp:Math.min(c.max,c.hp+Math.round(h/2))}   // 0.1B more settlers: 3 more hull
  c.colPop=+sites.reduce((a,p)=>a+(p.pop||0),0).toFixed(2)
}
// The homeworld falls silent; if its colonies are strong enough they fight on in exile, and can retake it.
const EXILE_POP=.2
function exile(s,i){
  const c=s.civs[i]
  if(c.exiledOnce||colonyPop(s,i)<EXILE_POP||colonySites(s,i).length<1)return false
  c.exile={t:s.t,progress:0};c.exiledOnce=1;c.hp=0
  s.lastExile={side:i,t:s.t}
  tell(s,c.name+'\'s homeworld has fallen silent. Its colonies ('+colonySites(s,i).length+', '+colonyPop(s,i).toFixed(2)+'B) fight on in exile.')
  return true
}
function exileCycle(s,i){
  const c=s.civs[i]
  if(!c.exile)return
  if(!colonySites(s,i).length){c.exile.lost=1;return}
  c.exile.progress+=.12+colonyPop(s,i)*.5+Math.min(20,c.ships)*.015+(c.systems||0)*.1
  if(c.exile.progress>=1){
    c.exile=null;c.hp=Math.max(20,Math.round(c.max*.32));c.retook=(c.retook||0)+1
    s.lastRetake={side:i,t:s.t}
    tell(s,c.name+' has retaken its homeworld from its colonies. The long winter is not over.')
  }else tell(s,c.name+' in exile gathers its colonies to retake the homeworld ('+Math.round(c.exile.progress*100)+'%).')
}
// A strike on an exiled people falls on its colonies.
function strikeExile(s,c,side,hit){
  const sites=colonySites(s,side).sort((a,b)=>(b.pop||0)-(a.pop||0))
  const p=sites[0];if(!p)return
  p.pop=Math.max(0,(p.pop||0)-hit*.004)
  if(p.pop<.02){delete p.colony;delete p.pop;c.colonies=Math.max(0,(c.colonies||0)-1);tell(s,c.name+' lost its colony on '+p.name+'.')}
}
// Outcomes of a fleet battle beyond win and loss, by the doctrines of the two fleets.
export const OUTCOMES={
  rout:['Rout','the loser broke and fled'],
  scatter:['Scattered','the loser scattered; its survivors will regroup'],
  retreat:['Fighting retreat','the loser withdrew in good order'],
  stand:['Last stand','the loser fought to the last ship and bled the victor'],
  pyrrhic:['Pyrrhic victory','the victor paid nearly as much as it took'],
  disengage:['Disengaged','both fleets broke off with no clear victor'],
  decisive:['Decisive','the victor swept the field']
}
function battleOutcome(s,report,e){
  const w=report.winner
  if(w<0)return {id:'disengage'}
  const loser=s.civs[1-w],D=loser.doctrine,margin=Math.abs(report.diff||0),x=roll(s)
  if(margin<=2&&x<.45)return {id:x<.22?'disengage':'pyrrhic'}
  if(margin>=7&&x<.65)return {id:'decisive'}   // an outplayed fleet seldom gets away
  if(D==='hive'||D==='calculus'&&x<.3)return {id:'stand'}
  if(D==='herd'||D==='stone')return {id:x<.7?'retreat':'decisive'}
  if(D==='aerie'||D==='drift'||D==='tide')return {id:x<.6?'scatter':'rout'}
  return {id:margin>=8?'decisive':x<.35?'scatter':x<.6?'retreat':'rout'}
}
function applyOutcome(s,report,o,base,nb){
  const w=report.winner,sv=report.survivors
  o.escaped=[0,0]
  if(o.id==='disengage'){sv[0]=Math.floor(base[0]*.72);sv[1]=Math.floor(base[1]*.72);report.hullDamage=0;report.winner=-1}
  else if(o.id==='pyrrhic'){sv[w]=Math.floor(base[w]*.45);report.hullDamage=Math.round(report.hullDamage*.6)}
  else if(o.id==='retreat'){sv[1-w]=Math.floor(base[1-w]*.5);report.hullDamage=Math.round(report.hullDamage*.7)}
  else if(o.id==='stand'){sv[1-w]=Math.floor(base[1-w]*.2);sv[w]=Math.floor(base[w]*.5);report.hullDamage=Math.round(report.hullDamage*.75)}
  else if(o.id==='scatter'||o.id==='rout'){
    const lost=1-w,esc=Math.max(1,Math.floor(base[lost]*(o.id==='scatter'?.3:.15)))
    sv[lost]=Math.max(0,Math.min(sv[lost],base[lost]-esc));o.escaped[lost]=esc
    const back=s.next+s.step*(o.id==='scatter'?1:2)
    // in the war between stars, scattered ships may fall back on another sun the loser holds
    const refuge=(s.neighbors||[]).find(x=>x!==nb&&x.control===lost)
    s.regroup=s.regroup||[];s.regroup.push({side:lost,n:esc,t:back,where:refuge?refuge.name:null,from:nb?nb.name:report.place||'the last battle'})
    o.regroupAt=back;o.refuge=refuge?refuge.name:null
  }
  const [name,text]=OUTCOMES[o.id];o.name=name;o.text=text
  return o
}
function regroupCycle(s){
  if(!s.regroup?.length)return
  const due=s.regroup.filter(r=>r.t<=s.t);s.regroup=s.regroup.filter(r=>r.t>s.t)
  for(const r of due){
    const c=s.civs[r.side],nb=r.where&&s.neighbors.find(x=>x.name===r.where&&x.control===r.side)
    if(nb)nb.garrison[r.side]+=r.n;else c.ships+=r.n
    s.lastRegroup={side:r.side,t:s.t,n:r.n}
    tell(s,r.n+' '+c.name+' ships that scattered after '+r.from+' have regrouped '+(nb?'at '+nb.name:'over the homeworld')+'.')
  }
}

function tell(s,msg){s.log.unshift([s.t,msg]);s.log.length=Math.min(48,s.log.length)}
export function surveyed(s){return s.scanUntil>s.t||s.civs[0].scans>=3}
export function known(s,i){return i?s.civs[1].scans>=2:surveyed(s)}
export function transitYears(s,side){
  const c=s.civs[side]
  return Math.max(12,Math.ceil(s.first*math.cr_transit_scale(s.serendipity,c.tech)))
}
export const hasBase=(c,id)=>(c.bases||[]).includes(id)
export function baseOk(s,c,b){
  if(!b||hasBase(c,b.id))return false
  if(b.seren==='ftl')return !!c.ftl&&c.tech>=b.tech
  return s.serendipity>=b.seren&&c.tech>=b.tech
}
export function stratOk(s,c,x,side=0){
  if(!x||s.t<(c.sReady||0)||c.ore<x.cost)return false
  if(x.kind==='launch'&&c.armed)return false
  if(x.seren&&s.serendipity<x.seren)return false
  if(x.needs==='giant'&&!s.planets.some(p=>GIANTS.has(p.kind)))return false
  if(x.needs==='gate'&&!(hasBase(c,'gate')&&s.neighbors.some(nb=>nb.control===side)))return false
  if(x.id==='truce'&&s.truceUntil>s.t)return false
  return true
}
// Can this side see an inbound comet well enough to try to turn it aside?
export function visible(s,f,side){
  if(!f.dark)return true
  const c=s.civs[side]
  return hasBase(c,'picket')||(s.t-f.start)/Math.max(1,f.end-f.start)>=.75
}
const bestSite=list=>list.reduce((p,q)=>{const a=p?siteValue(p):null,b=siteValue(q);return !p||b.ore*2+b.hull*3+b.xp*10>a.ore*2+a.hull*3+a.xp*10?q:p},null)

export function order(s,action,value=0,side=0) {
  if(s.event||s.result)return false
  const c=s.civs[side]
  const spend=x=>{if(c.ore<x)return false;c.ore-=x;return true}
  const truce=s.truceUntil>s.t
  switch(action){
    case 'focus': c.focus=value;break
    case 'launch':{
      if(truce||s.t<c.ready||!spend(20))return false
      const st=c.armed?stratById(c.armed):null
      c.armed=null
      const cls=st?.id==='gatethrow'?'interstellar':classFor(s.seed,++s.launches)
      if(st?.id==='gatethrow')++s.launches
      let dur=transitYears(s,side)
      if(st?.id==='sling')dur=Math.ceil(dur*1.2)
      if(st?.id==='dive')dur=Math.ceil(dur*1.1)
      if(st?.id==='gatethrow')dur=Math.max(12,Math.ceil(dur*.55))
      // Most comets (~74%) are wandering bodies intercepted mid-orbit by a tug ship and vectored sharply toward the target!
      const captured=roll(s)<.74
      let intercept=null
      if(captured){
        const rFrac=.52+roll(s)*.68
        const angOff=(roll(s)<.5?-1:1)*(.55+roll(s)*1.15)
        const tiltOff=(roll(s)-.5)*70
        intercept={r:Math.max(s.dust*1.1,s.outer*rFrac),angOff,tilt:tiltOff,tugFrac:.18}
        s.intercepts++
      }
      const nursery=st?.id==='gatethrow'&&s.neighbors.some(nb=>nb.control===side&&nb.feature===0)
      const bonus=st?.id==='sling'?6:st?.id==='dive'?4:st?.id==='gatethrow'?4+(nursery?2:0):0
      const f={
        side,kind:'comet',type:Math.min(3,Math.max(0,value|0)),start:s.t,end:s.t+dur,
        tilt:roll(s)*80-40,force:c.power+bonus,cls,intercept,...(side?{}:{near:s.t+dur-1}),
        ...(st?{strat:st.id}:{}),...(st?.id==='dark'?{dark:1}:{}),...(st?.id==='decoy'?{decoy:1}:{}),...(st?.id==='frag'?{frag:1}:{})
      }
      s.flight.push(f)
      const calibrated=!!c.watchTug
      if(calibrated){c.watchTug=false;f.calibrated=true}
      const tug=hasBase(c,'tug')?.82:1
      c.ready=s.t+Math.max(20,Math.ceil(2*s.step*math.cr_transit_scale(s.serendipity,c.tech)*tug*(calibrated?.7:1)))
      const hidden=side&&(!surveyed(s)||(f.dark&&!hasBase(s.civs[0],'picket')))
      tell(s,c.name+(captured?' intercepted & vectored ':' launched ')+(hidden?'an unknown comet':payloads[f.type][0]+' aboard '+article(byId(cls).name))+(st&&!hidden?' • '+st.name:'')+' • ETA '+f.end)
      break
    }
    case 'missile':{
      if(truce||s.serendipity<.04||c.tech<2||s.t<(c.mReady||0)||!spend(22))return false
      const dur=Math.round(math.cr_missile_years(s.coast,s.serendipity,c.tech))
      // Smooth continuum: near-low serendipity mostly targets homeworld; mid/high strikes asteroid mines, PD starbases & colonies
      const tgt=Math.min(3,Math.max(0,value|0))
      const tName=['home','mines','pd','colony'][tgt]
      s.flight.push({side,kind:'missile',type:4,targetKind:tName,start:s.t,end:s.t+dur,tilt:roll(s)*26-13,force:c.power+c.tech*2,cls:'missile'})
      c.mReady=s.t+Math.max(18,Math.ceil(s.step*1.4*math.cr_transit_scale(s.serendipity,c.tech)))
      c.missiles=(c.missiles||0)+1;s.missiles++
      tell(s,c.name+' fired a nuclear missile salvo at rival '+missileTargets[tgt]+' • ETA '+(s.t+dur))
      break
    }
    case 'colony':{
      if(s.serendipity<.04||c.tech<2||(c.colonies||0)>=5||!spend(30))return false
      const free=s.planets.filter(p=>p.side===-1&&p.colony===undefined)
      const host=value===-1?free[0]:bestSite(free)   // the home governor takes the nearest free body; choosing well is the player's call
      if(host){
        host.colony=side;settle(host,c)
        const v=value===-1?{ore:0,hull:0,xp:0}:siteValue(host)   // the governor settles but does not develop the moons
        c.colonies=(c.colonies||0)+1
        c.max+=12+Math.min(4,v.hull*2);c.hp=Math.min(c.max,c.hp+12+Math.min(4,v.hull*2));c.moonOre+=Math.min(2,v.ore);c.moonXp+=v.xp
        tell(s,c.name+' founded an off-world colony on '+host.name+' ('+host.kind+(host.moons?', '+host.moons+' moons'+(v.ore||v.hull?': +'+Math.min(2,v.ore)+' ore, +'+Math.min(4,v.hull*2)+' hull':''):'')+').')
        break
      }
      // Late-game Full-FTL expansion across neighboring star systems we hold
      if(s.ftlUnlocked&&Array.isArray(s.neighbors)){
        for(const nb of s.neighbors){
          if(nb.control!==side)continue
          const ext=nb.planets.find(p=>p.colony===undefined)
          if(ext){
            ext.colony=side;settle(ext,c)
            c.colonies=(c.colonies||0)+1
            c.max+=16;c.hp=Math.min(c.max,c.hp+16)
            tell(s,c.name+' FTL-colonized '+ext.name+' ('+ext.kind+') in '+nb.name+' ('+nb.ly+' ly)!')
            return true
          }
        }
      }
      c.ore+=30
      return false
    }
    case 'deflect':{
      if(s.serendipity<.04||c.tech<1)return false
      const inbound=s.flight.filter(f=>f.side!==side&&f.kind!=='missile'&&!f.fractured&&!f.miss&&visible(s,f,side)).sort((a,b)=>a.end-b.end)[0]
      if(!inbound||!spend(16))return false
      const prob=Math.min(.92,math.cr_deflect_prob(c.pd||0,c.tech,s.serendipity)+(hasBase(c,'picket')?.08:0)+(hasBase(c,'mirror')?.08:0))
      if(inbound.decoy&&roll(s)<.5){
        inbound.decoy=0
        s.lastDeflect={by:side,t:s.t,cleared:false,decoy:true}
        tell(s,c.name+' fired on a decoy. The true nucleus flies on behind its chaff.')
        break
      }
      if(roll(s)<prob){
        // v0.59: a deflected comet sometimes flies on and misses narrowly, and can then be seized (live/src/fortune.js)
        if(hash(s.seed,0x6a41+inbound.start*7+inbound.end*13)<.55){inbound.miss=1;inbound.deflectedBy=side}
        else s.flight.splice(s.flight.indexOf(inbound),1)
        s.deflections++;c.deflections=(c.deflections||0)+1
        s.lastDeflect={by:side,t:s.t,cleared:true}
        const sq=pickStarbaseQuote(s.seed,s.t+s.deflections*17)
        tell(s,c.name+' Starbase deflected an inbound comet! "'+sq.text+'" '+sq.cite)
      }else{
        inbound.fractured=1
        s.lastDeflect={by:side,t:s.t,cleared:false}
        const sq=pickStarbaseQuote(s.seed,s.t+s.deflections*19,'defiant')
        tell(s,c.name+' Starbase fractured an inbound comet (damage halved). "'+sq.text+'" '+sq.cite)
      }
      break
    }
    case 'pd':{
      if(s.serendipity<.04||c.tech<1||(c.pd||0)>=6||!spend(22))return false
      c.pd=(c.pd||0)+1
      c.lastBase={type:'bastion',t:s.t}
      const sq=pickStarbaseQuote(s.seed,c.pd*31+side*7)
      tell(s,c.name+' Bastion battery #'+c.pd+' online — "'+sq.text+'" '+sq.cite)
      break
    }
    case 'base':{
      const b=STARBASES[Math.max(0,Math.min(STARBASES.length-1,value|0))]
      if(!baseOk(s,c,b)||!spend(b.cost))return false
      c.bases.push(b.id);c.lastBase={type:b.id,t:s.t}
      if(b.id==='ark'){c.max+=14;c.hp=Math.min(c.max,c.hp+14)}
      tell(s,c.name+' raised '+(side?'a ':'our ')+(CLADES[c.clade]?.base.style||'orbital')+'-style '+b.name+'. '+b.effect)
      break
    }
    case 'strat':{
      const x=STRATAGEMS[Math.max(0,Math.min(STRATAGEMS.length-1,value|0))]
      if(!stratOk(s,c,x,side)||!spend(x.cost))return false
      c.sReady=s.t+s.step
      const o=s.civs[1-side]
      if(x.kind==='launch'){c.armed=x.id;if(!side)tell(s,x.name+' armed for our next launch.');break}
      if(x.id==='feint'){
        const keen=DOCTRINES[o.doctrine]?.scan>=1.5||hasBase(o,'picket')
        if(!keen&&o.ore>=16&&s.serendipity>=.04&&o.tech>=1){o.ore-=16;tell(s,c.name+' flashed a false launch. '+o.name+' spent a deflection salvo on empty sky.')}
        else tell(s,c.name+' flashed a false launch. '+o.name+' was not fooled.')
      }else if(x.id==='truce'){
        const D=DOCTRINES[o.doctrine]||{}
        const behind=o.hp/o.max<c.hp/c.max
        const p=.3+(behind?.3:0)+(['herd','drift','tide'].includes(o.doctrine)?.15:0)-(['pack','hive'].includes(o.doctrine)?.15:0)+(D.repair>1.2?.05:0)
        if(roll(s)<p){
          s.truceUntil=s.next+s.step
          for(const k of s.civs)k.hp=Math.min(k.max,k.hp+12)
          s.lastTruce={by:side,t:s.t,ok:true}
          tell(s,o.name+' accepted a truce until year '+s.truceUntil+'. Both worlds mend their wounds.')
        }else{s.lastTruce={by:side,t:s.t,ok:false};tell(s,o.name+' turned our envoy away.')}
      }else if(x.id==='sabotage'){
        const take=Math.min(o.ore,14+c.tech*2)
        o.ore-=take;c.ore=Math.min(160,c.ore+take)
        const caught=roll(s)<.3+(hasBase(o,'picket')?.25:0)
        if(caught){o.scans++;tell(s,c.name+' saboteurs stole '+take+' ore, but were caught and questioned.')}
        else tell(s,c.name+' saboteurs stole '+take+' ore from '+o.name+' foundries.')
      }
      break
    }
    case 'warp':{
      const nb=s.neighbors[value|0]
      if(!c.ftl||!nb||c.ships<2||!spend(14))return false
      const o=s.civs[1-side],n=side?Math.max(2,Math.min(Math.floor(c.ships*.45),c.ships-Math.floor(o.ships*.6))):Math.max(2,Math.floor(c.ships*.5))
      c.ships-=n
      const fast=hasBase(c,'gate')||nb.feature===5||nb.ly<=9
      nb.arrive[side].push({n,t:s.next+(fast?0:s.step)})
      tell(s,c.name+' sent '+n+' ships through warp toward '+nb.name+' ('+nb.ly+' ly), arriving by year '+(s.next+(fast?0:s.step))+'.')
      break
    }
    case 'mine':{
      if(c.mines>=6||!spend(28))return false
      c.mines++
      // v0.54 4X deferral: anchor outposts on named bodies out to the Pluto equivalent (or Ore Belt sectors)!
      const freeList=s.planets.filter(p=>p.side===-1&&p.outpost===undefined&&p.colony===undefined)
      const freeBody=value===-1?freeList[0]:bestSite(freeList)
      if(freeBody){
        freeBody.outpost=side
        const v=value===-1?{ore:0}:siteValue(freeBody),mo=v.ore>=3?1:0;c.moonOre+=mo
        tell(s,c.name+' established an outpost on '+freeBody.name+' ('+freeBody.a.toFixed(2)+' AU'+(mo?', rich moons +1 ore':'')+').')
      }else{
        tell(s,c.name+' established an outpost in the Ore Belt at '+s.dust.toFixed(2)+' AU.')
      }
      break
    }
    case 'shield':
      if(c.shield>=5||!spend(18))return false
      c.shield++;break
    case 'fleet':
      if(s.serendipity<.15||c.tech<3||!spend(24))return false
      c.ships+=3;break
    case 'repair':
      if(c.exile||c.hp>=c.max||!spend(24))return false
      c.hp=Math.min(c.max,c.hp+10);break
    case 'scan':
      if(!spend(12))return false
      c.scans++
      if(side){tell(s,c.name+' swept our orbit with radar.');break}
      s.scanUntil=s.t+5*s.step
      if(s.rare&&!s.seen){s.seen=1;if(s.serendipity>=.15)c.ships+=4;else c.ore=Math.min(160,c.ore+35);tell(s,'An antique intelligence returns '+(s.serendipity>=.15?'four ships.':'35 refined ore.')+' It kept the receipt.')}
      else tell(s,'Echo received. Three surveys yield a permanent lock.')
      break
    default:return false
  }
  return true
}

const GENERIC={missile:1,colony:1,scan:1,deflect:1,repair:1,pd:1,fleet:1,shield:1,strat:[],base:[]}
// The AI. Each doctrine weighs the same choices differently, so the rival plays like the organism it is.
function govern(s,i) {
  const c=s.civs[i], other=s.civs[1-i]
  // the home governor plays a plain, even-handed game; only the rival plays its doctrine
  const D=i?DOCTRINES[c.doctrine]||DOCTRINES.tide:GENERIC
  // Protect a commander's discretionary budget. Emergency actions and launches have priority.
  const costs={mine:28,shield:18,scan:12,fleet:24,pd:22,missile:22,colony:30}
  const buy=(a,v)=>i===0&&costs[a]&&c.ore<24+costs[a]?false:order(s,a,v,i)
  const sr=s.serendipity
  // Smooth entropy slide: 0 (<0.04) is pure comet-only; near-low (~0.05..0.2) gives ~5% non-comet strikes & slow colonization, rising smoothly with serendipity.
  const missileChance=sr<.04?0:Math.min(.7,(.05+sr*.65)*D.missile)
  const colonyChance=sr<.04?0:Math.min(.7,(.04+sr*.56)*D.colony)
  const offworldChance=sr<.04?0:Math.min(.78,.05+sr*.75)
  if(i && sr>=.15 && c.tech>=3)c.focus=c.hp<c.max*.35?2:(c.doctrine==='hive'||c.doctrine==='pack')?3:c.doctrine==='stone'||c.doctrine==='herd'?(c.hp<c.max*.6?2:3):3
  if((i||!surveyed(s))&&c.scans<(D.scan>=1.4&&c.ore>=50?3:2)&&c.ore>=32)buy('scan')
  const threat=s.flight.find(f=>f.side!==i&&f.kind!=='missile'&&!f.fractured&&!f.miss&&visible(s,f,i)&&(f.end-s.t)<s.step*2)
  if(threat&&sr>=.04&&c.tech>=1&&c.ore>=32&&roll(s)<Math.min(.62,(.08+sr*.48)*D.deflect))buy('deflect')
  // stratagems, starbases and conquest between stars are the player's own choices; the home governor only holds the line
  const ai=i===1
  // stratagems: arm one for the launch, or use one at once
  if(ai&&c.ready<=s.t&&!c.armed&&c.ore>=58&&c.hp>=c.max*.45&&roll(s)<.35){
    const deflects=(other.deflections||0)>0||(other.pd||0)>0||(sr>=.04&&other.tech>=1)
    const useful=id=>['sling','dive','frag'].includes(id)||(deflects&&(id==='decoy'||id==='dark'))
    const own=D.strat.filter(useful),list=own.length?own:['sling','dive','frag']
    const pool=list.map(id=>STRATAGEMS.findIndex(x=>x.id===id)).filter(k=>k>=0&&STRATAGEMS[k].kind==='launch'&&stratOk(s,c,STRATAGEMS[k],i))
    if(hasBase(c,'gate')){const g=STRATAGEMS.findIndex(x=>x.id==='gatethrow');if(stratOk(s,c,STRATAGEMS[g],i))pool.push(g)}
    if(pool.length)buy('strat',pool[Math.floor(roll(s)*pool.length)])
  }
  if(c.ready<=s.t){
    const t=known(s,i)?other.weak:i?Math.floor(roll(s)*4):0
    buy('launch',t)
  }
  if(sr>=.04&&c.tech>=2&&s.t>=(c.mReady||0)&&c.ore>=38&&roll(s)<missileChance){
    const raid=c.doctrine==='aerie'||c.doctrine==='pack'
    const pickOff=roll(s)<(raid?Math.min(.9,offworldChance+.2):offworldChance)
    const tgt=pickOff?((other.colonies||0)>0&&roll(s)<.45?3:(other.pd||0)>=2&&roll(s)<.5?2:other.mines>=2?1:0):0
    buy('missile',tgt)
  }
  if(sr>=.04&&c.tech>=2&&(c.colonies||0)<(sr<.25?1:i&&c.doctrine==='drift'?3:2)&&c.ore>=(i?40:48)&&roll(s)<Math.min(.8,colonyChance*(i?1.15:1)))buy('colony',i?0:-1)
  if(c.hp<c.max*Math.max(.45,Math.min(.65,.55*D.repair))&&c.ore>=44)buy('repair')
  if(sr>=.04&&c.tech>=1&&(c.pd||0)<Math.round((sr<.25?1:i?2:3)*D.pd)&&c.ore>=40&&roll(s)<Math.min(.8,(.12+sr*.7)*D.pd))buy('pd')
  // starbases from the doctrine's list first, the rest later
  if(ai&&c.ore>=60&&c.hp>=c.max*.5&&roll(s)<.16+sr*.18){
    const order_=[...D.base,...STARBASES.map(b=>b.id)].filter((x,k,a)=>a.indexOf(x)===k&&x!=='bastion')
    const k=order_.map(id=>STARBASES.findIndex(b=>b.id===id)).find(k=>k>=0&&baseOk(s,c,STARBASES[k])&&c.ore>=STARBASES[k].cost+28)
    if(k!==undefined&&k>=0)buy('base',k)
  }
  // a truce is tempo: offered while our launcher recharges and theirs is about to be ready
  if(ai&&c.hp<c.max*.5&&c.ready>s.next&&(other.ready||0)<=s.next+s.step&&roll(s)<.35*(D.repair))buy('strat',STRATAGEMS.findIndex(x=>x.id==='truce'))
  if(ai&&(c.doctrine==='drift'||c.doctrine==='calculus')&&other.ore>=40&&roll(s)<.12)buy('strat',STRATAGEMS.findIndex(x=>x.id==='sabotage'))
  if(c.mines<(c.focus===0?4:2))buy('mine',i?0:-1)
  if((c.focus===2||(D.shield>1.4&&c.ore>=40))&&c.shield<3)buy('shield')
  if(sr>=.15&&c.tech>=3&&c.focus===3&&roll(s)<Math.min(1,.7*D.fleet))buy('fleet')
  if(c.ore>40&&c.shield<2)buy('shield')
  // the war between stars
  const contest=['pack','hive','aerie','calculus'].includes(c.doctrine),expand=['drift','tide','hive'].includes(c.doctrine)
  const openSun=s.neighbors.some(nb=>nb.control===-1&&!nb.garrison[0]&&!nb.garrison[1])
  if(c.ftl&&s.neighbors.length&&c.ships>=Math.max(4,contest||(expand&&openSun)?other.ships-3:other.ships)&&c.ore>=14&&roll(s)<Math.min(.9,.6*D.fleet)){
    const aggressive=['pack','hive','aerie','calculus'].includes(c.doctrine)
    const mine=s.neighbors.map((nb,k)=>[nb,k])
    const reinforce=mine.find(([nb])=>nb.garrison[i]>0&&nb.garrison[1-i]>0)
    const neutral=mine.filter(([nb])=>nb.control!==i&&nb.garrison[1-i]===0&&nb.garrison[i]===0&&!nb.arrive[i].length)
    const enemy=mine.filter(([nb])=>nb.control===1-i||nb.garrison[1-i]>0).sort((a,b)=>a[0].garrison[1-i]-b[0].garrison[1-i])
    const pickN=!ai?reinforce:reinforce||(neutral.length?neutral[Math.floor(roll(s)*neutral.length)]:null)||((aggressive||c.ships>=2*(enemy[0]?.[0].garrison[1-i]||0))?enemy[0]:null)
    if(pickN)buy('warp',pickN[1])
  }
}

function unlockFtlSystems(s){
  if(s.ftlUnlocked||s.serendipity<.72)return
  s.ftlUnlocked=true
  const starTypes=[['Red dwarf',.42,'#ff7958'],['Amber dwarf',.77,'#ffbd66'],['Yellow star',1,'#ffe09d'],['White dwarf',.62,'#e4eeff'],['Blue giant',3,'#92c7ff']]
  const pre=['Aethel','Khor','Vey','Sol','Thal','Nyr','Cal','Oph','Zyr','Mor','Ept','Ul'],suf=['os','is','ar','en','um','ora','ia','ex','yx','ane']
  const count=3+(hash(s.seed,0x99f1)<.5?1:0)+(hash(s.seed,0x99f2)<.25?1:0)
  const used=new Set()
  for(let k=0;k<count;k++){
    const st=starTypes[Math.floor(hash(s.seed,0x7100+k)*starTypes.length)]
    let name=pre[Math.floor(hash(s.seed,0x7200+k)*pre.length)]+suf[Math.floor(hash(s.seed,0x7300+k)*suf.length)]
    if(used.has(name))name+='-'+['B','C','D','E'][k%4];used.add(name)
    name+=' '+(20+Math.floor(hash(s.seed,0x7400+k)*79))
    const ly=+(3.2+hash(s.seed,0x7500+k)*11.5).toFixed(1)
    const ang=(k/count)*Math.PI*2+hash(s.seed,0x7600+k)*.9
    const planets=[]
    const np=3+(hash(s.seed,0x7650+k)<.4?1:0)
    for(let j=0;j<np;j++){
      const pName=name.split(' ')[0]+'-'+['I','II','III','IV'][j]
      const kind=PLANET_CLASSES[Math.floor(hash(s.seed,0x7700+k*11+j)*PLANET_CLASSES.length)]
      const moons=Math.floor(hash(s.seed,0x7900+k*5+j)*5)
      planets.push({name:pName,kind,a:+(0.6+j*2.4+hash(s.seed,0x7800+k*7+j)*1.8).toFixed(2),moons,moonTypes:moonTypesFor(s.seed^0x5eed,k*10+j,moons)})
    }
    const feature=Math.floor(hash(s.seed,0x7a00+k)*FEATURES.length)
    s.neighbors.push({name,starType:st[0],starColor:st[2],ly,angle:ang,planets,feature,yield:3+Math.floor(hash(s.seed,0x7b00+k)*4),control:-1,garrison:[0,0],arrive:[[],[]],contested:false,derelict:feature===2})
  }
  tell(s,'FTL THRESHOLD CROSSED! Warp lanes opened to '+s.neighbors.map(n=>n.name+' ('+n.ly+' ly)').join(', ')+' — the war can now spread across '+(count+1)+' star systems.')
}

// The neighboring systems, once a cycle: fleets arrive, uncontested systems change hands, contested ones are fought over.
function claim(s,nb,holder){
  const prev=nb.control,c=s.civs[holder]
  nb.control=holder;c.systems=(c.systems||0)+1
  c.max+=10;c.hp=Math.min(c.max,c.hp+10)   // settlers under another sun: the people are harder to end
  if(nb.derelict){nb.derelict=false;c.ships+=3}
  if(prev>=0&&prev!==holder){
    const o=s.civs[prev];o.systems=Math.max(0,(o.systems||0)-1)
    o.max=Math.max(80,o.max-8);o.hp=Math.max(0,o.hp-10)
    for(const p of nb.planets)if(p.colony===prev){delete p.colony;o.colonies=Math.max(0,(o.colonies||0)-1)}
  }
  s.lastFtl={by:holder,from:prev,t:s.t,kind:prev>=0&&prev!==holder?'siege':'claim',system:nb.name}
  tell(s,prev>=0&&prev!==holder?c.name+' seized '+nb.name+' from '+s.civs[prev].name+'. Their colonists are scattered.':c.name+' claimed '+nb.name+' ('+nb.starType+', '+FEATURES[nb.feature][0]+').')
}
function fleetStrength(s,side,n,nb){
  const f=designFleet(s,side),avg=f.classes.reduce((a,x)=>a+x.rating,0)/Math.max(1,f.classes.length)
  const D=DOCTRINES[s.civs[side].doctrine]||{}
  return n*avg*(nb.control===side?(nb.feature===3?1.35:1.15):1)*(D.fleet>1.4?1.08:1)
}
function theatre(s){
  if(!s.neighbors?.length)return
  let reserved=s.serendipity<.15
  for(const nb of s.neighbors){
    for(const side of [0,1]){
      const due=nb.arrive[side].filter(a=>a.t<=s.t);nb.arrive[side]=nb.arrive[side].filter(a=>a.t>s.t)
      for(const a of due)nb.garrison[side]+=a.n
    }
    const [g0,g1]=nb.garrison
    nb.contested=g0>0&&g1>0
    if(nb.contested&&!reserved&&s.ftlWar){reserved=true;continue}   // the first contested system is the player's battle this cycle
    if(nb.contested){
      // fought out between cycles; the player commands the big clashes as battle events
      const p0=fleetStrength(s,0,g0,nb),p1=fleetStrength(s,1,g1,nb),r=p0/(p0+p1)
      const j=.85+roll(s)*.3
      nb.garrison[0]=Math.max(0,g0-Math.ceil(g0*(1-r)*.7*j));nb.garrison[1]=Math.max(0,g1-Math.ceil(g1*r*.7*(2-j)))
      tell(s,'Interstellar clash at '+nb.name+' • '+s.civs[0].name+' '+g0+'→'+nb.garrison[0]+' ships, '+s.civs[1].name+' '+g1+'→'+nb.garrison[1]+'.')
      for(const side of [0,1]){
        const was=side?g1:g0
        if(nb.garrison[side]===0&&was>=3&&roll(s)<.5){
          const esc=Math.max(1,Math.floor(was*.25)),refuge=s.neighbors.find(x=>x!==nb&&x.control===side)
          s.regroup=s.regroup||[];s.regroup.push({side,n:esc,t:s.next+s.step,where:refuge?refuge.name:null,from:'the clash at '+nb.name})
        }
      }
      nb.contested=nb.garrison[0]>0&&nb.garrison[1]>0
    }
    if(!nb.contested){const h=nb.garrison[0]?0:nb.garrison[1]?1:-1;if(h>=0&&h!==nb.control)claim(s,nb,h)}
  }
}

function cycle(s,auto){
  s.turn++
  s.next+=s.step
  if(s.truceUntil&&s.truceUntil<=s.t&&!s.truceTold){s.truceTold=1;tell(s,'The truce has ended.')}
  if(s.truceUntil>s.t)s.truceTold=0
  for(const [i,c] of s.civs.entries()){
    const held=s.neighbors.filter(nb=>nb.control===i)
    const sysOre=held.reduce((a,nb)=>a+nb.yield+(nb.feature===1?2:0)+(nb.feature===6?3:0),0)
    c.ore=Math.min(160,c.ore+11+3*c.mines+4*(c.colonies||0)+(c.focus===0?5:0)+(hasBase(c,'ark')?2:0)+Math.min(3,c.moonOre||0)+sysOre)
    c.xp+=math.cr_tech_rate(s.serendipity,c.focus===1?1:0)+Math.min(.5,c.moonXp||0)
    if(held.some(nb=>nb.feature===4)&&s.turn%3===0)c.scans++
    if(c.xp>=3&&c.tech<s.maxTech){
      c.xp-=3;c.tech++;tell(s,c.name+' developed '+advances[c.tech]+'.')
    }
    if(!c.ftl&&c.tech>=6&&s.serendipity>=.72){   // v0.55: FTL at tech 6, so the war between stars has room to happen
      c.ftl=true
      if(!s.ftlUnlocked)unlockFtlSystems(s)
      tell(s,c.name+' can now cross between stars.')
      if(s.civs.every(k=>k.ftl)&&!s.ftlWar){s.ftlWar=true;s.lastFtl={by:i,from:-1,t:s.t,kind:'war'};tell(s,'Both worlds hold FTL. The war between stars begins: claim suns, garrison them, take theirs.')}
    }
    if(s.serendipity>=.15&&c.tech>=3)c.ships+=c.focus===3?2:1
    if(hasBase(c,'yard')){if(s.serendipity>=.15&&c.tech>=3)c.ships++;else c.hp=Math.min(c.max,c.hp+2)}
    if(c.focus===2&&s.turn%2===0)c.shield=Math.min(5,c.shield+1)
    growColonies(s,i)
    exileCycle(s,i)
    if(i||auto)govern(s,i)
  }
  theatre(s)
  regroupCycle(s)
  strayCycle(s,tell)   // v0.58: maybe one wandering comet turns inward
  // v0.59: an unannounced near miss, and the sixteen fortunes (weighted toward whoever is behind)
  const ug=unannounced(s)
  if(ug){tell(s,'Unannounced: a wanderer nobody saw coming skimmed '+s.civs[ug.side].name+' by '+ug.km.toLocaleString('en-US')+' km!');if(ug.side===0&&!s.event)s.event={kind:'graze',g:ug};else if(ug.side===1)aiGraze(s,ug,{tell,transitYears})}
  for(const i of [0,1]){
    const fv=fortuneCycle(s,i)
    if(!fv)continue
    tell(s,(i?s.civs[1].name+' • ':'Fortune • ')+fv.name+'. '+fv.line)
    if(i===0&&!s.event)s.event={kind:'fortune',...fv}
  }
  eggCycle(s,tell)   // v0.59: the campaign's oddities (live/src/eggs.js)
}

function finish(s){
  if(s.result)return   // v0.58: once decided, never re-decided (a stray's cutscene may still be showing)
  const [a,b]=s.civs
  for(const [i,c] of s.civs.entries()){
    if(c.extinct){c.hp=0;c.exile=null;continue}   // v0.58: an extinction-level stray ends a faction outright
    if(c.exile)c.hp=0
    if(c.exile?.lost){c.exile=null;c.hp=0;tell(s,c.name+' has lost its last colony.')}
    else if(c.hp<=0&&!c.exile&&s.turn<38)exile(s,i)
  }
  const down=c=>c.hp<=0&&!c.exile
  if(down(a)||down(b)||s.turn>=38){
    const score=c=>c.extinct?-99:c.exile?-1+colonyPop(s,s.civs.indexOf(c))/10:c.hp
    s.result=score(a)===score(b)?'Ceasefire':score(a)>score(b)?'Victory':'Defeat'
    if(s.event?.kind!=='stray')s.event=null   // an extinction is seen before the end
    const gone=s.civs.find(c=>c.extinct)
    if(gone){s.ending='extinction';tell(s,'Extinction • '+gone.name+(gone.extinct.kind==='split'?' was split in half':' died as the dinosaurs died')+' by a comet that belonged to no one.')}
    tell(s,s.result+' • the long winter ends.')
  }
}

function impact(s,f){
  s.flight.splice(s.flight.indexOf(f),1)
  const c=s.civs[1-f.side],source=s.civs[f.side]
  if(f.kind==='missile'){
    const tk=f.targetKind||'home'
    const pdStop=tk==='pd'?Math.floor((c.pd||0)*1.5):(c.pd||0)*3
    const block=tk==='home'?Math.min(1,c.shield):0
    const raw=18+f.force-pdStop-block*5
    const hit=Math.max(0,raw)
    if(block)c.shield-=block
    s.hits++
    if(tk==='mines'&&c.mines>0&&hit>4){
      const lost=Math.min(c.mines,hit>18?2:1)
      c.mines-=lost
      s.lastImpact={target:c.name+' ore mines',side:1-f.side,hit:lost,kind:'missile',t:s.t}
      tell(s,'Nuclear salvo struck '+c.name+' asteroid mines • '+lost+' outpost'+(lost>1?'s':'')+' destroyed!')
    }else if(tk==='pd'&&(c.pd||0)>0&&hit>4){
      const lost=Math.min(c.pd,hit>18?2:1)
      c.pd-=lost
      s.lastImpact={target:c.name+' starbase PD',side:1-f.side,hit:lost,kind:'missile',t:s.t}
      tell(s,'Nuclear salvo crippled '+c.name+' close-orbit starbases • −'+lost+' PD.')
    }else if(tk==='colony'&&(c.colonies||0)>0&&hit>6){
      const host=colonySites(s,1-f.side).sort((x,y)=>(y.pop||0)-(x.pop||0))[0]
      if(host){delete host.colony;delete host.pop}
      c.colonies=Math.max(0,(c.colonies||0)-1)
      c.hp=Math.max(0,c.hp-Math.round(hit*.55))
      s.lastImpact={target:(host?host.name:'colony'),side:1-f.side,hit:Math.round(hit*.55),kind:'missile',t:s.t}
      tell(s,'Nuclear strike devastated '+c.name+'\'s colony on '+(host?host.name:'outer moon')+'!')
    }else{
      if(c.exile)strikeExile(s,c,1-f.side,hit);else c.hp=Math.max(0,c.hp-hit)
      s.lastImpact={target:c.name,side:1-f.side,hit,kind:'missile',t:s.t}
      tell(s,hit>0?'Nuclear missile struck '+c.name+' for '+hit+(pdStop?' ('+pdStop+' intercepted by orbital PD).':'.'):c.name+' close-orbit PD destroyed an inbound nuclear missile!')
    }
    finish(s)
    return
  }
  // v0.59 REVERSALS: a comet can miss narrowly, and the world it missed may seize it and throw it back
  if(f.miss||hash(s.seed,0x6a40+f.start*7+f.end*13+(f.reversal||0)*101)<missChance(s,f)){
    const struck=1-f.side
    const g=makeGraze(s,struck,{cls:f.cls,type:f.type,force:f.force,source:f.deflectedBy===struck?'deflected':(f.side?'rival':'ours'),reversals:f.reversal||0})
    tell(s,payloads[f.type][0]+(f.deflectedBy===struck?', knocked aside,':'')+' missed '+c.name+' by '+g.km.toLocaleString('en-US')+' km!')
    if(struck===0)s.event={kind:'graze',g}
    else aiGraze(s,g,{tell,transitYears})
    finish(s);return
  }
  const bonus=c.weak===f.type?8:c.resist===f.type?-7:0
  const block=f.type===3?0:Math.min(f.frag?1:2,c.shield)
  const pdChip=Math.round((c.pd||0)*2*(f.frag?1.5:1))
  const driver=hasBase(source,'driver')?3:0,mirror=hasBase(c,'mirror')?3:0
  let hit=Math.max(4,payloads[f.type][3]+bonus+f.force-6*block-pdChip+driver-mirror)
  if(f.frag)hit=Math.round(hit*1.25)
  if(f.fractured)hit=Math.max(3,Math.round(hit*.5))
  if(c.exile)strikeExile(s,c,1-f.side,hit);else c.hp=Math.max(0,c.hp-hit)
  c.shield-=block
  let phageMutated=null
  if(f.type===1){
    source.hp=Math.min(source.max,source.hp+6)
    c.phage=(c.phage||0)+1
    c.phageTraits=c.phageTraits||[]
    const tr=phageMutations[(c.phage-1+Math.floor(roll(s)*2))%phageMutations.length]
    const pickTr=c.phageTraits.includes(tr[0])?phageMutations[(c.phage-1)%phageMutations.length]:tr
    c.phageTraits.push(pickTr[0])
    if(c.phage>=2){c.max=Math.max(80,c.max-4);c.hp=Math.min(c.max,c.hp)}
    phageMutated={name:pickTr[0],desc:pickTr[1],count:c.phage}
  }
  if(f.type===2&&hit>12)c.mines=Math.max(0,c.mines-1)
  if(f.frag&&hit>14&&c.mines>0)c.mines--
  if(f.type===3){source.scans++;if(!f.side)s.scanUntil=s.t+s.step*4}
  s.hits++
  s.lastImpact={target:c.name,side:1-f.side,hit,kind:'comet',payload:payloads[f.type][0],phageMutated,t:s.t,strat:f.strat||null}
  const draw=[]
  while(draw.length<3){const id=Math.floor(roll(s)*cards.length);if(!draw.includes(id))draw.push(id)}
  s.event={kind:'impact',target:c.name,f,hit,block,bonus,pdChip,phageMutated,draw,driver,mirror}
  tell(s,phageMutated
    ?`Bloom bio-phage struck ${c.name} for ${hit} & MUTATED native life → ${phageMutated.name} (strain ×${phageMutated.count})!`
    :payloads[f.type][0]+' struck '+c.name+' for '+hit+(f.fractured?' (fractured).':f.frag?' (fragment shower).':'.'))
  finish(s)
}

// The rival's formation follows its doctrine: a preferred formation, or (machines) the counter to the one we used last.
function rivalFormation(s){
  const D=DOCTRINES[s.civs[1].doctrine]||{form:-1,bias:0}
  const a=roll(s),b=roll(s),h=s.formHist||[]
  if(h.length>=2&&h[h.length-1]===h[h.length-2]&&b<.55)return (h[h.length-1]+1)%3
  if(D.form===-1&&s.lastForm>=0&&a<D.bias)return (s.lastForm+1)%3
  if(D.form>=0&&a<D.bias)return D.form
  return Math.floor(b*3)
}

// Event boundaries are exact, even when a frame spans millennia.
export function advance(s,years,auto=true){
  const goal=s.t+years
  while(!s.event&&!s.result&&s.t<goal){
    const f=s.flight.reduce((p,q)=>!p||p.end>q.end?q:p,null)
    const st=(s.strays||[]).reduce((p,q)=>!p||p.end>q.end?q:p,null)   // v0.58: stray comets arrive on their own clock
    const w=s.quiet?null:s.flight.reduce((p,q)=>q.kind!=='missile'&&q.near>=s.t&&!q.shown&&(!p||p.near>q.near)?q:p,null)
    s.t=Math.min(goal,s.next,f?.end??Infinity,w?.near??Infinity,st?.end??Infinity)
    if(s.t===s.next)cycle(s,auto)
    if(s.t===f?.end&&!s.event)impact(s,f)   // v0.59: an event from this cycle is shown first; the impact follows
    if(!s.event&&!s.result&&st&&s.t===st.end){const ev=strayImpact(s,st,{tell,strikeExile,colonySites,graze:(side,o)=>{const g=makeGraze(s,side,o);if(side===0)return {kind:'graze',g};aiGraze(s,g,{tell,transitYears});return null}});if(ev)s.event=ev;finish(s)}
    if(!s.event&&!s.result&&s.t===w?.near){
      w.shown=1
      const level=wake(s,w),awake=level>.25,stir=level>.06,inert=byId(w.cls).look.gain<.2
      s.event={kind:'near',f:w,awake,stir,inert,target:s.civs[1].name}
      tell(s,payloads[w.type][0]+' is one year from '+s.civs[1].name+(awake?' • coma and tails awake.':inert?' • '+byId(w.cls).name+', barely outgassing.':stir?' • distant ices stirring.':' • still a quiet nucleus.'))
    }
    const contested=s.ftlWar?s.neighbors.findIndex(nb=>nb.garrison[0]>0&&nb.garrison[1]>0):-1
    const due=s.serendipity>=.15&&s.turn>=B0&&(s.turn-B0)%BK===0&&s.civs.some(c=>c.ships)
    if(!s.event&&!s.result&&s.lastBattle!==s.turn&&(due||contested>=0)){
      s.lastBattle=s.turn
      const enemy=rivalFormation(s),trust=s.civs[0].scans>=3?TRUST:TRUST-.15
      const fleets=[designFleet(s,0),designFleet(s,1)]
      const hasStarbase=(s.civs[0].pd||0)>=1||(s.civs[1].pd||0)>=1
      const venuePool=hasStarbase?['starbase','orbit','deep_space']:['orbit','deep_space','starbase']
      const venue=contested>=0?'deep_space':venuePool[(Math.floor((s.turn-B0)/BK)+(s.seed&3))%venuePool.length]
      const ftlSystem=contested>=0?s.neighbors[contested]:s.ftlUnlocked&&s.neighbors.length&&venue==='deep_space'?s.neighbors[s.turn%s.neighbors.length]:null
      const arenaPlanet=ftlSystem?ftlSystem.planets[0]:(venue==='starbase'?s.planets.find(p=>p.side===1)||s.planets[2]:s.planets[(s.turn)%s.planets.length])
      if(contested>=0)s.lastTheatreBattle=s.turn
      s.event={kind:'battle',enemy,round:s.turn,seen:surveyed(s)?(roll(s)<trust?enemy:(enemy+1+Math.floor(roll(s)*2))%3):-1,trust,fleets,venue,arenaPlanet,ftlSystem,theatre:contested,garrison:contested>=0?[...s.neighbors[contested].garrison]:null}
    }
    finish(s)
  }
}

export function decide(s,k){
  const e=s.event
  if(!e||k<0||k>2)return false
  const [a,b]=s.civs
  if(e.kind==='near'){if(k===1)s.quiet=1}
  else if(e.kind==='stray'){}   // v0.58: a stray comet's cutscene; its effects were applied as it struck
  else if(e.kind==='graze'){resolveGraze(s,e.g,k===0,{tell,transitYears})}   // v0.59: 0 seize it, 1 let it pass
  else if(e.kind==='fortune'){}
  else if(e.kind==='impact'){
    for(const [c,id] of [[a,e.draw[k]],[b,draft(b,e.draw)]]){
      cards[id][3](c);c.deck.push(id)
      if(c.tech>s.maxTech)c.tech=s.maxTech
    }
    tell(s,'Adapted • '+cards[e.draw[k]][0]+'.')
  }else{
    const nb=e.theatre>=0?s.neighbors[e.theatre]:null
    const saved=[a.ships,b.ships]
    if(nb){a.ships=nb.garrison[0];b.ships=nb.garrison[1]}
    const report=resolveAutoBattle(s,k,e.enemy,(s.seed^Math.imul(s.turn+1,2654435761))>>>0)
    report.place=nb?nb.name:'the Battle of '+(e.arenaPlanet?.name||'the deep')
    report.outcome=applyOutcome(s,report,battleOutcome(s,report,e),[a.ships,b.ships],nb)
    if(report.outcome.id!=='decisive')report.summary+=' • '+report.outcome.name+(report.outcome.escaped.some(Boolean)?' ('+Math.max(...report.outcome.escaped)+(Math.max(...report.outcome.escaped)===1?' ship':' ships')+' escaped to regroup)':'')
    s.lastBattleReport=report
    s.lastForm=k;s.formHist=[...(s.formHist||[]).slice(-3),k]
    if(nb){
      nb.garrison=[report.survivors[0],report.survivors[1]]
      if(report.winner>=0)nb.garrison[1-report.winner]=0
      a.ships=saved[0];b.ships=saved[1]
      report.theatre=nb.name
      if(report.winner>=0){
        const loser=s.civs[1-report.winner],winCiv=s.civs[report.winner]
        loser.hp=Math.max(0,loser.hp-Math.round(report.hullDamage*.5))
        winCiv.battlesWon=(winCiv.battlesWon||0)+1;loser.battlesLost=(loser.battlesLost||0)+1
      }
      nb.contested=nb.garrison[0]>0&&nb.garrison[1]>0
      if(!nb.contested){const h=nb.garrison[0]?0:nb.garrison[1]?1:-1;if(h>=0&&h!==nb.control)claim(s,nb,h)}
    }else{
      if(report.winner>=0){
        const loser=s.civs[1-report.winner],winCiv=s.civs[report.winner]
        if(loser.exile)strikeExile(s,loser,1-report.winner,report.hullDamage);else loser.hp=Math.max(0,loser.hp-report.hullDamage)
        winCiv.battlesWon=(winCiv.battlesWon||0)+1
        loser.battlesLost=(loser.battlesLost||0)+1
      }
      a.ships=report.survivors[0];b.ships=report.survivors[1]
    }
    const bq=e.venue==='starbase'?pickStarbaseQuote(s.seed,s.turn*29):pickCaptainQuote(s.seed,s.turn*29,report.winner===0?'victory':'defiant')
    report.quote=bq
    tell(s,(nb?'Battle of '+nb.name+' • ':'')+formations[k]+' vs '+formations[e.enemy]+' • '+report.summary+' • "'+bq.text+'" '+bq.cite)
  }
  s.event=null;finish(s);return true
}

export function draft(c,draw){
  let best=draw[0],top=-1e9
  for(const id of draw){
    const x=structuredClone(c);cards[id][3](x)
    const low=c.hp<c.max*.5
    const v=2.4*(x.power-c.power)+(low?1.1:.35)*(x.hp-c.hp)+.45*(x.max-c.max)+3.5*(x.shield-c.shield)+(c.tech>=3?1.6:.8)*(x.ships-c.ships)+5*(x.mines-c.mines)+.12*(x.ore-c.ore)+4*(x.tech-c.tech)+(c.scans<3?2:.3)*(x.scans-c.scans)
    if(v>top){top=v;best=id}
  }
  return best
}

export function selfCheck(){
  const s=create(171)
  const start=s.civs[0].ore,startMax=s.civs[0].max
  order(s,'launch');advance(s,20000)
  const near=s.event?.kind==='near'&&s.t===s.flight[0].end-1
  decide(s,0);advance(s,20000)
  const hit=near&&s.civs[1].hp<startMax&&s.event?.kind==='impact'
  decide(s,1)
  // Verify serendipity continuum endpoints (0 -> pure comet cap 2, high -> warp cap 8)
  const lowOk=math.cr_max_tech(0.05)===2&&math.cr_hull_cap(0.0)===200
  const highOk=math.cr_max_tech(0.95)===8&&math.cr_hull_cap(1.0)===340
  const bodyOk=s.civs.every(c=>CLADES[c.clade]&&DOCTRINES[c.doctrine])&&s.planets.every(p=>Array.isArray(p.moonTypes))
  const firstDraft=s.civs[0].deck.length===1
  // The governor preserves the command reserve and invests a surplus.
  const held=s.civs[0].ore>=24&&s.civs[0].mines===0
  const rich=create(171);rich.civs[0].ore=125;advance(rich,rich.step)
  return hit&&lowOk&&highOk&&bodyOk&&firstDraft&&start===50&&held&&rich.civs[0].mines>0&&rich.civs[0].ore>=24
}
