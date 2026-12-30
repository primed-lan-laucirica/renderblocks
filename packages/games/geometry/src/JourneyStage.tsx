import { memo, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { Figure } from './Figures'
import { DURATION, RELEASE, TOUCHDOWN, layout, motion, smooth, type Hop } from '@renderblocks/scene/journey'
import { landscape } from '@renderblocks/scene/landscape'
import type { Operation, Sequence } from './sequences'

const Model = memo(function Model({id, step, angle, length, fraction=1, mini=false}: Sequence & {
  id:Operation, fraction?:number, mini?:boolean
}) {
  return <svg viewBox="0 0 400 400" aria-hidden="true">
    <Figure id={id} state={{step,angle,length}} fraction={fraction} mini={mini}/>
  </svg>
})

export function Journey({id,state,hop,max,onRelease,onLand,onFinish,advance}: {
  id:Operation, state:Sequence, hop:Hop|null, max:number, onRelease:()=>void, onLand:()=>void,
  onFinish:()=>void, advance:()=>void
}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const [view,resize]=useState(()=>layout(0,0))
  const [clock,tick]=useState<{hop:Hop, elapsed:number}|null>(null)
  const release=useEffectEvent(onRelease)
  const land=useEffectEvent(onLand)
  const finish=useEffectEvent(onFinish)
  useLayoutEffect(()=>{
    const el=canvas.current!
    const measure=()=>resize(layout(el.clientWidth,el.clientHeight))
    const ro=new ResizeObserver(measure)
    ro.observe(el)
    measure()
    return ()=>ro.disconnect()
  },[])
  useEffect(()=>{
    if(!hop) return
    const start=performance.now()
    let last=0
    function draw(now:number) {
      if(!hop) return
      const elapsed=now-start
      if(last<RELEASE && elapsed>=RELEASE) release()
      if(last<TOUCHDOWN && elapsed>=TOUCHDOWN) land()
      last=elapsed
      if(elapsed>=DURATION) return finish()
      tick({hop,elapsed})
      handle=requestAnimationFrame(draw)
    }
    let handle=requestAnimationFrame(draw)
    return ()=>cancelAnimationFrame(handle)
  },[hop])
  const elapsed=hop ? clock?.hop===hop ? clock.elapsed : 0 : DURATION
  const {from,to}=hop ?? {from:state.step,to:state.step}
  const frame=motion({from,to},elapsed)
  useLayoutEffect(()=>{
    if(canvas.current) landscape(canvas.current,view,frame,max)
  },[frame,view,max])
  const {size,spacing,x,floor,rise}=view
  const {camera,position,squash,lift,tilt,flight}=frame
  const width=size*frame.size
  const higher=Math.max(from,to)
  const fraction=hop?frame.fraction:1
  return <div className="geo-travel" data-motion={!hop?'rest':elapsed<RELEASE?'inhale':elapsed<TOUCHDOWN?'flight':'land'}>
    <canvas ref={canvas} aria-hidden="true"/>
    {[higher-2,higher-1].map(n=>{
      if(n<0) return null
      const away=smooth(Math.abs(n-camera))
      const scale=size*(.95-(rise ? .63 : .45)*away)
      const opacity=!hop ? (n===higher-1 ? .86 : 0) : n===higher-2 ? .78*smooth(2-Math.abs(n-camera)) :
        .78*(from<to?smooth(flight*4):smooth((1-flight)*4))
      if (opacity===0) return null
      return <div key={n} className="geo-echo" style={{
        width:scale, left:x+(n-camera)*spacing-scale/2, top:floor-rise*away-scale, opacity
      }}>
        <Model id={id} {...state} step={n} mini/>
      </div>
    })}
    <button className="geo-traveller" aria-label="Sneeze on the shape" disabled={state.step===max}
      onClick={advance} style={{
        width, height:width, left:x+(position-camera)*spacing-width/2, top:floor-width-size*lift,
        transform:'rotate('+tilt+'deg) scale('+(1+squash*.45)+','+(1-squash)+')'
      }}>
      <Model id={id} {...state} step={fraction===0 ? higher-1 : higher} fraction={fraction||1}/>
    </button>
  </div>
}
