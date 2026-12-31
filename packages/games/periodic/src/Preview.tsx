import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { drawAtom } from './atom'
import type { Atom } from './elements'
import { neutrons, quantity, type Mode } from './experiment'
import { ionSymbol, charge, signed } from './ions'
import { transition } from './model'
import './preview.css'

// A static pose shared by all three samples keeps differences countable
// while a finger moves. No audio, flying particles or progress events.
function Sample({el,mode}:{el:Atom,mode:Mode}) {
  const ref=useRef<HTMLCanvasElement>(null)
  const nuclear=mode==='protons'||mode==='neutrons'
  useLayoutEffect(()=>{
    const canvas=ref.current!
    const ctx=canvas.getContext('2d')
    if(!ctx) return
    const mid=canvas.width/2
    ctx.setTransform(1,0,0,1,mid,mid)
    ctx.clearRect(-mid,-mid,mid*2,mid*2)
    drawAtom(ctx,transition(el,el),mid*.99,1,0,{yaw:.3,pitch:0},+nuclear,+nuclear,+(mode==='electrons'))
  },[el,nuclear,mode])
  return <canvas width="432" height="432" ref={ref}/>
}

function Outcome({el,mode}:{el:Atom,mode:Mode}) {
  if(mode==='neutrons') return <span>{el.z} + {neutrons(el)} = <b>{el.mass}</b></span>
  if(mode==='electrons') return <span>{el.z} − {el.electrons} = <b>{signed(charge(el))}</b></span>
  if(mode==='protons') return <span>{el.symbol}-{el.mass} · <b>{signed(charge(el))}</b></span>
  return <span className="pt-pops">
    {el.shells.map((n,i)=><b key={i}>{n}</b>)}
  </span>
}

type Props={now:Atom,left?:Atom,right?:Atom,mode:Mode}
export function Preview({now,left,right,mode}:Props) {
  const origin=quantity(now,mode)
  return <div className="pt-preview" aria-hidden="true">
    {[left,now,right].map((el,i)=>{
      const heading=['Sniff','Now','Sneeze'][i]
      if(!el) return <div className="pt-option pt-blank" key={i}>{heading}<br/>—</div>
      const n=quantity(el,mode)
      const particle=mode==='neutrons'||mode==='electrons'||mode==='protons'
      const unit=particle?(n===1?mode.slice(0,-1):mode):''
      const title=mode==='neutrons'?el.symbol+'-'+el.mass:mode==='electrons'?ionSymbol(el):el.name
      return <div className="pt-option" key={i} data-z={el.z} data-value={n}
        style={{'--family':el.color} as CSSProperties}>
        <div className="pt-which">{heading} {i!==1 && signed(n-origin)}</div>
        <div className="pt-figure"><strong>{n}</strong>{unit && <small>{unit}</small>}</div>
        <div className="pt-target">{title}</div>
        <div className="pt-model"><Sample el={el} mode={mode}/></div>
        <div className="pt-outcome"><Outcome mode={mode} el={el}/></div>
      </div>
    })}
  </div>
}
