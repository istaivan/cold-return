import * as g from '../live/src/sim.js'
import {readMidi} from '../live/src/midi.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const read=fs.readFileSync
if(process.argv[2]==='kernels'){
  const get=async path=>(await WebAssembly.instantiate(read('live/polyitch/pkg-'+path+'.wasm'))).instance.exports
  assert(g.adopt(await get('clang/orbit_kernel'),await get('wat/signal'),await get('zig/serendipity_kernel')))
  const src='ue5/Source/ColdReturn/Private/orbit_kernel.c'
  assert.deepEqual(read(src),read('tools/wasm/orbit_kernel.c'))
  execFileSync('gcc',['-O2','-ffp-contract=off','tools/native.c',src,'-o','_out/native.exe'])
  const data=execFileSync('_out/native.exe')
  for(let i=1;i<=100;i++)[g.math.cr_year(i,1.2),g.math.cr_coast(i,40,1.2),g.math.cr_speed(i,i*2,1.2)].forEach((v,k)=>assert.equal(data.readDoubleLE(((i-1)*3+k)*8),v))
  console.log('C, WAT and Zig 1,287 exact Wasm samples, UE source and 300 native doubles match')
}else if(process.argv[2]==='music'){
  global.window={};await import('../live/musicdb.js');await import('../live/mididb.js')
  const lib=Object.values(window.COLD_MUSIC_DB)
  for(const t of lib)assert(read('live/'+t.file+'.opus').subarray(0,90).includes('OpusHead'))
  for(const t of window.COLD_MIDI){
    const b=read('live/'+t.file);assert.equal(t.sha256,createHash('sha256').update(b).digest('hex'));assert(readMidi(b).notes.length)
  }
  assert(lib.length>=100&&window.COLD_MIDI.length>=200);console.log('100 Opus headers, 200 MIDI hashes and note streams')
}else{
  let win=0,battle=0
  for(let i=0;i<256;i++){
    const s=g.create(i*3421+7);g.order(s,'scan');g.order(s,'launch',s.civs[1].weak);g.order(s,'focus',1)
    const other=structuredClone(s)
    g.advance(s,50000);while(!other.event&&!other.result)g.advance(other,1)
    assert.deepEqual(s,other)
    for(let j=0;j<100&&!s.result;j++){
      if(s.event?.kind==='battle'){battle++;g.decide(s,s.event.seen>=0?(s.event.seen+1)%3:1)}
      else if(s.event?.kind==='impact')g.decide(s,Math.max(0,s.event.draw.indexOf(1)))
      else if(s.event)g.decide(s,0)
      if(s.civs[0].tech>=3)g.order(s,'focus',3)
      g.advance(s,50000)
    }
    assert(s.result);win+=s.result==='Victory'
  }
  // Balance band (v0.51): a steady pilot should usually win, a pilot who only presses Next contact should not.
  let idle=0
  for(let i=0;i<256;i++){
    const s=g.create(i*7703+11)
    for(let j=0;j<200&&!s.result;j++){if(s.event)g.decide(s,0);else g.advance(s,1e6)}
    idle+=s.result==='Victory'
  }
  assert(battle&&win>=256*.45&&win<=256*.92,'steady wins '+win);assert(idle<=256*.4,'idle wins '+idle)
  console.log('256 campaigns, '+win+' wins, '+battle+' battles, warp parity, idle governor '+idle+' wins')
}
