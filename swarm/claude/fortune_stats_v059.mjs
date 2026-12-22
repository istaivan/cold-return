// claude • v0.59 balance: steady and idle pilots (tools/check.mjs rules) over N seeds, with reversal and fortune counts.
import * as g from '../../live/src/sim.js'
const N=+process.argv[2]||1000
let win=0,idle=0,rev=0,fort=0,graze=0,miracle=0
for(let i=0;i<N;i++){
  const s=g.create((i*3421+7)>>>0);g.order(s,'scan');g.order(s,'launch',s.civs[1].weak);g.order(s,'focus',1);g.advance(s,50000)
  for(let j=0;j<400&&!s.result;j++){if(s.event?.kind==='battle')g.decide(s,s.event.seen>=0?(s.event.seen+1)%3:1);else if(s.event?.kind==='impact')g.decide(s,Math.max(0,s.event.draw.indexOf(1)));else if(s.event)g.decide(s,0);if(s.civs[0].tech>=3)g.order(s,'focus',3);g.advance(s,50000)}
  win+=s.result==='Victory';rev+=s.reversals||0;fort+=s.fortunes||0;graze+=s.grazes||0;miracle+=s.civs.filter(c=>c.miracle).length
  const t=g.create((i*7703+11)>>>0);for(let j=0;j<600&&!t.result;j++){if(t.event)g.decide(t,0);else g.advance(t,1e6)}
  idle+=t.result==='Victory'
}
const p=x=>(100*x/N).toFixed(1)+'%'
console.log(`steady ${p(win)} idle ${p(idle)} • per steady campaign: near misses ${(graze/N).toFixed(2)}, reversals ${(rev/N).toFixed(2)}, fortunes ${(fort/N).toFixed(2)}, miracles ${(miracle/N).toFixed(3)}`)
