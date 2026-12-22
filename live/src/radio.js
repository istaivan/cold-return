import {makeReel,readMidi} from './midi.js'
const music=Object.values(window.COLD_MUSIC_DB),midi=window.COLD_MIDI
let band=0,idx=[0,0],playing=false,vol=.33,error='',ctx
const audio=new Audio(), reel=makeReel({onEnded:()=>step(1),onError:fail})
const deck=document.querySelector('footer')
function fail(){error='Signal lost • skip track';playing=false;paint()}
function stop(){audio.pause();reel.stop();playing=false}
function track(){return (band?midi:music)[idx[band]]}
function play(){
  stop();error='';playing=true
  audio.volume=vol;reel.volume(vol,false)
  if(band){reel.open(track().file);reel.play()}
  else{audio.src=track().file+'.opus';audio.play().catch(e=>{if(e.name!=='AbortError')fail()})}
  paint()
}
function step(d){
  const n=band?midi.length:music.length
  idx[band]=(idx[band]+d+n)%n;play()
}
audio.onended=()=>step(1)
export const volume=()=>vol
export function start(){if(!playing&&!error)play()}
const cues={}
// Comet pack instrument cues (original, synthesized). They follow the volume slider, so a muted harness stays silent.
export function cue(name){
  if(!vol)return
  try{const a=cues[name]??=new Audio('comet/assets/'+name+'.wav');a.volume=Math.min(1,vol*.8);a.currentTime=0;a.play().catch(()=>{})}catch{}
}
export function blip(hz=430){
  if(!vol)return
  try{
    ctx??=new AudioContext()
    const g=ctx.createGain(),o=ctx.createOscillator()
    o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(hz*.36,ctx.currentTime+.23)
    g.gain.value=vol*.16;g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.32)
    o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.34)
  }catch{}
}
// Synthesized tabletop dice clatter: crisp metallic clinks for forged metal dice, snappy polymer ticks for resin/plastic,
// plus an offset rattle when the D4 tumbles alongside and a flourish on Natural 20 or Natural 1. Respects volume slider (silent when muted).
export function diceRoll(metal=0.5,hasD4=false,d20Face=10){
  if(!vol)return
  try{
    ctx??=new AudioContext()
    const now=ctx.currentTime
    const hit=(at,pitch,ring,amp)=>{
      const g=ctx.createGain(),o=ctx.createOscillator(),f=ctx.createBiquadFilter()
      o.type=metal>.5?'triangle':'square'
      o.frequency.setValueAtTime(pitch,at)
      o.frequency.exponentialRampToValueAtTime(pitch*(metal>.5?.82:.42),at+ring)
      f.type='bandpass';f.frequency.value=metal>.5?pitch*1.6:1650;f.Q.value=metal>.5?9:2.2
      g.gain.setValueAtTime(0.0001,at)
      g.gain.linearRampToValueAtTime(Math.min(.28,vol*amp),at+.004)
      g.gain.exponentialRampToValueAtTime(0.0001,at+ring)
      o.connect(f).connect(g).connect(ctx.destination)
      o.start(at);o.stop(at+ring+.02)
    }
    const bounces=[0,.12,.26,.43,.64,.89,1.12]
    bounces.forEach((dt,i)=>{
      const base=metal>.5?1180+i*110:620+i*65
      hit(now+dt,base+(i%2)*190,metal>.5?.14:.055,.32*(1-i*.1))
      if(hasD4&&i<5)hit(now+dt+.07,base*1.38,metal>.5?.11:.045,.24*(1-i*.12))
    })
    if(d20Face===20){
      [523.25,659.25,783.99,1046.5].forEach((hz,i)=>hit(now+1.26+i*.06,hz,.42,.22))
    }else if(d20Face===1){
      hit(now+1.26,165,.35,.26);hit(now+1.42,124,.45,.26)
    }
  }catch{}
}
function paint(){
  const t=track()
  deck.innerHTML='<button id="band" title="Change source">'+(band?'MIDI':'DPS')+' ⇄</button><button id="prev" aria-label="Previous track">◀</button><button id="sound" aria-label="Play or pause">'+(playing?'Ⅱ':'▶')+'</button><button id="skip" aria-label="Next track">▶</button><b class="note '+(playing?'on':'')+'">♪</b><div class="song"><small></small><div></div></div><nav></nav><input aria-label="Volume" type="range" min="0" max="1" step=".01" value="'+vol+'">'
  deck.querySelector('small').textContent=error||('0'+(idx[band]+1)).slice(-3)+' / '+(band?midi.length:music.length)+'   •   '+(band?t.composer:'DOUGLAS P. STOOTHOFF   /   '+t.release)
  deck.querySelector('.song div').textContent=t.title
  for(const [k,v] of Object.entries(t.urls||{source:t.source})){
    const a=document.createElement('a');a.href=v.replace('http:','https:');a.target='_blank';a.rel='noreferrer';a.textContent=k
    deck.querySelector('nav').append(a)
  }
  deck.querySelector('input').oninput=e=>{vol=+e.target.value;audio.volume=vol;reel.volume(vol,false)}
}
deck.onclick=e=>{
  switch(e.target.id){
    case 'band':band=1-band;play();break
    case 'prev':step(-1);break
    case 'skip':step(1);break
    case 'sound':
      if(playing){audio.pause();reel.pause();playing=false}
      else if(!error&&(band?reel.seconds:audio.src)){playing=true;band?reel.play():audio.play().catch(fail)}
      else play()
      paint()
  }
}
export async function selfCheck(){
  const p=readMidi(await (await fetch(midi[0].file)).arrayBuffer())
  return music.length>=100&&midi.length>=200&&p.notes.length>0&&!!audio.canPlayType('audio/ogg; codecs="opus"')
}
paint()
