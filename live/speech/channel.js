// Shared archive channel. The codecs and durations come from the same immutable records.
import {records} from './readings.js'
import {packs,voices} from './voices.js'
export const library=records.filter(q=>q.tag!=='graze'), replies=records.filter(q=>q.tag==='graze')
export const index={...packs,archive:Object.fromEntries(records.map(q=>[q.id,q.clip]))}
export const durations={...voices,archive:Object.fromEntries(records.map(q=>[q.id,q.clip[2]]))}
const files=new Map()
export function warm(v){
 if(!files.has(v))files.set(v,fetch('speech/voice/'+v+'.pack').then(r=>{
   if(!r.ok)throw Error('Missing speech pack '+v)
   return r.arrayBuffer()
 }).catch(e=>{files.delete(v);throw e}))
 return files.get(v)
}
export async function clip(v,id){
 const [offset,size]=index[v][id],raw=await warm(v)
 if(offset+size>raw.byteLength)throw Error('Short recording '+id)
 return URL.createObjectURL(new Blob([raw.slice(offset,offset+size)],{type:'audio/ogg'}))
}
export function player(volume){
 let audio,seq=0,url,finish
 const stop=()=>{seq++;if(audio){audio.pause();audio.onended=audio.onerror=null;audio.removeAttribute('src');audio.load();audio=null}
   if(url)URL.revokeObjectURL(url);url=null;finish?.();finish=null}
 async function play(v,id,gain=1){
   stop();const request=seq
   try{
     const src=await clip(v,id)
     if(request!==seq){URL.revokeObjectURL(src);return}
     url=src;audio=new Audio(src);audio.volume=Math.min(1,(volume?.()??.33)*1.55*gain)
     await new Promise(resolve=>{finish=resolve;audio.onended=audio.onerror=resolve;audio.play().catch(resolve)})
   }finally{if(request===seq)stop()}
 }
 return {play,stop}
}
export function cue(s,side=0,e=null,salt=0){
 const c=s.civs[side],k=(Math.imul(s.seed^Math.imul(s.turn+1,2137)^Math.imul(s.launches+salt,7919),2654435761)>>>0)
 const topics=c.exile?['exile','farewell']:c.hp<c.max*.34?['damage','loss','farewell']:
  !s.hits&&!e?['first','farewell','first']:e?.venue==='starbase'?['damage','cost','command']:
  e?.seen<0?['fog','command']:e?.venue==='deep_space'?['farewell','fog','time']:
  e?['first','command','cost']:c.ore<24?['stores','labor','time','cost']:
  s.turn>15?['loss','cost','time','farewell']:['fog','time','command','first','labor']
 const topic=topics[k%topics.length],pool=library.filter(q=>q.tag===topic)
 return pool[(k>>>8)%pool.length]
}
export function selfCheck(){
 return replies.length===6&&library.length>=100&&new Set(records.map(x=>x.id)).size===records.length&&
  records.every((q,i)=>q.clip[2]>.4&&q.clip[0]===(i?records[i-1].clip[0]+records[i-1].clip[1]:0))
}
