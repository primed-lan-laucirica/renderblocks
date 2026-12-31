import { halo, type Pen } from './atom'

const tau=2*Math.PI
const hash=(i:number)=>{
  const s=Math.sin(i*22.77+1.18)*54321.265
  return s-Math.floor(s)
}
const colors=['#8469fa','#ee8668','#8ec5fe','#44dad3','#ae78eb','#ffc264','#61adff']

function planet(g:Pen,x:number,y:number,r:number,key:number) {
  const color=colors[Math.abs(key)%colors.length]
  g.save()
  g.translate(x,y)
  g.rotate((hash(key+21)-.5)*1.2)
  halo(g,0,0,r*1.58,color+'8c')
  const ring=key%3===1
  if(ring) {
    g.lineWidth=.11*r
    g.strokeStyle='#d2e1ff78'
    g.beginPath()
    g.ellipse(0,0,r*1.57,r*.34,0,Math.PI,tau)
    g.stroke()
  }
  const light=g.createRadialGradient(-r*.6,-r*.7,0,-r*.31,-r*.38,r*1.4)
  light.addColorStop(0,'#feeccc')
  light.addColorStop(.21,color)
  light.addColorStop(.6,'#3e468e')
  light.addColorStop(.92,'#151946')
  light.addColorStop(1,color)
  g.fillStyle=light
  g.beginPath()
  g.arc(0,0,r,0,tau)
  g.fill()
  g.save()
  g.clip()
  for(let i=0;i<12;i++) {
    const v=hash(i+key*43)
    g.lineWidth=(.01+v*.085)*r
    g.strokeStyle=i%2?'#2614541f':'#ffffff22'
    g.beginPath()
    g.ellipse(0,r*(i/6.5-1.25),r*1.17,r*.32,0,0,Math.PI)
    g.stroke()
  }
  g.restore()
  if(ring) {
    g.lineWidth=.11*r
    g.strokeStyle='#ffe8d498'
    g.beginPath()
    g.ellipse(0,0,r*1.57,r*.34,0,0,Math.PI)
    g.stroke()
  }
  g.restore()
}

// The stars, planets and ridges travel at different speeds. Anchor all
// three to the same number line so a sniff returns to the same place.
export function sky(g:Pen,w:number,h:number,d:number,time:number) {
  const bg=g.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,'#0a1238')
  bg.addColorStop(.52,'#192860')
  bg.addColorStop(.88,'#463589')
  bg.addColorStop(1,'#15285c')
  g.fillStyle=bg
  g.fillRect(0,0,w,h)
  halo(g,w*(.17+.16*Math.cos(.0006*d)),h*.69,h*.89,'#6840b580')
  halo(g,w*(.82+.18*Math.sin(.0005*d)),h*.48,h*.8,'#296dca66')
  for(let j=0;j<2;j++){
    const dx=d*(j?.105:.042), pitch=j?15:6
    for(let i=Math.floor(dx/pitch)-1;i<(w+dx)/pitch+1;i++) {
      const x=(i+hash(i))*pitch-dx,y=hash(i+485*j+409)*h*.92
      const r=(.45+.85*hash(i*8+88))*(j?1.31:.82)
      g.fillStyle=j?'#dbfbffb3':'#b4caff85'
      g.fillRect(x,y,r,r)
      if(j && i%6===1) {
        const s=(2.3+1.1*Math.sin(time*2.1+i))*r
        g.fillStyle='#cbffffb0'
        g.fillRect(x-s,y,s*2,1)
        g.fillRect(x,y-s*1.22,1,s*2.44)
      }
    }
  }
  const shift=d*.215, pitch=.68*w
  for(let i=Math.floor(shift/pitch)-1;i<(w+shift)/pitch+1;i++) {
    const x=pitch*(i+.21)-shift, y=h*(.18+.33*hash(54+i))
    if(x>-.32*w && x<w*1.32) planet(g,x,y,(.033+.122*hash(19+i))*Math.min(h,w*.8),i)
  }
  for(let j=0;j<3;j++){
    const dx=d*(.26+j*.16),pitch=h*(.036+.051*j)
    const top=h*(.754+.08*j)
    g.beginPath()
    g.moveTo(0,h)
    for(let i=Math.floor(dx/pitch)-1;i<=(w+dx)/pitch+1;i++) {
      g.lineTo(i*pitch-dx,top+h*(.056*Math.sin(i*.45)+.07*hash(i+100*j)))
    }
    g.lineTo(w,h)
    g.closePath()
    g.fillStyle=['#393686','#1c2860','#0d1d49'][j]
    g.fill()
  }
}
