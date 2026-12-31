import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, type PointerEvent } from 'react'
import { burst, choo, pop, thud } from '@renderblocks/sneeze/sound'
import { DURATION, RELEASE, TOUCHDOWN, layout, motion, smooth, type Hop } from '@renderblocks/scene/journey'
import { landscape } from '@renderblocks/scene/landscape'
import { atom } from './elements'
import { trail, type Step } from './steps'
import { transition } from './model'
import { drawAtom } from './atom'
import { sky } from './sky'

export type Jump = Hop & { wind:number, step:Step }
type Props = {
  z:number
  step:Step
  paused:boolean
  jump:Jump|null
  sound:boolean
  advance:()=>void
  land:()=>void
  finish:()=>void
}

export function Stage({z,step,paused,jump,sound,advance,land,finish}:Props) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const target=useRef<HTMLButtonElement>(null)
  const view=useRef(layout(0,0))
  const repaint=useRef(true)
  // One screen of travel, regardless of how many atomic numbers a hop spans.
  const world=useRef(z)
  const turn=useRef({yaw:0,pitch:0})
  const touch=useRef({x:0,y:0,id:-1,moved:false})
  const from=jump?.from??z,to=jump?.to??z
  const stride=jump?.step??step
  const route=useMemo(()=>trail(from,stride),[from,stride])
  const direction=Math.sign(to-from)
  const previous=Math.min(0,direction)-1
  const sequence=useMemo(()=>transition(atom(from),atom(to)),[from,to])
  const before=useMemo(()=>{
    const el=atom(route.at(previous))
    return el ? transition(el,el) : null
  },[route,previous])
  const takeoff=useEffectEvent(()=>sound ? choo(BigInt(from))*1000 : RELEASE)
  const launch=useEffectEvent(()=>{ if(sound) burst() })
  const touchdown=useEffectEvent(()=>{
    if(sound) { thud(.73,.34);pop(.33) }
    land()
  })
  const done=useEffectEvent(()=>{
    world.current+=direction
    finish()
  })

  const paint=useEffectEvent((now:number,elapsed:number)=>{
    const el=canvas.current,btn=target.current
    const {w,h,x,floor,size,spacing,rise}=view.current
    if(!el || !btn || !w || !h) return
    const frame=motion({from:0,to:direction},elapsed)
    const {camera,position,lift,tilt,squash,fraction}=frame
    const t=now/1000
    landscape(el,view.current,frame,route.high,i=>{
      const n=route.at(i)
      return n+' '+atom(n).symbol
    },g=>sky(g,w,h,(world.current+camera)*spacing,t),route.low)
    const g=el.getContext('2d')
    if(!g) return
    const r=size*frame.size/2
    const ox=x+(position-camera)*spacing,oy=floor-size*lift-r
    // Only the previous landing retains a small model. Adjacent number
    // markers are landmarks, never skip buttons.
    const preview=r*(rise?.26:.33)
    if(before && Math.abs(previous-camera)<1.48) {
      g.save()
      g.translate(x+(previous-camera)*spacing,floor-rise-preview)
      drawAtom(g,before,preview,1,t,turn.current)
      g.restore()
    }
    if(jump && fraction>.01) {
      const lower=Math.min(0,direction)
      const tiny=preview*fraction
      g.save()
      g.translate(x+(lower-camera)*spacing,floor-rise*smooth(Math.abs(lower-camera))-tiny)
      drawAtom(g,sequence,tiny,lower===0?0:1,t,turn.current)
      g.restore()
    }
    g.save()
    g.translate(ox,oy)
    g.rotate(tilt*Math.PI/180)
    g.scale(1+squash*.42,1-squash)
    drawAtom(g,sequence,r,frame.flight,t,turn.current)
    g.restore()
    btn.style.width=btn.style.height=size+'px'
    btn.style.transform='translate('+(ox-size/2)+'px,'+(oy-size/2)+'px)'
    el.dataset.motion=!jump?'rest':elapsed<RELEASE?'inhale':elapsed<TOUCHDOWN?'flight':'land'
  })

  useLayoutEffect(()=>{
    const el=canvas.current!
    const measure=()=>{
      const w=el.clientWidth,h=el.clientHeight
      const next=layout(w,h)
      next.rise=h>w*.9 ? h*.64 : 0
      next.size=next.rise ? Math.min(w*.8,h*.73) : Math.min(w*.607,h*.855)
      next.spacing=w*.374
      view.current=next
      repaint.current=true
    }
    const watch=new ResizeObserver(measure)
    watch.observe(el)
    measure()
    return ()=>watch.disconnect()
  },[])

  useEffect(()=>{
    if(paused) return
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    repaint.current=true
    const change=()=>{repaint.current=true}
    media.addEventListener('change',change)
    const start=performance.now()
    let last=0, lastFrame=-1000, handle=0
    let release=jump && jump.to>jump.from ? 0 : RELEASE
    const tick=(now:number)=>{
      if(document.hidden) { handle=requestAnimationFrame(tick);return }
      let time=DURATION
      if(jump) {
        const dt=Math.max(0,now-start)
        if(!release && dt>=jump.wind) release=dt+takeoff()
        time=!release ? dt/jump.wind*RELEASE*.55 :
          dt<release ? RELEASE*(jump.wind?.55+.45*(dt-jump.wind)/(release-jump.wind):dt/release) :
          RELEASE+dt-release
        if(last<RELEASE && time>=RELEASE && jump.to>jump.from) launch()
        if(last<TOUCHDOWN && time>=TOUCHDOWN) touchdown()
        if(time>=DURATION) { done();return }
        last=time
      }
      if(jump || repaint.current || (!media.matches && now-lastFrame>=31) || touch.current.id>=0) {
        paint(media.matches?0:now,time)
        repaint.current=false
        lastFrame=now
      }
      handle=requestAnimationFrame(tick)
    }
    handle=requestAnimationFrame(tick)
    return ()=>{
      media.removeEventListener('change',change)
      cancelAnimationFrame(handle)
    }
  },[jump,paused,from,to,stride])

  const down=(e:PointerEvent<HTMLButtonElement>)=>{
    if(!e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    touch.current={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
  }
  const move=(e:PointerEvent<HTMLButtonElement>)=>{
    const d=touch.current
    if(e.pointerId!==d.id) return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.moved && Math.hypot(dx,dy)<8) return
    const ratio=5/Math.max(view.current.size,100)
    turn.current.yaw+=dx*ratio
    turn.current.pitch-=dy*ratio
    repaint.current=true
    touch.current={x:e.clientX,y:e.clientY,id:e.pointerId,moved:true}
  }
  return <div className="pt-space" inert={paused}>
    <canvas ref={canvas} aria-hidden="true"/>
    <button ref={target} className="pt-orb" aria-label="Sneeze on the atom"
      onPointerDown={down} onPointerMove={move}
      onLostPointerCapture={()=>{touch.current.id=-1}}
      onClick={e=>{ if(e.detail===0 || !touch.current.moved) advance() }}/>
  </div>
}
