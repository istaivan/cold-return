// Optional integration. Pass actual public orbital fields and a flight record.
import {byId} from './catalog.js'
// r = a(1 - e cos E). Bisection stays bounded even for nearly parabolic paths.
export function distanceAt(inner, outer, side, fraction) {
  if (!(outer>inner && inner>0 && Number.isFinite(fraction))) throw Error('Bad transit geometry')
  const e=(outer-inner)/(outer+inner)
  const a=(inner+outer)/2
  const f=Math.max(0,Math.min(1,fraction))
  const mean=Math.PI*(side===0?1-f:f)
  let lo=0,hi=Math.PI
  for(let i=0;i<45;i++){
    const E=(lo+hi)/2
    if(E-e*Math.sin(E)<mean)lo=E
    else hi=E
  }
  return a*(1-e*Math.cos((hi+lo)/2))
}

// Forecast by distance so a century-long cold coast does not hide the last few AU.
export function mountFlight(host,s,flight,folder) {
  const {inner,outer,hz}=s
  const current=distanceAt(inner,outer,flight.side,(s.t-flight.start)/(flight.end-flight.start))
  host.innerHTML='<canvas width="1280" height="560" aria-label="Comet activity forecast" style="width:100%;max-width:880px;display:block;margin:auto;border-radius:4px"></canvas>'+
    '<div class="row" style="margin-top:10px"><small>Near</small><input aria-label="Forecast distance" style="flex:1" type="range" min="0" max="1000" step="1"><small>Far</small><button type="button">Now</button></div>'+
    '<div class="sub" style="margin-top:6px"></div>'
  const slider=host.querySelector('input'), output=host.querySelector('.sub')
  const view=window.CometView(host.querySelector('canvas'),folder)
  let time=0, raf=0, disposed=false, ready=false, last=0, radius=current
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const kind=byId(flight.cls)
  const draw=()=>{if(ready&&!disposed)view.draw(time,radius/hz,true,'STARWARD',kind.look)}
  function update(r,now=false){
    radius=r
    if(now)slider.value=1000*Math.log(r/inner)/Math.log(outer/inner)
    const flux=(hz/r)**2
    output.textContent=(now?'Current estimate':'Forecast')+'  •  '+r.toFixed(2)+' AU  •  '+flux.toPrecision(3)+' × Earth flux  •  '+
      (r/hz>3?'Distant ice can release volatile gases such as CO.':'Escaping gas lifts dust as exposed ice sublimates.')
    draw()
  }
  slider.oninput=()=>update(inner*(outer/inner)**(+slider.value/1000))
  host.querySelector('button').onclick=event=>{event.stopPropagation();update(current,true)}
  update(current,true)
  function tick(ms){
    if(disposed||!host.isConnected)return
    if(ms-last>=33){ time+=Math.min(.08,(ms-last)/1000);last=ms;draw() }
    raf=requestAnimationFrame(tick)
  }
  view.ready.then(()=>{
    if(disposed)return
    ready=true
    draw()
    if(!reduced)raf=requestAnimationFrame(tick)
  }).catch(()=>{if(!disposed)output.textContent='Comet images unavailable. The campaign is paused.'})
  return ()=>{disposed=true;cancelAnimationFrame(raf);slider.oninput=null;host.querySelector('button').onclick=null}
}

export function selfCheck(){
  const near=1,far=120
  return Math.abs(distanceAt(near,far,0,0)-far)<1e-10 &&
    Math.abs(distanceAt(near,far,0,1)-near)<1e-10 &&
    distanceAt(near,far,0,.75)===distanceAt(near,far,1,.25) &&
    distanceAt(near,far,0,.5)>(near+far)*.5
}
