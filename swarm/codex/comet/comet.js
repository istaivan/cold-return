// Positive x points away from the Sun. The head is intentionally magnified.
window.CometView = function CometView(canvas, folder = 'assets/') {
  const ctx = canvas.getContext('2d')
  const images = {}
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
  function paint(img,x,y,w,h,alpha,angle=0,center=false) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha))
    ctx.drawImage(images[img],center?-w/2:0,-h/2,w,h)
    ctx.restore()
  }
  function point(x,y,r,alpha,color){
    ctx.fillStyle=color
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha))
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function draw(seconds,au,showLabels=true,direction='SUNWARD') {
    const {water,volatile}=activity(au)
    const active=.76*water+.24*volatile
    const t=seconds
    ctx.save()
    ctx.scale(canvas.width/1280,canvas.height/560)
    ctx.fillStyle='#030c19'
    ctx.fillRect(0,0,1280,560)
    for(const [x,y,r,a] of stars) point(x,y,.25+r*r*1.2,.18+.68*a,r>.94?'#f8d6ab':'#bbdcff')
    ctx.globalAlpha=1
    ctx.globalCompositeOperation='lighter'
    const sun=ctx.createRadialGradient(-110,94,0,-110,94,550)
    sun.addColorStop(0,'#ffa56c96');sun.addColorStop(.45,'#d5733d26');sun.addColorStop(1,'#fe805500')
    ctx.fillStyle=sun;ctx.globalAlpha=.35+.65*active;ctx.fillRect(0,0,600,560)
    ctx.translate(456,260)
    const length=570+500*active
    for(let k=0;k<6;k++){
      paint('plasma',-4,-12,length*(1.17-k*.053),410-k*44,active*.52,-.135+.009*k+.012*Math.sin(k*5+t*.63))
      paint('dust',-25,2,length*(1.09-k*.035),690-k*54,active*.45,.016*k+.015*Math.sin(t*.3+k))
    }
    for(const [start,speed,off,r] of particles){
      const u=(start+t*(.013+speed*.026))%1,x=u*length
      const y=off*(36+x*.245)+.052*x+166*u*u
      point(x,y,.35+r*1.4,active*(1-u)*(.25+.68*r),'#ffdb9f')
    }
    paint('coma',0,0,980,930,.90*active,0,true)
    paint('coma',0,0,630,590,.88*active,0,true)
    ctx.globalCompositeOperation='source-over'
    paint('nucleus',0,0,332,332,1,0,true)
    ctx.globalCompositeOperation='lighter'
    const vents=[[-76,-55,3.96,1],[-128,-5,3.33,.88],[-31,-68,4.29,.63],[65,-99,4.36,.42]]
    for(const [j,[x,y,angle,strength]] of vents.entries()){
      const gain=strength*active*(.61+.34*Math.cos(t*.85+j*1.43)+.05*Math.sin(t*3))
      const a=angle+.035*Math.sin(t*.66+j), len=150+gain*188
      paint('coma',x,y,65,65,gain,0,true)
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
        flag('02   COMA',198,448,335,367,'#9deef1')
        flag('03   ION TAIL',946,80,830,202,'#95cfff')
        flag('04   DUST TAIL',870,460,795,300,'#ffd397')
      }else flag('QUIET NUCLEUS',761,149,562,202,'#9deef1')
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
