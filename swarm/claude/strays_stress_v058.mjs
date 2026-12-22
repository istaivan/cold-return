// claude • v0.58 stress: every system forced to the 60% flux cap, steady and idle pilots, thousands of campaigns.
// Fails on any exception, an unfinished campaign, an event the harness cannot clear, or a NaN in the civs.
import * as g from '../../live/src/sim.js'
const N=+process.argv[2]||3000
let strikes=0,ext=0,kinds={},endings=0,maxStrikes=0
for(let i=0;i<N;i++){
  const s=g.create((i*2654435761+99)>>>0);s.flux=.6
  if(i%2){g.order(s,'scan');g.order(s,'launch',s.civs[1].weak);g.order(s,'focus',1)}
  for(let j=0;j<900&&!s.result;j++){
    if(s.event?.kind==='battle')g.decide(s,1)
    else if(s.event)g.decide(s,0)
    else g.advance(s,1e6)
    if(i%2&&s.civs[0].tech>=3)g.order(s,'focus',3)
  }
  if(!s.result)throw Error('unfinished seed '+s.seed+' event '+s.event?.kind)
  for(const c of s.civs)for(const k of ['hp','max','ore','ships','mines','pd'])if(!Number.isFinite(c[k]??0))throw Error('NaN '+k+' seed '+s.seed)
  const L=s.strayLog||[];strikes+=s.strayCount||0;maxStrikes=Math.max(maxStrikes,s.strayCount||0)
  for(const x of L){kinds[x.kind]=(kinds[x.kind]||0)+1;if(x.ext)ext++}
  if(s.ending==='extinction')endings++
}
console.log('STRESS OK',N,'campaigns • strays',strikes,'• max in one campaign',maxStrikes,'• extinction strikes',ext,'• extinction endings',endings,'•',JSON.stringify(kinds))
