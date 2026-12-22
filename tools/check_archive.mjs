import assert from 'node:assert/strict'
import fs from 'node:fs'
import {records} from '../live/speech/readings.js'
import * as c from '../live/speech/channel.js'
import * as deck from '../live/fleet/address.js'
import * as speech from '../live/speech/oration.js'
import {create} from '../live/src/sim.js'
assert(c.selfCheck()&&deck.selfCheck())
const pack=fs.readFileSync('live/speech/voice/archive.pack'),found=new Set(),graze=new Set()
for(const q of records){
 const [i,n,d]=q.clip,b=pack.subarray(i,i+n)
 assert.deepEqual(b,fs.readFileSync('speech_src/archive/'+q.id.split('.')[1]+'.opus'))
 assert.equal(b.toString('ascii',0,4),'OggS');assert(b.includes('OpusHead'))
 assert(Math.abs(Number(b.readBigUInt64LE(b.lastIndexOf('OggS')+6))/48000-d)<.001)
}
for(let i=0;i<3000;i++){
 const s=create(i+1);s.launches=1;s.turn=(i*17+Math.floor(i/7))%38;s.hits=i%4;s.civs[0].ore=i%50;s.civs[0].exile=i%11===0;s.civs[0].hp=i%2?40:200
 const e={venue:['deep_space','orbit','starbase'][i%3],seen:i%4-1}
 const plan=deck.plan(s,e)
 if(plan.graze)graze.add(plan.graze.id)
 found.add(plan.quote.id)
 const speechPlan=speech.compose(s,{side:0,type:i%4,cls:'jupiter'},speech.PATTERNS[i%speech.PATTERNS.length])
 for(const b of speechPlan.beats){
   assert(c.index[b.voice||speechPlan.voice]?.[b.id],b.id)
   if(b.voice==='archive')found.add(b.id)
 }
}
assert.equal(graze.size,6);assert.equal(found.size,c.library.length)
console.log(found.size+' readings reached, six graze replies, 3000 speeches with complete audio and packed byte parity')
