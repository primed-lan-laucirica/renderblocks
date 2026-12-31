import { smooth, type Layout, type Motion } from './journey'

type Pen = CanvasRenderingContext2D
const tau = 2*Math.PI
const noise = (i:number) => {
  const v = Math.sin(i*17.31+41.8)*43758.5453
  return v-Math.floor(v)
}

function oval(g:Pen,x:number,y:number,w:number,h:number,fill:string|CanvasGradient) {
  g.fillStyle=fill
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,tau)
  g.fill()
}

function poly(g:Pen,fill:string,...p:number[]) {
  g.fillStyle=fill
  g.beginPath()
  for(let i=0;i<p.length;i+=2) g.lineTo(p[i],p[i+1])
  g.closePath()
  g.fill()
}

function star(g:Pen,x:number,y:number,r:number,color:string) {
  poly(g,color,x,y-r,x+.23*r,y-.23*r,x+r,y,x+.23*r,y+.23*r,x,y+r,x-.23*r,y+.23*r,x-r,y,x-.23*r,y-.23*r)
}

// Objects are anchored to world coordinates. Only draw those passing the
// viewport, even after a jump to a very large step.
function layer(w:number,scroll:number,pitch:number,draw:(x:number,i:number)=>void) {
  for(let i=Math.floor(scroll/pitch)-2;i<=Math.ceil((scroll+w)/pitch)+2;i++) draw(i*pitch-scroll,i)
}

function scenery(g:Pen,{w,h,spacing}:Layout,camera:number) {
  const offset=spacing*camera
  const night=(1-Math.cos(camera*tau/24))/2
  const sky=g.createLinearGradient(0,0,0,h*.87)
  sky.addColorStop(0,'#091544')
  sky.addColorStop(.37,'#395bb4')
  sky.addColorStop(.7,'#f08b99')
  sky.addColorStop(1,'#ffd480')
  g.fillStyle=sky
  g.fillRect(0,0,w,h)
  const veil=g.createLinearGradient(0,0,0,h)
  veil.addColorStop(0,'#080f31')
  veil.addColorStop(.46,'#452a92')
  veil.addColorStop(.8,'#22b2c8')
  veil.addColorStop(1,'#6eeedc')
  g.globalAlpha=night
  g.fillStyle=veil
  g.fillRect(0,0,w,h)
  g.globalAlpha=1
  layer(w,offset*.047,h*.023,(x,i)=>{
    const y=h*noise(i)*.59
    star(g,x,y,(.8+noise(i+28)**6*3)*Math.max(.72,h/500),'#e5faffc4')
  })
  const skyWidth=w+h*.64
  const sunX=w*.79-((offset*.054)%skyWidth)
  const orb=sunX< -h*.32 ? sunX+skyWidth : sunX
  const glow=g.createRadialGradient(orb,h*.236,0,orb,h*.236,h*.24)
  glow.addColorStop(0,'#ffefadad')
  glow.addColorStop(1,'#ffab7800')
  oval(g,orb,h*.236,h*.24,h*.24,glow)
  oval(g,orb,h*.236,h*.075,h*.075,`rgb(${255-72*night},${241+9*night},${188+67*night})`)
  layer(w,offset*.11,h*.53,(x,i)=>{
    const y=h*(.21+.34*noise(13+i))
    for(let j=0;j<4;j++) oval(g,x+(j-1)*h*.048,y-h*noise(i+j)*.024,h*(.07+j*.012),h*.012,'#ffd7e529')
  })
  for(let k=0;k<2;k++) {
    const pitch=h*(k ? .41 : .32)
    layer(w,offset*(k?.29:.16),pitch,(x,i)=>{
      const y=h*(.32+k*.19+noise(i+50*k)*.22)
      const d=pitch*(1.2+.34*noise(i+8))
      const base=h*(k?.96:.85)
      const m=x+d*.21
      poly(g,k?'#254285':'#56579e',x-d,base,x,y,m,y+(base-y)*.3,x+d,base)
      poly(g,k?'#192e67':'#363d86',x,y,m,y+(base-y)*.3,x+d,base,x+d*.32,base)
      if(!k) {
        const drop=(base-y)*.18
        poly(g,'#ccdcffac',x-.18*d,y+drop,x,y,x+.126*d,y+drop,x+.043*d,y+drop*.74,
          x-.02*d,y+drop*1.12,x-.06*d,y+drop*.65)
      }
    })
  }
  const lake=g.createLinearGradient(0,h*.72,0,h)
  lake.addColorStop(0,'#629ed0')
  lake.addColorStop(.42,'#285498')
  lake.addColorStop(1,'#101f4c')
  g.fillStyle=lake
  g.fillRect(0,h*.72,w,h*.28)
  layer(w,offset*.47,h*.018,(x,i)=>{
    g.fillStyle='#b9ffff52'
    g.fillRect(x,h*(.72+.26*noise(i-40)),h*(.015+.09*noise(i+10)),1.5)
  })
  layer(w,offset*.55,h*.045,(x,i)=>{
    const y=h*(.78+.036*Math.sin(i*.34))
    const r=h*(.04+.13*noise(i))* (.65+.35*Math.cos(i*.28))
    const color=i%2?'#112c58':'#153664'
    g.fillStyle=color
    g.fillRect(x,y-h*.021,h*.05,h*.052)
    for(let j=0;j<3;j++){
      const d=r*(.18+.058*j)
      const ty=y-r+j*r*.25
      poly(g,color,x,ty,x+d,ty+r*.54,x-d,ty+r*.54)
    }
  })
}

function platform(g:Pen,x:number,y:number,r:number,active:number,label:string) {
  const rim=active>.5?'#6fffe1':'#86adf5'
  oval(g,x,y+r*.12,r,r*.19,'#08163b')
  g.fillStyle='#0b224e'
  g.fillRect(x-r,y,2*r,r*.125)
  oval(g,x,y+r*.045,r,r*.178,rim)
  oval(g,x,y,r,r*.18,'#325086')
  oval(g,x,y,r*.91,r*.15,'#121f4a')
  oval(g,x,y-r*.015,r*.72,r*.09,'#071736')
  for(let i=0;i<18;i++) {
    const a=i*tau/18
    oval(g,x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.16,r*.014,r*.014,'#e5faff')
  }
  const fs=Math.min(23,Math.max(12,r*.145))
  const width=Math.max(fs*2.2,fs*(1+label.length*.65))
  g.fillStyle='#10234d'
  g.strokeStyle=rim
  g.lineWidth=1.8
  g.beginPath()
  g.roundRect(x-width/2,y+r*.165-fs*.7,width,fs*1.4,fs*.48)
  g.fill()
  g.stroke()
  g.font='900 '+fs+'px system-ui'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillStyle=active>.5?'#ffde83':'#bee1ff'
  g.fillText(label,x,y+r*.165+1)
}

export function landscape(el:HTMLCanvasElement, view:Layout, frame:Motion, max:number,
  label:(n:number)=>string=String, background?:(g:Pen)=>void, min=0) {
  const {w,h,x,floor,size,spacing,rise}=view
  const g=el.getContext('2d')
  if(!g || !w || !h) return
  const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(1600000/(w*h)))
  if(el.width!==Math.round(w*dpr)) el.width=Math.round(w*dpr)
  if(el.height!==Math.round(h*dpr)) el.height=Math.round(h*dpr)
  g.setTransform(dpr,0,0,dpr,0,0)
  const {camera,position,arc,flight,land,inhale}=frame
  if(background) background(g)
  else scenery(g,view,camera)
  const cx=x+(position-camera)*spacing
  const cy=floor-size*(.48+frame.lift)
  const halo=g.createRadialGradient(cx,cy,0,cx,cy,size*.55)
  halo.addColorStop(0,'#061238d9')
  halo.addColorStop(.59,'#102753bb')
  halo.addColorStop(1,'#18245400')
  oval(g,cx,cy,size*.55,size*.55,halo)
  for(let n=Math.max(min,Math.floor(camera)-1);n<=Math.min(max,Math.ceil(camera)+1);n++) {
    const sx=x+(n-camera)*spacing
    const active=smooth(1-Math.abs(n-camera))
    const y=floor-rise*(1-active)
    if(n<max) {
      for(let i=1;i<13;i++) {
        const f=i/13
        const side=Math.sin((n+.5-camera)*Math.PI)
        const pathY=floor-rise*smooth(Math.abs(n+f-camera))
        const pathX=sx+f*spacing+side*rise*.14*Math.sin(f*Math.PI)
        oval(g,pathX,pathY+Math.sin(f*Math.PI)*size*.04,2.4,2.4,'#fff2a6')
      }
    }
    const far=rise ? .14 : .195
    platform(g,sx,y,size*(far+(.411-far)*active),active,label(n))
  }
  // The burst stays at the take-off point. A trail follows the travelling
  // construction and a second spray fans out at ground contact.
  if(arc>0) {
    const direction=frame.direction
    g.lineCap='round'
    for(let j=0;j<15;j++){
      const t=(flight*1.4+noise(j))%1
      const dx=direction*size*(.27+t*.49)
      const y=cy+size*(noise(j+66)-.5)*.55+t*t*size*.16
      g.globalAlpha=arc*(1-t)*.86
      g.lineWidth=2+noise(j)*3
      g.strokeStyle=j%3?'#dafeff':'#ffdc83'
      g.beginPath()
      g.moveTo(cx-dx,y)
      g.lineTo(cx-dx-direction*size*.084,y+size*.032*t)
      g.stroke()
    }
  }
  if(inhale>0 || arc>0) {
    const burst=inhale ? cx : x+(frame.source-camera)*spacing
    for(let i=0;i<27;i++){
      const a=i*2.4
      const t=(i/27+inhale*.58)%1
      const r=size*(inhale ? .5-.27*t : .37+.33*flight)
      g.globalAlpha=inhale ? Math.sin(Math.PI*t) : (1-flight)**2
      star(g,burst+r*Math.cos(a),cy+r*Math.sin(a),size*(.008+.011*noise(i)),i%2?'#fff':'#ffde76')
    }
  }
  if(land>0 && land<1) {
    for(let i=0;i<32;i++){
      const side=i%2 ? 1 : -1
      const r=size*(.11+land*(.24+.24*noise(i)))
      const dy=size*4*land*(1-land)*(.045+.19*noise(i+2))
      g.globalAlpha=1-land
      star(g,cx+side*r,floor-dy,size*.021,i%3?'#83fff6':'#ffdf7c')
    }
  }
  g.globalAlpha=1
}
