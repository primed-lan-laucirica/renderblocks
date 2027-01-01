import { add, affects, COLORS, cross, dot, faceOf, FACES, indexAt, moveFace, normal, opposite, poseOf, reorient, reverse, right, rotate, scale, turns, up, type Face, type Move, type Pose, type Size, type Vec } from './cube'
import type { Point } from './vision'

type Brush = CanvasRenderingContext2D
export const VIEW = { yaw:-0.58, pitch:0.43, roll:0 }
export interface View { yaw: number; pitch: number; roll: number }
export interface Scene {
  n: Size
  state: string
  pose: Pose
  view: View
  move?: Move
  /** Physical turn in progress. */
  twist?: number
  arrow?: boolean
  highlight?: boolean
  /** Smoothly reorient the entire cube when the camera sees a regrip. */
  fromPose?: Pose
  grip?: number
  compact?: boolean
}
interface Surface { p: Vec; face: Face; i: number }
const model = new Map<Size,Surface[]>()
function surfaces(n: Size) {
  const cached=model.get(n)
  if (cached) return cached
  const all: Surface[] = []
  for (let x=1-n;x<n;x+=2) for (let y=1-n;y<n;y+=2) for (let z=1-n;z<n;z+=2) {
    const p: Vec=[x,y,z]
    for (const face of FACES) {
      const outside=dot(p,normal[face])===n-1
      all.push({p,face,i:outside ? indexAt(n,p,face) : -1})
    }
  }
  model.set(n,all)
  return all
}
const lerp = (a: Point,b: Point,k: number): Point => [a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]
const direction = (a: Point,b: Point): Point => {
  const x=b[0]-a[0],y=b[1]-a[1],r=Math.hypot(x,y)||1
  return [x/r,y/r]
}
function roundQuad(ctx: Brush, pts: Point[], r: number) {
  ctx.beginPath()
  for (let i=0;i<4;i++) {
    const a=pts[(i+3)%4], b=pts[i], c=pts[(i+1)%4]
    if (i) ctx.lineTo(...lerp(b,a,r))
    else ctx.moveTo(...lerp(b,a,r))
    ctx.quadraticCurveTo(...b,...lerp(b,c,r))
  }
  ctx.closePath()
}

export interface Hit { p: Vec; face: Face; poly: Point[]; across: Point; above: Point }
export function hitAt(hits: Hit[], x: number, y: number) {
  for (let i=hits.length-1;i>=0;i--) {
    const points=hits[i].poly
    if (points.every(([px,py],j) => {
      const [qx,qy]=points[(j+1)%4]
      return (qx-px)*(y-py)-(qy-py)*(x-px) >= -1
    })) return hits[i]
  }
}

/** A swipe slides the row under the finger. Its axis follows the local
 * face, including when the entire cube is being viewed upside down. */
export function moveForSwipe(n: Size, hit: Hit, dx: number, dy: number) {
  const x=hit.across[0]*dx + hit.across[1]*dy
  const y=hit.above[0]*dx + hit.above[1]*dy
  const tangent=Math.abs(x)>Math.abs(y) ? scale(right(hit.face),Math.sign(x)) : scale(up[hit.face],Math.sign(y))
  const axis=cross(normal[hit.face],tangent)
  const pos=dot(hit.p,axis)
  const f=faceOf(axis)
  if (!pos) {
    const main=axis.findIndex(v => v !== 0)
    return 'xyz'[main] + (axis[main]>0 ? "'" : '')
  }
  const layer=Math.abs(pos)===n-1 ? '' : '2'
  return layer + (pos<0 ? opposite(f) : f + "'")
}

export function drawCube(g: Brush, width: number, height: number, scene: Scene): Hit[] {
  const {n,state,pose,view,move,twist=0,grip=1,fromPose,compact} = scene
  const axis=move ? normal[moveFace(move)] : normal.U
  const angle=move ? -turns(move)*Math.PI/2*twist : 0
  const delta=fromPose && grip<1 ? poseOf([...reverse(fromPose),...pose]) : []
  const viewTransform = (v: Vec) => {
    let w: Vec
    if (fromPose && grip<1) {
      w = reorient(v,fromPose)
      for (const m of delta) w=rotate(w,normal[moveFace(m)],-turns(m)*grip*Math.PI/2)
    } else w = reorient(v,pose)
    w=rotate(w,normal.U,view.yaw)
    w=rotate(w,normal.R,view.pitch)
    return rotate(w,normal.F,-view.roll)
  }
  // Transform only six basis vectors per frame. The sticker corners and
  // temporary interior faces share the very same layer transform.
  const basis = (moving: boolean) => {
    const [x,y,z]=[normal.R,normal.U,normal.F].map(v => viewTransform(moving ? rotate(v,axis,angle) : v))
    return ([a,b,c]: Vec): Vec => [a*x[0]+b*y[0]+c*z[0],a*x[1]+b*y[1]+c*z[1],a*x[2]+b*y[2]+c*z[2]]
  }
  const still=basis(false), moving=angle ? basis(true) : still
  const radius=Math.min(width/(compact?3.0:3.32),height/(compact?3.36:3.71))
  const unit=radius/n, cx=width*0.5, cy=height*0.50
  const project = ([x,y,z]: Vec): Point => {
    const factor=unit*12*n/(12*n-z)
    return [cx+x*factor,cy-y*factor]
  }
  g.clearRect(0,0,width,height)
  if (!compact) {
    g.save()
    g.translate(cx,cy+radius*1.57); g.scale(1,0.12)
    const shade=g.createRadialGradient(0,0,0,0,0,1.35*radius)
    shade.addColorStop(0,'rgba(0,5,20,.60)'); shade.addColorStop(1,'rgba(0,5,20,0)')
    g.fillStyle=shade
    g.fillRect(-radius*1.4,-radius*1.4,radius*2.8,radius*2.8)
    g.restore()
  }
  const queue: { surface: Surface; pt: Vec; a: Vec; b: Vec; norm: Vec; turn: boolean }[] = []
  for (const surface of surfaces(n)) {
    const {p,face,i}=surface
    const active=!!move && affects(p,n,move)
    const norm=normal[face]
    if (i<0 && (!angle || !move || active === affects(add(p,scale(norm,2)),n,move))) continue
    const tx=active ? moving : still
    const k=tx(norm),pt=tx(add(p,norm))
    if (k[2]*12*n <= dot(k,pt)) continue
    queue.push({surface,pt,a:tx(right(face)),b:tx(up[face]),norm:k,turn:active})
  }
  queue.sort((a,b) => a.pt[2]-b.pt[2])
  const hits: Hit[]=[]
  g.save()
  g.lineJoin='round'
  for (const {surface:{p,face,i},pt,a,b,norm,turn:active} of queue) {
    const point = (x: number,y: number) => project(add(pt,add(scale(a,x),scale(b,y))))
    const square = (d: number) => [point(-d,d),point(d,d),point(d,-d),point(-d,-d)]
    const shell=square(1.003)
    roundQuad(g,shell,0.092)
    g.fillStyle=i<0 ? '#132238' : '#0c1425'
    g.fill()
    g.strokeStyle='#060f20'
    g.lineWidth=Math.max(1,unit*0.032)
    g.stroke()
    if (i<0) continue
    hits.push({p,face,poly:shell,across:direction(point(-1,0),point(1,0)),above:direction(point(0,-1),point(0,1))})
    const on=active && scene.highlight
    const pts=square(0.918)
    roundQuad(g,pts,0.145)
    g.fillStyle=COLORS[state[i]] ?? COLORS['?']
    g.fill()
    const light=0.13*norm[0]-0.24*norm[1]+(1-norm[2])*0.04
    const grad=g.createLinearGradient(...pts[0],...pts[2])
    grad.addColorStop(0,'rgba(255,255,255,'+Math.max(0.04,0.21-light)+')')
    grad.addColorStop(0.46,'rgba(255,255,255,.015)')
    grad.addColorStop(1,'rgba(12,23,57,'+Math.min(0.32,0.12+light*0.4)+')')
    g.fillStyle=grad; g.fill()
    if (light>0 || (scene.highlight && move && !active)) {
      g.fillStyle='rgba(9,18,48,'+(Math.max(0,light*0.62)+(scene.highlight && move && !active ? 0.16 : 0))+')'
      g.fill()
    }
    g.strokeStyle=on ? '#faffff' : 'rgba(255,255,255,.36)'
    g.lineWidth=Math.max(0.55,unit*(on ? 0.066 : 0.024))
    g.stroke()
    if (!compact && unit>15) {
      g.beginPath()
      g.moveTo(...point(-0.65,0.82))
      g.lineTo(...point(0.58,0.82))
      g.strokeStyle='rgba(255,255,255,.26)'
      g.lineWidth=unit*0.023
      g.stroke()
    }
  }
  g.restore()
  if (move && scene.arrow) {
    const z=still(axis)[2]
    const sign=-Math.sign(turns(move))
    const layer=move.startsWith('2') ? n-3 : move.includes('w') ? n-2 : n-1
    const faceOn=z>0.71 && !move.startsWith('2')
    const along=faceOn ? n+0.15 : layer
    const distance=faceOn ? n*0.68 : n*1.24
    const eye: Vec=[still(normal.R)[2],still(normal.U)[2],still(normal.F)[2]]
    const toward=add(eye,scale(axis,-z))
    const radial=faceOn || Math.abs(z)>0.985 ? up[moveFace(move)] : scale(toward,1/(Math.hypot(...toward)||1))
    const arc: Point[]=[]
    const half=faceOn ? 1.03 : 0.59
    for (let i=0;i<=32;i++) {
      const a=sign*half*(i/16-1)
      arc.push(project(still(add(scale(axis,along),scale(rotate(radial,axis,a),distance)))))
    }
    arrow(g,arc,Math.max(3.3,Math.min(11,radius*0.058)),turns(move)===2)
  }
  return hits
}

function arrow(g: Brush, p: Point[], weight: number, twice: boolean) {
  const tip=(i: number) => {
    const [x,y] = p[i], [u,v]=direction(p[i-3],p[i])
    const l=weight*2.05
    g.moveTo(x-u*l+v*l*0.77,y-v*l-u*l*0.77)
    g.lineTo(x,y)
    g.lineTo(x-u*l-v*l*0.77,y-v*l+u*l*0.77)
  }
  g.save()
  g.lineCap='round'; g.lineJoin='round'
  g.beginPath()
  p.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y))
  tip(32)
  if (twice) tip(24)
  g.strokeStyle='#10203a'
  g.lineWidth=weight*1.83; g.stroke()
  g.strokeStyle='#ffffff'
  g.lineWidth=weight; g.stroke()
  g.restore()
}
