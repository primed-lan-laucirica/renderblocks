import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { backdrop } from '@renderblocks/sneeze/backdrop'
import { burst, choo, pop, thud } from '@renderblocks/sneeze/sound'
import { DURATION, RELEASE, TOUCHDOWN, layout, motion, type Hop } from '@renderblocks/scene/journey'
import { landscape } from '@renderblocks/scene/landscape'
import { Circles } from './Models'
import { maxParts, movingPiece, stageOf } from './fractions'

export type Jump = Hop & { wind:number }

export function Stage({n,d,jump,sound,advance,land,finish}:{
  n:number, d:number, jump:Jump|null, sound:boolean, advance:()=>void, land:()=>void, finish:()=>void
}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const [view,resize]=useState(()=>layout(0,0))
  const [clock,tick]=useState<{jump:Jump,time:number}|null>(null)
  const [sky]=useState(()=>backdrop(stageOf(String(d))))
  const time=jump ? clock?.jump===jump ? clock.time : 0 : DURATION
  const frame=motion(jump ?? {from:n,to:n},time)
  const {size,floor,x,spacing,rise}=view
  const {position,camera,tilt,squash,lift,fraction}=frame
  const lower=jump ? Math.min(jump.from,jump.to) : n
  const {value,join}=jump ? movingPiece(lower,fraction) : {value:n,join:1}
  const width=size*frame.size
  const playChoo=useEffectEvent(()=>sound ? choo(BigInt(d))*1000 : RELEASE)
  const launch=useEffectEvent(()=>{ if(sound) burst() })
  const touchdown=useEffectEvent(()=>{
    if(sound) {
      thud(.7,.4)
      pop(.45)
    }
    land()
  })
  const done=useEffectEvent(finish)

  useLayoutEffect(()=>{
    const el=canvas.current!
    const measure=()=>{
      const next=layout(el.clientWidth,el.clientHeight)
      // A group can fill the square to its corners. Leave a gap to the last group.
      if(!next.rise) next.size=Math.min(next.size,next.spacing*1.38)
      resize(next)
    }
    const observer=new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return ()=>observer.disconnect()
  },[])

  // Stretch the anticipation to line up the release with the actual CHOO clip.
  useEffect(()=>{
    if(!jump) return
    const start=performance.now()
    let release=jump.to>jump.from ? 0 : RELEASE
    let last=0
    const run=(now:number)=>{
      const elapsed=Math.max(0,now-start)
      if(!release && elapsed>=jump.wind) release=elapsed+playChoo()
      const t=!release ? elapsed/jump.wind*RELEASE*.55
        : elapsed<release ? RELEASE*(jump.wind ? .55+.45*(elapsed-jump.wind)/(release-jump.wind) : elapsed/release)
        : RELEASE+elapsed-release
      if(last<RELEASE && t>=RELEASE && jump.to>jump.from) launch()
      if(last<TOUCHDOWN && t>=TOUCHDOWN) touchdown()
      if(t>=DURATION) return done()
      tick({jump,time:t})
      last=t
      handle=requestAnimationFrame(run)
    }
    let handle=requestAnimationFrame(run)
    return ()=>cancelAnimationFrame(handle)
  },[jump])

  const paint=useEffectEvent((now:number)=>{
    if(!canvas.current || !view.w || !view.h) return
    landscape(canvas.current,view,frame,maxParts(d),i=>String(i).replace('-','−')+'/'+d,g=>{
      sky(g,view.w,view.h,view.h,now/1000,Math.floor(Math.abs(camera)/d),frame.arc)
    },-maxParts(d))
  })
  useLayoutEffect(()=>{
    let handle:number
    const run=(t:number)=>{
      paint(t)
      handle=requestAnimationFrame(run)
    }
    handle=requestAnimationFrame(run)
    return ()=>cancelAnimationFrame(handle)
  },[])

  const echo=size*(rise ? .31 : .42)
  return <div className="fr-stage" data-motion={!jump?'rest':time<RELEASE?'inhale':time<TOUCHDOWN?'flight':'land'}>
    <canvas ref={canvas} aria-hidden="true"/>
    {lower>-maxParts(d) && <div className="fr-echo" style={{
      width:echo,left:x+(lower-1-camera)*spacing-echo/2,top:floor-rise-echo,
    }}><Circles n={lower-1} d={d}/></div>}
    {jump && <div className="fr-echo" style={{
      width:echo,left:x+(lower-camera)*spacing-echo/2,top:floor-rise-echo,opacity:fraction,
    }}><Circles n={lower} d={d}/></div>}
    <button aria-label="Sneeze on the fraction" disabled={n===maxParts(d)} onClick={advance} className="fr-main"
      style={{width,left:x+(position-camera)*spacing-width/2,top:floor-width-size*lift,
        transform:'rotate('+tilt+'deg) scale('+(1+squash*.45)+','+(1-squash)+')'}}>
      <Circles n={value} d={d} join={join}/>
    </button>
  </div>
}
