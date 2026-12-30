import { useRef, useState } from 'react'
import { Journey } from './JourneyStage'
import type { Hop } from '@renderblocks/scene/journey'
import { Figure } from './Figures'
import { activities, initial, measure, type Sequence } from './sequences'

export function Sequences({ pick }: { pick: (i:number)=>void }) {
  return <div className="geo-list geo-sequences">{activities.map(({id,name,hint,preview},i) =>
    <button key={id} aria-label={name} onClick={()=>pick(i)}>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        <Figure id={id} state={{...initial(id), step:preview}} mini/>
      </svg>
      <b>{name}</b><small>{hint}</small>
    </button>)}</div>
}

// Give the first twenty constructions room to be picked individually, even
// on journeys that go up to 10,000. Short journeys stay linear throughout.
function stepPosition(n:number) {
  return n<=20 ? n : 20 + 20*Math.log10(n/20)
}

function Slider({ label, value, max, set, polygon=false }: {
  label:'Turn'|'Length'|'Step', value:number, max:number, set:(n:number)=>void, polygon?:boolean
}) {
  const step=label==='Step'
  const graduated=step && max>40
  const min=step ? 0 : 1
  const position=graduated ? stepPosition(value) : value
  const end=graduated ? stepPosition(max) : max
  const display=value+(label==='Turn'?'°':polygon?' · '+(value+3)+' sides':'')
  function change(pos:number) {
    const next=graduated && pos>20 ? Math.round(20*10**((pos-20)/20)) : Math.round(pos)
    if (next!==value) set(next)
  }
  return <div className={'geo-row geo-slider'+(step?' geo-step':'')}>
    {!step && <button aria-label={'Decrease '+label} disabled={value===min} onClick={()=>set(value-1)}>−</button>}
    <label>
      <span>{label} <b>{display}</b></span>
      <input type="range" aria-label={step?'Jump to step':label} aria-valuetext={display}
        min={min} max={end} step={graduated?'any':1} value={position}
        style={{backgroundSize:100*(position-min)/(end-min)+'% 8px, 100% 8px'}}
        onChange={e=>change(e.currentTarget.valueAsNumber)}
        onKeyDown={e=>{
          if (!graduated) return
          const delta=['ArrowRight','ArrowUp'].includes(e.key) ? 1 : ['ArrowLeft','ArrowDown'].includes(e.key) ? -1 : 0
          if (!delta) return
          e.preventDefault()
          set(Math.max(0,Math.min(max,value+delta)))
        }}/>
    </label>
    {!step && <button aria-label={'Increase '+label} disabled={value===max} onClick={()=>set(value+1)}>+</button>}
  </div>
}

export function SequencePlay({ index, state, update, sound }: {
  index:number, state:Sequence, update:(change:Partial<Sequence>)=>void, sound:boolean
}) {
  const {id,max}=activities[index]
  const {step,angle,length}=state
  const [hop,fly]=useState<Hop|null>(null)
  const [result,detail]=measure(id,hop ? {...state,step:hop.to} : state)
  const whoosh=useRef<HTMLAudioElement>(null)
  const impact=useRef<HTMLAudioElement>(null)
  const choo=useRef<HTMLAudioElement>(null)
  const sniff=useRef<HTMLAudioElement>(null)
  function play(clip:HTMLAudioElement|null, volume:number) {
    if (!sound || !clip) return
    clip.currentTime=0
    clip.volume=volume
    void clip.play().catch(()=>{})
  }
  function start(from:number, direction:number) {
    play(direction>0 ? choo.current : sniff.current,.48)
    fly({from,to:from+direction})
  }
  // The requested step can run ahead of the camera. Finish every hop,
  // including repeated fast taps, before resting at the requested step.
  function advance(direction:number) {
    if (step+direction<0 || step+direction>max) return
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (!hop) start(step,direction)
    } else play(direction>0 ? choo.current : sniff.current,.48)
    update({step:step+direction})
  }
  function finish() {
    if (hop && hop.to!==step) start(hop.to,Math.sign(step-hop.to))
    else fly(null)
  }
  function jump(change:Partial<Sequence>) {
    fly(null)
    for (const clip of [choo,sniff,whoosh,impact]) clip.current?.pause()
    update(change)
  }
  return <div className="geo-sequence">
    {sound && <>
      <audio ref={choo} preload="auto" src="/games/sneeze/sfx/choo3.mp3"/>
      <audio ref={sniff} preload="auto" src="/games/sneeze/sfx/sniff1.mp3"/>
      <audio ref={whoosh} preload="auto" src="/games/shared/sfx/whoosh.mp3"/>
      <audio ref={impact} preload="auto" src="/games/magcubes/sfx/click3.mp3"/>
    </>}
    <div className="geo-reading">
      <strong aria-live="polite">{result}</strong>
      <p>{detail}</p>
    </div>
    <Journey id={id} state={state} hop={hop} max={max}
      onRelease={()=>play(whoosh.current,.21)} onLand={()=>play(impact.current,.32)}
      onFinish={finish} advance={()=>advance(1)}/>
    <section>
      {(id==='angle'||id==='draw'||id==='rotate') && <Slider label="Turn" max={180} value={angle} set={v=>jump({angle:v})}/>}
      {(id==='draw'||id==='move'||id==='add') && <Slider label="Length" max={15} value={length} set={v=>jump({length:v})}/>}
      <div className="geo-row geo-actions">
        <button aria-label="Undo step" disabled={!step} onClick={()=>advance(-1)}>↶</button>
        <button className="geo-go" disabled={step===max} onClick={()=>advance(1)}>Sneeze!</button>
        <button aria-label="Reset steps" disabled={!step} onClick={()=>jump({step:0})}>↺</button>
      </div>
      <Slider label="Step" value={step} max={max} polygon={id==='polygon'} set={v=>jump({step:v})}/>
    </section>
  </div>
}
