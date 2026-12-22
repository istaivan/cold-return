// War Council voice bank: export live/speech/oration.js, render it with Polyasset `orate`, and install the clips.
// usage: node tools/orate.mjs [--render] [--install <rendered dir>]
//   --render   bank -> _out/orate-v<V>/bank via D:\DPS Polyasset UE5 Tool (SAPI + species chains + master + voiceprint)
//   --install  copies <dir>/<voice>/*.opus into live/speech/voice/ and writes live/speech/voices.js (durations and prints)
// Additive: installing adds or refreshes clips; it never deletes a voice file.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import * as oration from '../live/speech/oration.js'
const V=fs.readFileSync('VERSION','utf8').trim().replace('.','')
// One pack per voice in live/speech/voice/<voice>.pack: the clips concatenated, indexed by [offset, length] in voices.js.
let packIndex={}
function pack(voices){
  packIndex={}
  for(const v of Object.keys(voices)){
    const parts=[];let off=0;packIndex[v]={}
    for(const id of Object.keys(voices[v]).sort()){const b=fs.readFileSync('speech_src/voice/'+v+'/'+id+'.opus');packIndex[v][id]=[off,b.length];parts.push(b);off+=b.length}
    fs.writeFileSync('live/speech/voice/'+v+'.pack',Buffer.concat(parts))
  }
}
const work='_out/orate-v'+V, arg=process.argv
fs.mkdirSync(work,{recursive:true})
const bank=oration.bank()
fs.writeFileSync(work+'/bank.json',JSON.stringify(bank))
console.log('bank',bank.length,'lines',bank.reduce((a,b)=>a+b.voices.length,0),'clips ->',work+'/bank.json')
if(arg.includes('--render')){
  execFileSync('powershell',['-NoProfile','-ExecutionPolicy','Bypass','-File','D:/DPS Polyasset UE5 Tool/tools/polyasset.ps1','orate','bank',path.resolve(work,'bank.json'),'-o',path.resolve(work,'bank')],{stdio:'inherit'})
}
const i=arg.indexOf('--install'),src=i>0?arg[i+1]:(arg.includes('--render')?work+'/bank':null)
if(src){
  const man=JSON.parse(fs.readFileSync(path.join(src,'manifest.json'),'utf8'))
  // additive: merge into the installed bank, never drop voices or clips that this render did not touch
  let voices={},prints={}
  try{const old=await import('../live/speech/voices.js?'+Date.now());voices=structuredClone(old.voices||{});prints=structuredClone(old.prints||{})}catch{}
  let n=0
  for(const v of oration.VOICES){
    if(!man[v])continue
    fs.mkdirSync('speech_src/voice/'+v,{recursive:true});voices[v]??={}
    for(const [id,sec] of Object.entries(man[v])){fs.copyFileSync(path.join(src,v,id+'.opus'),'speech_src/voice/'+v+'/'+id+'.opus');voices[v][id]=sec;n++}
  }
  pack(voices)
  const missing=bank.flatMap(b=>b.voices.filter(v=>!voices[v]?.[b.id]).map(v=>v+'/'+b.id))
  fs.writeFileSync('live/speech/voices.js','// Written by tools/orate.mjs from Polyasset `orate`. Seconds per clip, plus each voice\'s measured print (voice-tag rule: neutral, alien).\n'+
    'export const voices='+JSON.stringify(voices)+'\nexport const packs='+JSON.stringify(packIndex)+'\nexport const prints='+JSON.stringify({...prints,...(man._prints||{})},null,1)+'\n')
  console.log('installed',n,'clips • missing',missing.length,missing.slice(0,8).join(' '))
}
