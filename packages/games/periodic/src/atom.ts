import { paired } from './pairs'
import { hasShells } from './ions'
import { smooth } from '@renderblocks/scene/journey'
import { arrayLayout, type Particle, type Slot, type Transition } from './model'

export type Pen = CanvasRenderingContext2D
const tau=Math.PI*2
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const colors = {
  p:['#ffdcca','#ff6c5e','#f33249','#8c134d','#ff917c'],
  n:['#d8e9ff','#7296ff','#484ad0','#282171','#b6b5ff'],
  e:['#f4ffff','#67fff7','#00cce4','#126d9d','#86ffff'],
}
const cache=new Map<string,HTMLCanvasElement>()

// Render the curved highlight and rim once. A large atom can have 412
// independently moving spheres, even on a phone.
function bead(kind:Particle,mark:boolean) {
  const key=kind+mark
  const hit=cache.get(key)
  if(hit) return hit
  const img=document.createElement('canvas')
  img.width=img.height=160
  const g=img.getContext('2d')!
  const [hot,top,mid,bottom,rim]=colors[kind]
  const shade=g.createRadialGradient(54,43,2,76,69,87)
  shade.addColorStop(0,hot)
  shade.addColorStop(.3,top)
  shade.addColorStop(.62,mid)
  shade.addColorStop(.9,bottom)
  shade.addColorStop(1,rim)
  g.fillStyle=shade
  g.beginPath()
  g.arc(80,80,76,0,tau)
  g.fill()
  g.lineWidth=2.5
  g.strokeStyle=rim
  g.stroke()
  g.beginPath()
  g.ellipse(49,36,19,9,-.56,0,tau)
  g.fillStyle='#ffffff85'
  g.fill()
  if(mark && kind!=='n') {
    g.strokeStyle=kind==='p'?'white':'#084269'
    g.lineWidth=14
    g.lineCap='round'
    g.beginPath()
    g.moveTo(51,80)
    g.lineTo(109,80)
    if(kind==='p') { g.moveTo(80,51);g.lineTo(80,109) }
    g.stroke()
  }
  cache.set(key,img)
  return img
}

export function halo(g:Pen,x:number,y:number,r:number,color:string) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r)
  gradient.addColorStop(0,color)
  gradient.addColorStop(1,color.slice(0,7)+'00')
  g.fillStyle=gradient
  g.fillRect(x-r,y-r,r*2,r*2)
}

export type Ball = {x:number,y:number,z:number,r:number,kind:Particle,light:number}
export type Rotation={ yaw:number, pitch:number }

function ring(i:number,n:number) {
  return n===1 ? .754 : mix(n<4 ? .445 : .37,.86,Math.min(i/(n-1),1))
}

function phase(s:Slot,clock:number,rot:number) {
  return (s.index/s.count)*tau+s.level*1.07-.55+rot+
    (s.level%2?-1:1)*clock*(.22+.57/(1+s.level))
}

// An intentionally schematic shell model. Dots encode occupancies, not
// electron trajectories or physical distances. Only the new particles fly in.
export function drawAtom(g:Pen,tr:Transition,radius:number,step:number,clock:number,turn:Rotation,focus=0,spread=0,balance=0) {
  const {a,b,start,end,electrons}=tr
  const u=smooth((step-.1)/.82)
  const missing=!hasShells(a) || !hasShells(b)
  if(balance===1 || (missing && focus===0)) {
    render(g,paired(g,tr,radius,u,1,[]))
    return
  }
  const sizeA=a.shells.length, sizeB=b.shells.length
  const n=focus===1?0:Math.max(sizeA,sizeB)
  const yaw=turn.yaw+.29*clock, pitch=turn.pitch+.38
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sx=Math.sin(pitch),cx=Math.cos(pitch)
  const flatten=.88+.105*Math.cos(turn.pitch*1.3+clock*.25)
  const tilt=.18*Math.sin(turn.yaw*.53+clock*.3)
  const balls:Ball[]=[]
  const nucleusScale=(n:number)=>!n ? .69 : n===1 ? .285 : .232
  const scale=mix(nucleusScale(sizeA),nucleusScale(sizeB),u)
  const core=radius*mix(scale,.766,focus)
  const arrangeA=spread?arrayLayout(start.p.length,start.n.length):null
  const arrangeB=spread?arrayLayout(end.p.length,end.n.length):null
  halo(g,0,0,Math.min(radius*1.1,core*1.9),'#6b65fa9a')
  // Rotate actual 3D coordinates and perspective-project before sorting.
  for(const kind of ['p','n'] as const) {
    const layer0=start[kind],layer1=end[kind]
    const batch=Math.abs(layer0.length-layer1.length)
    for(let i=0;i<Math.max(layer0.length,layer1.length);i++) {
      const old=layer0[i], next=layer1[i], p=old??next, q=next??old
      const weight=!old ? u : !next ? 1-u : 1
      if(weight<=0) continue
      const k0=core/(old?start:end).extent,k1=core/(next?end:start).extent
      const x=mix(p.x*k0,q.x*k1,u), y=mix(p.y*k0,q.y*k1,u), z=mix(p.z*k0,q.z*k1,u)
      const z1=z*cy-x*sy, depth=y*sx+z1*cx
      const f=1/(1-depth/(core*4))
      const d=(1-weight)**1.25*radius
      const side=kind==='p'?1:-1
      const light=4*weight*(1-weight)
      // Fan large groups out in two curved streams instead of stacking
      // hundreds of full-sized beads at a single entry point.
      const angle=batch>3?(i*2.4)%2.6-1.3:-.7
      const distance=d*(.89+.16*(i%3))
      const glow=light/Math.max(1,Math.sqrt(batch/3))
      let left=(x*cy+z*sy)*f,top=(y*cx-z1*sx)*f,rad=mix(k0,k1,u)*start.r*f
      if(arrangeA && arrangeB) {
        const a0=(old?arrangeA:arrangeB)(i,kind==='n')
        const b0=(next?arrangeB:arrangeA)(i,kind==='n')
        left=mix(left,mix(a0.x,b0.x,u)*radius,spread)
        top=mix(top,mix(a0.y,b0.y,u)*radius,spread)
        rad=mix(rad,mix(a0.r,b0.r,u)*radius,spread)
      }
      balls.push({kind,x:left+side*distance*Math.cos(angle),y:top+distance*Math.sin(angle),
        z:depth+light*radius,r:(rad+glow*radius*.06)*Math.min(1,weight*5),light:glow})
    }
  }
  g.save()
  g.rotate(tilt)
  for (let i=0;i<n;i++) {
    const alpha=i>=sizeA?u:i>=sizeB?1-u:1
    const outer=i===(u<.5?sizeA:sizeB)-1
    const r=radius*mix(ring(i,sizeA),ring(i,sizeB),u)
    g.globalAlpha=alpha*(1-focus)*(1-balance)
    g.beginPath()
    g.ellipse(0,0,r,r*flatten,0,0,tau)
    if(outer) {
      g.strokeStyle='#27e8fc20'
      g.lineWidth=Math.max(2,radius*.035)
      g.stroke()
    }
    g.lineWidth=Math.max(1,radius*(outer?.012:.007))
    g.strokeStyle=outer?'#71f5fbce':'#a2c1f39c'
    g.stroke()
  }
  g.restore()
  const cos=Math.cos(tilt),sin=Math.sin(tilt)
  if(focus<1) for (const pair of electrons) {
    const {from,to}=pair, first=from??to!, second=to??from!
    const alpha=!from?u:!to?1-u:1
    if(alpha<=0) continue
    const a0=phase(first,clock,turn.yaw), a1=phase(second,clock,turn.yaw)
    const angle=a0+Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0))*u
    const r=radius*mix(ring(first.level,sizeA),ring(second.level,sizeB),u)
    const dx=Math.cos(angle)*r,dy=Math.sin(angle)*r*flatten
    const z=r*Math.sin(angle)*Math.sqrt(1-flatten*flatten)
    const x=dx*cos-dy*sin-(1-alpha)*radius*.49
    const y=dx*sin+dy*cos+(1-alpha)*radius*.33
    const outer=(u<.5 ? first.level===sizeA-1 : second.level===sizeB-1)
    const limit=Math.PI*r*.9/mix(first.count,second.count,u)
    const s=Math.min(limit,radius*mix(.13/Math.sqrt(sizeA||1),.13/Math.sqrt(sizeB||1),u))
    const light=4*alpha*(1-alpha)/Math.max(1,Math.sqrt(Math.abs(b.electrons-a.electrons)/3))
    balls.push({kind:'e',x,y,z,r:(1-focus)*(s*(outer?1:.8)*(1+z*.16/radius)+light*radius*.045)*Math.min(1,alpha*4),light:outer?.25+light:light})
  }
  render(g,balance?paired(g,tr,radius,u,balance,balls):balls)
}

function render(g:Pen,balls:Ball[]) {
  balls.sort((l,r)=>l.z-r.z)
  for(const point of balls) {
    const {x,y,r,light,kind}=point
    if(r<=.01) continue
    if(light>.01) halo(g,x,y,r*(2.1+light),kind==='e'?'#4bffff94':kind==='p'?'#ff684faa':'#737affab')
    g.drawImage(bead(kind,r>=11),x-r,y-r,r*2,r*2)
  }
}
