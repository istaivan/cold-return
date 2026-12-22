// The archive sample is fixed for a five-cycle observing window. Local seed only.
export const epoch=s=>Math.floor(s.turn/5)
export function catalogue(s,m){
  const k=epoch(s)
  let z=(s.seed^Math.imul(k+1,0x9e3779b1))>>>0
  const r=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)
  const receding=r()<.48?0:1
  const rows=[.85,1.24,1.7].map((factor,i)=>{
    const range=Math.round(s.cloud*(factor+.12*r()))
    const lon=r()*2*Math.PI, lat=Math.asin(r()*1.9-.95)
    const x=Math.cos(lon)*Math.cos(lat),y=Math.sin(lat),w=Math.sin(lon)*Math.cos(lat)
    const speed=m.cr_speed(range,range,s.mass)
    const inward=i!==receding
    const v=speed*(!inward?-1:1)*(.29+.35*r())
    const drift=m.radial(x*range,y*range,w*range,
      -x*v-Math.sin(lon)*speed*.78,-y*v,-w*v+Math.cos(lon)*speed*.78)
    return {range,lat,lon,drift,shift:m.parallax(range),xyz:[x,y,w],twist:r()*6}
  })
  for(let i=2;i>0;i--){const j=Math.floor(r()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}
  return rows
}
export function nearest(rows){
  return rows.reduce((j,a,i)=>a.drift<0&&(j<0||rows[j].shift<a.shift)?i:j,-1)
}
export function commit(s,m,index,reward){
  if(s.event||s.result||s.watch?.epoch===epoch(s)||![0,1,2].includes(index)||!['echo','tug'].includes(reward))return false
  const rows=catalogue(s,m),solution=nearest(rows)
  const ok=index===solution
  const report=s.watch={epoch:epoch(s),index,solution,ok,reward}
  if(ok){
    if(reward==='echo')s.scanUntil=Math.max(s.scanUntil,s.t+4*s.step)
    else s.civs[0].watchTug=true
  }
  report.line=ok?(reward==='echo'?'Calibrated the listening array • four cycles of intel.':'Tug clock calibrated • next launch reloads 30% sooner.'):'Wrong track • the window closed on '+('ABC'[solution])+'.'
  s.log.unshift([s.t,'Farwatch • '+report.line])
  s.log.length=Math.min(48,s.log.length)
  return true
}
