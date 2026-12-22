// Positive x points away from the Sun. The head is intentionally magnified.
// v0.51: draw() takes a class look from live/comet/catalog.js (tints, tails, fragments, binary, outbursts, dark nuclei).
window.CometView = function CometView(canvas, folder = 'assets/') {
  const ctx = canvas.getContext('2d')
  const images = {}, tints = {}
  const ready = Promise.all(['nucleus','coma','dust','vent','plasma'].map(name => {
    const img = images[name] = new Image()
    img.src = folder + name + '.png'
    return img.decode()
  }))
  let seed=3421
  function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const stars=Array.from({length:1150},()=>[random()*1280,random()*560,random(),random()])
  const particles=Array.from({length:750},()=>[random(),random(),random()-.5,random()])
  // Smooth art controls only. Gas yield also depends on composition, illumination and heat transport.
  function activity(au) {
    const flux=1/(au*au)
    return {flux, water:1/(1+(au/2.55)**5), volatile:1/(1+(au/6)**3)}
  }
  // A recoloured copy of a texture, cached once per colour.
  function tinted(name,color,amount=.72){
    const key=name+color+amount,img=images[name]
    if(!img.naturalWidth)return img   // not decoded yet: draw the plain image, cache nothing
    if(!tints[key]){
      const c=document.createElement('canvas')
      c.width=img.naturalWidth;c.height=img.naturalHeight
      const x=c.getContext('2d');x.drawImage(img,0,0)
      x.globalCompositeOperation='source-atop';x.globalAlpha=amount;x.fillStyle=color;x.fillRect(0,0,c.width,c.height)
      tints[key]=c
    }
    return tints[key]
  }
  function paint(img,x,y,w,h,alpha,angle=0,center=false) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha))
    ctx.drawImage(typeof img==='string'?images[img]:img,center?-w/2:0,-h/2,w,h)
    ctx.restore()
  }
  function point(x,y,r,alpha,color){
    ctx.fillStyle=color
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha))
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function nucleus(x,y,size,look,t){
    const src=look.dark?tinted('nucleus','#07090c',look.dark):'nucleus'
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=1   // v0.52 fix: particles leave globalAlpha near 0, which hid quiet nuclei in v0.51
    if(look.elongated){ctx.rotate(.35+.08*Math.sin(t*.4));ctx.scale(1.75,.42)}
    ctx.drawImage(typeof src==='string'?images[src]:src,-size/2,-size/2,size,size)
    ctx.restore()
  }
  function draw(seconds,au,showLabels=true,direction='SUNWARD',look={}) {
    look={gain:1,dust:1,ion:1,coma:1,nucleus:1,...look}
    const {water,volatile}=activity(au)
    const t=seconds
    const burst=look.outburst?look.outburst*Math.max(0,Math.sin(t*.42))**10:0
    const active=Math.min(1.6,(.76*water+.24*volatile)*look.gain+burst*(.2+.5*volatile))
    ctx.save()
    ctx.scale(canvas.width/1280,canvas.height/560)
    ctx.fillStyle='#030c19'
    ctx.fillRect(0,0,1280,560)
    for(const [x,y,r,a] of stars) point(x,y,.25+r*r*1.2,.18+.68*a,r>.94?'#f8d6ab':'#bbdcff')
    ctx.globalAlpha=1
    ctx.globalCompositeOperation='lighter'
    const sun=ctx.createRadialGradient(-110,94,0,-110,94,550)
    sun.addColorStop(0,'#ffa56c96');sun.addColorStop(.45,'#d5733d26');sun.addColorStop(1,'#fe805500')
    ctx.fillStyle=sun;ctx.globalAlpha=.35+.65*Math.min(1,active);ctx.fillRect(0,0,600,560)
    ctx.translate(456,260)
    const length=570+500*Math.min(1.2,active)
    const plasma=look.ionTint?tinted('plasma',look.ionTint):'plasma', coma=look.tint?tinted('coma',look.tint,.6):'coma'
    for(let k=0;k<6;k++){
      if(look.ion)paint(plasma,-4,-12,length*(1.17-k*.053),410-k*44,active*.52*look.ion,-.135+.009*k+.012*Math.sin(k*5+t*.63))
      if(look.dust)paint('dust',-25,2,length*(1.09-k*.035),690-k*54,active*.45*look.dust,.016*k+.015*Math.sin(t*.3+k))
      if(look.sodium)paint(tinted('plasma','#ffd84a',.85),-4,-4,length*(1.05-k*.05),150-k*18,active*.34,-.06+.006*k)
    }
    if(look.antitail&&active>.05)for(let k=0;k<3;k++)paint('dust',8,6,-(420+120*active)*(1-k*.18),44-k*10,active*.5,.01*k)
    if(look.dust)for(const [start,speed,off,r] of particles){
      const u=(start+t*(.013+speed*.026))%1,x=u*length
      const y=off*(36+x*.245)+.052*x+166*u*u
      point(x,y,.35+r*1.4,active*look.dust*(1-u)*(.25+.68*r),'#ffdb9f')
    }
    if(look.sparkle)for(let k=0;k<160;k++){
      const [a,b,c,r]=particles[k],ang=a*6.283+t*.05*(b-.5),d=60+260*c*(1+.3*Math.sin(t+k))
      point(d*Math.cos(ang),d*Math.sin(ang),.6+r*1.4,active*.55*(.4+.6*Math.abs(Math.sin(t*2+k))),'#e9fbff')
    }
    const cs=look.coma*(1+1.8*burst)
    paint(coma,0,0,980*cs,930*cs,.90*Math.min(1,active),0,true)
    paint(coma,0,0,630*cs,590*cs,.88*Math.min(1,active),0,true)
    // Fragments trail down the tail, each with its own small coma.
    for(let k=1;k<(look.fragments||1);k++){
      const fx=120*k+18*Math.sin(t*.3+k),fy=22*k*Math.sin(k*1.7)+.06*120*k
      paint(coma,fx,fy,260/k**.3,250/k**.3,.75*Math.min(1,active),0,true)
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
    const size=332*look.nucleus
    nucleus(0,0,size,look,t)
    for(let k=1;k<(look.fragments||1);k++)nucleus(120*k+18*Math.sin(t*.3+k),22*k*Math.sin(k*1.7)+.06*120*k,size*(.42-.04*k),look,t+k)
    if(look.binary){const a=t*.35;nucleus(250*Math.cos(a),-90*Math.sin(a),size*.48,look,t+2)}
    ctx.globalCompositeOperation='lighter'
    const vents=[[-76,-55,3.96,1],[-128,-5,3.33,.88],[-31,-68,4.29,.63],[65,-99,4.36,.42]]
    for(const [j,[x0,y0,angle,strength]] of vents.entries()){
      const x=x0*look.nucleus,y=y0*look.nucleus
      const gain=strength*Math.min(1.3,active)*(.61+.34*Math.cos(t*.85+j*1.43)+.05*Math.sin(t*3))
      const a=angle+.035*Math.sin(t*.66+j), len=150+gain*188
      paint(coma,x,y,65,65,gain,0,true)
      for(let k=-2;k<=2;k++)paint('vent',x,y,len*(1-.06*k),97+14*k,.52*gain,a+k*.042)
      for(let k=0;k<96;k++){
        const [start,speed,off,r]=particles[96*j+k]
        const u=(start+t*(.10+.30*speed))%1, d=u*len, theta=a+off*.37
        point(x+d*Math.cos(theta),y+d*Math.sin(theta),.45+r*1.05,(1-u)*gain,'#e2fcff')
      }
    }
    ctx.restore()
    if(showLabels){
      ctx.save();ctx.scale(canvas.width/1280,canvas.height/560)
      ctx.font='bold 14px Consolas, monospace'
      function flag(label,x,y,px,py,color) {
        ctx.fillStyle=ctx.strokeStyle=color
        ctx.fillText(label,x,y)
        ctx.lineWidth=1
        ctx.beginPath();ctx.moveTo(x,y+10);ctx.lineTo(x+45,y+10);ctx.lineTo(px,py);ctx.globalAlpha=.65;ctx.stroke()
        point(px,py,2.6,.92,color);ctx.globalAlpha=1
      }
      ctx.fillStyle='#ffc58e';ctx.fillText('←  '+direction,38,47)
      if(active>.06){
        flag('01   DUST JETS',108,126,331,185,'#9deef1')
        flag('02   COMA',198,448,335,367,look.tint||'#9deef1')
        if(look.ion)flag('03   ION TAIL',946,80,830,202,look.ionTint||'#95cfff')
        if(look.dust)flag('04   DUST TAIL',870,460,795,300,'#ffd397')
        if(look.sodium)flag('05   SODIUM TAIL',1010,150,900,232,'#ffd84a')
        if(look.antitail)flag('05   ANTI-TAIL',70,330,200,268,'#ffd397')
        if(look.fragments>1)flag('06   FRAGMENTS',520,470,596,300,'#9deef1')
        if(burst>.3)flag('07   OUTBURST',560,72,520,150,'#ffe3a1')
      }else flag(look.gain<.2?(look.dark?'DARK NUCLEUS':'INERT NUCLEUS'):'QUIET NUCLEUS',761,149,562,202,'#9deef1')
      if(look.binary)flag('BINARY COMPANION',820,420,700,340,'#9deef1')
      ctx.restore()
    }
    return {checks:{lit:active>0,images:Object.values(images).every(i=>i.naturalWidth>0)}}
  }
  function selfCheck(){
    return activity(2).flux===.25 && activity(8).volatile>activity(8).water &&
      activity(1).water>activity(6).water && Object.values(images).every(i=>i.naturalWidth>0)
  }
  return {ready,draw,activity,selfCheck}
}
