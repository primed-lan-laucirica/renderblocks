import { useLayoutEffect, useRef, type PointerEvent } from 'react'
import { poseOf, rotation, turns, type Move, type Pose, type Size } from './cube'
import { drawCube, hitAt, moveForSwipe, VIEW, type Hit, type View } from './render'

interface Props {
  n: Size
  state: string
  pose: Pose
  view?: View
  move?: Move
  arrow: boolean
  speed: number
  epoch: number
  running: boolean
  inspect: boolean
  onFinish: () => void
  onGrip: (pose: Pose) => void
  onTurn: (m: Move) => void
  onTap: () => void
}
interface Drag { id: number; x: number; y: number; dx: number; dy: number; hit?: Hit }
const ease = (t: number) => t*t*(3-2*t)
const clamp = (t: number) => Math.min(1,Math.max(0,t))

export function Teacher(props: Props) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const hits=useRef<Hit[]>([])
  const pointer=useRef<Drag | null>(null)
  const ref=useRef(props)
  const dirty=useRef(true)
  useLayoutEffect(() => {
    ref.current=props
    dirty.current=true
  })
  useLayoutEffect(() => {
    const el=canvas.current
    const ctx=el?.getContext('2d')
    if (!el || !ctx) return
    const watch=new ResizeObserver(() => { dirty.current=true })
    watch.observe(el)
    let last=0, clock=0, epoch=-1, raf=0, fired=false
    let pose=ref.current.pose, previous=pose, gripTime=1
    let view=ref.current.view ?? VIEW
    const tick = (t: number) => {
      const p=ref.current
      const dt=last ? Math.min(t-last,70) : 0
      last=t
      if (epoch!==p.epoch) { clock=0; epoch=p.epoch; fired=false; dirty.current=true }
      if (p.pose.join()!==pose.join()) {
        previous=pose; pose=p.pose; gripTime=0
      }
      const target=p.view ?? VIEW
      const delta=Math.abs(view.roll-target.roll)+Math.abs(view.yaw-target.yaw)+Math.abs(view.pitch-target.pitch)
      if (delta>0.001) {
        const mix=Math.min(1,dt/130)
        view={roll:view.roll+(target.roll-view.roll)*mix, yaw:view.yaw+(target.yaw-view.yaw)*mix, pitch:view.pitch+(target.pitch-view.pitch)*mix}
        dirty.current=true
      }
      const drag=pointer.current
      if (gripTime<1) { gripTime=clamp(gripTime+dt/430); dirty.current=true }
      const active=p.running && p.move && !fired && !drag && gripTime===1
      if (active) { clock+=dt*p.speed; dirty.current=true }
      if (dirty.current && el.clientWidth && el.clientHeight) {
        dirty.current=false
        const w=el.clientWidth,h=el.clientHeight
        const dpr=Math.min(2,window.devicePixelRatio||1)
        if (el.width!==Math.round(w*dpr) || el.height!==Math.round(h*dpr)) {
          el.width=Math.round(w*dpr); el.height=Math.round(h*dpr)
        }
        ctx.setTransform(dpr,0,0,dpr,0,0)
        const duration=p.move && turns(p.move)===2 ? 1190 : 780
        const twist=ease(clamp((clock-250)/duration))
        const preview={...view}
        const dragging=drag && Math.hypot(drag.dx,drag.dy)>12
        if (dragging && !drag.hit) {
          preview.yaw+=Math.max(-1.45,Math.min(1.45,drag.dx*4/w))
          preview.pitch+=Math.max(-1.45,Math.min(1.45,drag.dy*4/h))
        }
        const hint=dragging && drag.hit ? moveForSwipe(p.n,drag.hit,drag.dx,drag.dy) : undefined
        hits.current=drawCube(ctx,w,h,{ n:p.n,state:p.state,pose,view:preview,fromPose:previous,grip:ease(gripTime),
          move:hint ?? p.move,twist:hint ? 0 : twist,arrow:!!hint || (p.arrow && twist<0.94),highlight:!!hint || (p.arrow && twist<0.99) })
        if (active && clock>=duration+555) {
          fired=true
          p.onFinish()
        }
      }
      raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); watch.disconnect() }
  },[])
  const down=(e: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current) return
    const box=e.currentTarget.getBoundingClientRect()
    const hit=props.inspect ? undefined : hitAt(hits.current,e.clientX-box.left,e.clientY-box.top)
    pointer.current={ id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,hit }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move=(e: PointerEvent<HTMLCanvasElement>) => {
    const p=pointer.current
    if (!p || p.id!==e.pointerId) return
    p.dx=e.clientX-p.x; p.dy=e.clientY-p.y
    dirty.current=true
  }
  const release=(e: PointerEvent<HTMLCanvasElement>) => {
    const p=pointer.current
    if (!p || p.id!==e.pointerId) return
    move(e)
    pointer.current=null
    dirty.current=true
    if (e.type==='pointercancel') return
    if (Math.hypot(p.dx,p.dy)<18) return props.onTap()
    if (p.hit) {
      const m=moveForSwipe(props.n,p.hit,p.dx,p.dy)
      if (!rotation(m)) return props.onTurn(m)
      return props.onGrip(poseOf([m,...props.pose]))
    }
    const delta=Math.abs(p.dx)>Math.abs(p.dy) ? p.dx>0 ? "y'" : 'y' : p.dy>0 ? "x'" : 'x'
    props.onGrip(poseOf([...props.pose,delta]))
  }
  return <canvas ref={canvas} className="rk-teacher" aria-label="Teacher cube" onPointerDown={down} onPointerMove={move}
    onPointerUp={release} onPointerCancel={release} />
}

export function Mini({n,state,pose=[],move,small=false}: {n: Size; state:string; pose?: Pose; move?: string; small?:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null)
  const key=pose.join(' ')
  useLayoutEffect(() => {
    const el=ref.current
    const ctx=el?.getContext('2d')
    if (!el || !ctx) return
    drawCube(ctx,el.width,el.height,{n,state,view:VIEW,pose:key ? key.split(' ') : [],move,arrow:!!move,highlight:!!move,compact:true})
  },[key,n,state,move])
  return <canvas ref={ref} aria-hidden="true" width={small ? 112 : 236} height={small ? 112 : 236} className="rk-mini" />
}

/** A silent reminder beside the large target. Replaying this small
 * example never changes the lesson index or the physical state. */
export function Cue({n,state,pose,move,arrow,speed,teacherView}:{
  n:Size; state:string; pose:Pose; move?:Move; arrow:boolean; speed:number; teacherView?:View
}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const ctx=ref.current?.getContext('2d')
    if (!ctx) return
    const start=performance.now()
    let last=-100, raf=0
    const draw=(now:number)=>{
      raf=requestAnimationFrame(draw)
      if (now-last<38) return
      last=now
      const ms=(now-start)*Math.min(speed,1.4)%2650
      const t=ease(clamp((ms-445)/1160))
      const view=move ? teacherView ?? VIEW : {yaw:-0.03-0.72*t,pitch:0.18,roll:0}
      drawCube(ctx,208,208,{n,state,pose,view,move,twist:t,arrow:!!move && arrow && t<.97,
        highlight:!!move && arrow && t<.97,compact:true})
    }
    draw(start)
    return ()=>cancelAnimationFrame(raf)
  },[n,state,pose,move,arrow,speed,teacherView])
  return <canvas ref={ref} width="208" height="208" aria-hidden="true"/>
}
