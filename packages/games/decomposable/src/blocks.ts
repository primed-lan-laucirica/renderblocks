import { extent, primes, product, unit, type Shape, type Size } from './math'

export type Camera={ yaw:number; tilt:number }
export function camera(d:Shape):Camera {
  if(d.length===2||d[1]===1) return {yaw:.21,tilt:.14}
  if(d[2]===1) return {yaw:1.33,tilt:.19}
  if(d[0]===1) return {yaw:.24,tilt:1.2}
  return {yaw:.62,tilt:.45}
}
type Axis=keyof Size
const axes:Axis[]=['x','y','z']
const one=():Size=>({x:1,y:1,z:1})
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const scale=(p:Size,q:Size):Size=>({x:p.x*q.x,y:p.y*q.y,z:p.z*q.z})
const divide=(p:Size,q:Size):Size=>({x:p.x/q.x,y:p.y/q.y,z:p.z/q.z})
const blend=(p:Size,q:Size,t:number):Size=>({x:mix(p.x,q.x,t),y:mix(p.y,q.y,t),z:mix(p.z,q.z,t)})
const longest=(shape:Size,p:number)=>axes.filter(a=>shape[a]%p===0).sort((a,b)=>shape[b]-shape[a])[0]

/** Up to 512 cubes move individually. At larger sizes, split *both*
 * arrangements into the same number of equal-volume parcels. A parcel
 * keeps its quantity even when one end is a rod and the other a sheet. */
export function parcels(a:Shape,b:Shape,limit=512) {
  const n=product(a)
  if(n!==product(b)) throw Error('Regrouping must preserve the number')
  const from=extent(a),to=extent(b)
  if(n<=limit) return {count:n,from,to}
  const left={...from},right={...to}
  const oldGrid=one(),newGrid=one()
  let count=1
  for(const p of primes(n)) {
    if(count*p>Math.min(192,limit)) break
    const i=longest(left,p),j=longest(right,p)
    left[i]/=p; right[j]/=p
    oldGrid[i]*=p; newGrid[j]*=p
    count*=p
  }
  return {count,from:oldGrid,to:newGrid}
}

type Point={u:number;v:number;w:number}
export function basis({yaw,tilt}:Camera) {
  const co=Math.cos(yaw),si=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt)
  return {
    x:{u:co,v:si*st,w:si*ct},
    y:{u:0,v:-ct,w:st},
    z:{u:-si,v:co*st,w:co*ct},
  }
}
type Basis=ReturnType<typeof basis>
function project(e:Basis,t:Size) {
  return {
    u:t.x*e.x.u+t.z*e.z.u,
    v:t.x*e.x.v+t.y*e.y.v+t.z*e.z.v,
    w:t.x*e.x.w+t.y*e.y.w+t.z*e.z.w,
  }
}
type G=CanvasRenderingContext2D

const colors=[
  ['#99fce2','#2edabb','#147c91'],
  ['#86f3ff','#26c6e2','#1175ae'],
  ['#84d9ff','#409bf5','#2859bd'],
  ['#a3bcff','#6786ff','#4246ba'],
  ['#c5b2ff','#9270ef','#5841b5'],
  ['#fff5ab','#ffc349','#ef822c'],
  ['#636fa0','#39497a','#28345e'],
]
function side(g:G,center:Point,p:Point,q:Point,color:string,detail:boolean,steps:number,lines:number) {
  const x=center.u-p.u-q.u,y=center.v-p.v-q.v
  const ax=2*p.u,ay=2*p.v,bx=2*q.u,by=2*q.v
  if(Math.abs(ax*by-ay*bx)<.03) return
  g.beginPath()
  g.moveTo(x,y);g.lineTo(x+ax,y+ay);g.lineTo(x+ax+bx,y+ay+by);g.lineTo(x+bx,y+by);g.closePath()
  g.fillStyle=color
  g.fill()
  g.strokeStyle='#102553'
  g.lineWidth=detail?1:.55
  g.stroke()
  if(detail) {
    g.beginPath()
    g.moveTo(x+.035*ax+.95*bx,y+.035*ay+.95*by)
    g.lineTo(x+.035*(ax+bx),y+.035*(ay+by))
    g.lineTo(x+.96*ax+.035*bx,y+.96*ay+.035*by)
    g.strokeStyle='#ffffff63';g.lineWidth=1;g.stroke()
  }
  if(steps>1||lines>1) {
    g.beginPath()
    if(Math.hypot(ax,ay)/steps>=1.65) for(let i=1;i<steps;i++) {
      const u=x+ax*i/steps,v=y+ay*i/steps
      g.moveTo(u,v);g.lineTo(u+bx,v+by)
    }
    if(Math.hypot(bx,by)/lines>=1.65) for(let i=1;i<lines;i++) {
      const u=x+bx*i/lines,v=y+by*i/lines
      g.moveTo(u,v);g.lineTo(u+ax,v+ay)
    }
    g.strokeStyle='#0b234d80';g.lineWidth=.7;g.stroke()
  }
}

const shift=(p:Point,k:number)=>({u:p.u*k,v:p.v*k,w:p.w*k})
const add=(p:Point,q:Point)=>({u:p.u+q.u,v:p.v+q.v,w:p.w+q.w})
type Parcel={at:Point;size:Size;cells:Size;paint:number}

function box(g:G,e:Basis,{at,size,cells,paint}:Parcel) {
  const light=colors[paint]
  const x=shift(e.x,size.x/2),y=shift(e.y,size.y/2),z=shift(e.z,size.z/2)
  const detail=Math.min(size.x,size.y,size.z)>12
  side(g,add(at,shift(z,Math.sign(z.w))),x,y,light[1],detail,cells.x,cells.y)
  side(g,add(at,shift(x,Math.sign(x.w))),z,y,light[2],detail,cells.z,cells.y)
  side(g,add(at,shift(y,Math.sign(y.w))),x,z,light[0],detail,cells.x,cells.z)
}

function fit(e:Basis,s:Size,w:number,h:number) {
  const span=Math.max(s.x,s.y,s.z)
  // Keep a long rod visible on a phone, even when a unit is subpixel.
  const min=span/Math.min(90,Math.max(12,w/9))
  const v={x:Math.max(min,s.x),y:Math.max(min,s.y),z:Math.max(min,s.z)}
  const dx=Math.abs(e.x.u)*v.x+Math.abs(e.z.u)*v.z
  const dy=Math.abs(e.x.v)*v.x+Math.abs(e.y.v)*v.y+Math.abs(e.z.v)*v.z
  const k=Math.min(w/dx,h/dy)
  return {x:v.x*k,y:v.y*k,z:v.z*k}
}
function offset(i:number,n:number) {return (i+.5)/n-.5}
function center(i:number,grid:Size,whole:Size) {
  const a=unit(i,grid)
  return {x:offset(a.x,grid.x)*whole.x,y:offset(a.y,grid.y)*whole.y,z:offset(a.z,grid.z)*whole.z}
}

export type Construction={
  from:Shape;to:Shape;turn:Camera
  w:number;h:number;atX:number;atY:number
  t:number;selected:number;split:number;small?:boolean
}
export function drawBlocks(g:G,args:Construction) {
  const {from,to,w,h,atX,atY,turn,t,selected,split,small}=args
  if(w<1||h<1) return
  const tiles:Parcel[]=[]
  const e=basis(turn)
  const a=extent(from),b=extent(to)
  const start=fit(e,a,w,h),end=fit(e,b,w,h)
  const grid=parcels(from,to,small?80:512)
  const sizeA=divide(start,grid.from),sizeB=divide(end,grid.to)
  const oldCells=divide(a,grid.from),cells=divide(b,grid.to)
  const wave=Math.sin(t*Math.PI)
  const quiet=wave<.0001
  const axis=to.length===2&&to[1]===1?'x':'y'
  const gapTarget=axis==='x'?w*.12:h*.24
  const scaleDown=1-.21*split
  const reduced={x:scaleDown,y:scaleDown,z:scaleDown}

  for(let i=0;i<grid.count;i++) {
    const ratio=i/Math.max(1,grid.count-1)
    const t0=t+wave*(.48-ratio)*.205
    const pos=blend(center(i,grid.from,start),center(i,grid.to,end),t0)
    const raw=quiet?(t===1?cells:oldCells):one()
    const initial=blend(sizeA,sizeB,t0)
    const index=unit(i,grid.to)
    const begin=index[axis]*cells[axis]
    const limit=cells[axis]
    // The slider may land halfway through a parcel. Cut that piece exactly.
    const active=quiet?Math.max(0,Math.min(limit,selected-begin)):limit
    const stamp=(lo:number,len:number,lit:boolean)=>{
      if(len<=0) return
      const point={...pos},size={...initial},dots={...raw}
      const fraction=len/limit
      point[axis]+=(lo/limit+fraction/2-.5)*initial[axis]
      size[axis]*=fraction
      dots[axis]=Math.round(dots[axis]*fraction)
      const projected=project(e,scale(point,reduced))
      const arc=wave*(.36+.35*Math.cos(i*2.43))
      projected.u+=atX+wave*Math.sin(i*2.4)*w*.095
      projected.v+=atY-arc*h*.14
      if(split) {
        const shift=split*gapTarget*(lit?.5:-.5)
        if(axis==='x') projected.u-=shift*(Math.sign(e.x.u)||1)
        else projected.v+=shift
      }
      const v=scale(size,reduced)
      const gap=small?.36:Math.min(1.7,.052*Math.min(v.x,v.y,v.z))
      for(const a of axes) v[a]=Math.max(.3,v[a]*(1-.12*wave)-gap)
      const color=i===grid.count-1&&grid.count>1?5:Math.min(4,Math.floor(5*ratio))
      tiles.push({at:projected,size:v,cells:dots,paint:lit?color:6})
    }
    stamp(0,active,true)
    stamp(active,limit-active,false)
  }
  tiles.sort((a,b)=>a.at.w-b.at.w)
  g.lineJoin='round'
  g.lineCap='round'
  for(const tile of tiles) box(g,e,tile)
}

export function thumbnail(g:G,d:Shape,w:number,h:number) {
  drawBlocks(g,{from:d,to:d,turn:camera(d),atX:w/2,atY:h/2,w:w*.93,h:h*.9,t:1,selected:d[0],split:0,small:true})
}
