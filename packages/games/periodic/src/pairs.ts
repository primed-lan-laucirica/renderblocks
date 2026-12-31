import { balanceLayout, type Transition } from './model'
import type { Ball, Pen } from './atom'

const lerp=(x:number,y:number,t:number)=>x+(y-x)*t

// Move the very same beads into matched pairs. Outlines mark a missing
// partner, so the sign of the answer is visible even before reading it.
export function paired(g:Pen,tr:Transition,radius:number,t:number,blend:number,orbit:Ball[]) {
  const {a,b}=tr
  const start=balanceLayout(a.z,a.electrons),end=balanceLayout(b.z,b.electrons)
  const countA=Math.max(a.z,a.electrons),countB=Math.max(b.z,b.electrons)
  const points:Ball[]=[]
  const source={p:orbit.filter(k=>k.kind==='p'),e:orbit.filter(k=>k.kind==='e')}
  for(const n of orbit) if(n.kind==='n') points.push({...n,r:n.r*(1-blend)})
  g.save()
  g.lineCap='round'
  for(let i=0;i<Math.max(countA,countB);i++) {
    const before=(i<countA?start:end)(i)
    const after=(i<countB?end:start)(i)
    const x=lerp(before.x,after.x,t)*radius
    const y=lerp(before.y,after.y,t)*radius
    const r=lerp(before.r,after.r,t)*radius
    const p=lerp(Number(i<a.z),Number(i<b.z),t)
    const e=lerp(Number(i<a.electrons),Number(i<b.electrons),t)
    const link=Math.min(p,e)
    if(link>0) {
      g.globalAlpha=blend*blend*link
      g.beginPath()
      g.moveTo(x,y-r*1.05)
      g.lineTo(x,y+r*1.05)
      g.strokeStyle='#b7eaff7a'
      g.lineWidth=2.19*r
      g.stroke()
      g.strokeStyle='#112960'
      g.lineWidth=2.04*r
      g.stroke()
    }
    for(const kind of ['p','e'] as const) {
      const isP=kind==='p'
      const amount=isP?p:e
      const cy=y+(isP?-1:1)*r*1.05
      const excess=amount-link
      if(amount<1 && r>1.5) {
        g.globalAlpha=blend*(1-amount)*(isP?e:p)
        g.beginPath()
        g.arc(x,cy,r*.79,0,2*Math.PI)
        g.strokeStyle='#d8ebffa3'
        g.lineWidth=Math.max(1,r*.064)
        g.setLineDash([r*.3,r*.25])
        g.stroke()
        g.setLineDash([])
      }
      if(!amount) continue
      const src=source[kind][i]
      const travel=(1-amount)*radius
      const strength=4*amount*(1-amount)
      const left=x-travel*(.33+.07*(i%4)),top=cy-travel*.58
      const light=.35*excess+strength*.4
      const size=r*(.91+.13*excess)*Math.min(1,amount*3)
      points.push({
        kind,x:lerp(src?.x??left,left,blend),y:lerp(src?.y??top,top,blend),
        r:lerp(src?.r??0,size,blend),z:lerp(src?.z??0,excess+strength,blend),
        light:lerp(src?.light??0,light,blend),
      })
    }
  }
  g.restore()
  return points
}
