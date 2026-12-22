import assert from 'node:assert/strict'
import fs from 'node:fs'
import {catalogue,commit,nearest} from '../../live/watch/survey.js'
import * as g from '../../live/src/sim.js'
import '../../live/polyasset/doi.js'
const ice=decodeDOI(fs.readFileSync('live/watch/rime.doi'))
assert.equal(ice.rgba.length,256*128*4)
const load=async path=>(await WebAssembly.instantiate(fs.readFileSync('live/polyitch/pkg-'+path+'.wasm'))).instance.exports
assert(g.adopt(await load('clang/orbit_kernel'),await load('wat/signal'),await load('zig/serendipity_kernel')))
for(let i=0;i<256;i++){
  const s=g.create(i*109957),r=catalogue(s,g.math)
  assert.deepEqual(r,catalogue(s,g.twin))
  const good=nearest(r),bad=(good+1)%3
  assert.equal(r.filter(x=>x.drift<0).length,2)
  assert.equal(r[good].range,Math.min(...r.filter(x=>x.drift<0).map(x=>x.range)))
  const copy=structuredClone(s)
  assert(commit(copy,g.math,bad,'echo'));assert(!g.surveyed(copy));assert(!commit(copy,g.math,good,'echo'))
  copy.turn=5
  assert(commit(copy,g.math,nearest(catalogue(copy,g.math)),'echo'));assert(g.surveyed(copy))
  const initial=structuredClone(s)
  assert(commit(s,g.math,good,'tug'));assert.equal(s.rng,initial.rng)
  assert(g.order(s,'launch')&&g.order(initial,'launch'))
  assert(s.civs[0].ready<=initial.civs[0].ready&&s.flight[0].calibrated&&!s.civs[0].watchTug)
}
console.log('256 sky fields, exact astrometry, both rewards, misses, one-shot locks and DOI relief verified')
