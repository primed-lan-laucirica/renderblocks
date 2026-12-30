import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { numberVoice, reading, type GameProps } from '@renderblocks/kernel'
import { WindowRoad } from '@renderblocks/sneeze/road'
import { say, setEffects, silence, sniff, wake, windup } from '@renderblocks/sneeze/sound'
import { Badge, Bar, Fraction, Value } from './Models'
import { Stage, type Jump } from './Stage'
import { maxParts, stageOf, stages, units, windows } from './fractions'
import './fractions.css'

function Play({services,d,back}:GameProps & {d:number,back:()=>void}) {
  const {storage}=services
  const [name,color]=units[d-1]
  const max=maxParts(d)
  const [sound,toggle]=useState(()=>storage.get('sound')!=='off')
  const [n,setN]=useState(1)
  const [jump,setJump]=useState<Jump|null>(null)
  const target=useRef(1)

  useEffect(()=>{
    const hide=()=>{ if(document.hidden) silence() }
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      silence()
    }
  },[])
  useEffect(()=>{ setEffects(sound) },[sound])

  function read(parts:number) {
    if(!sound || document.hidden) return
    const voice=numberVoice()
    say([...reading(parts,0,voice),'dividedBy',...reading(d,0,voice)])
  }
  function settle(parts:number) {
    setN(parts)
    services.progress.record({concept:'fractions',item:parts+'/'+d,how:'explore'})
    if(parts===target.current) read(parts)
  }
  function start(from:number,soon=false) {
    const dir=Math.sign(target.current-from)
    if(!dir) return setJump(null)
    if(sound) {
      if(dir>0) windup(BigInt(d))
      else sniff(BigInt(d))
    }
    setJump({from,to:from+dir,wind:dir>0 ? soon ? 280 : 620 : 0})
  }
  function step(dir:number) {
    const next=target.current+dir
    if(next<0 || next>max) return
    target.current=next
    if(sound) wake()
    if(!jump && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      settle(next)
    } else if(!jump) start(n)
  }
  function scrub(parts:number) {
    silence()
    target.current=parts
    setJump(null)
    setN(parts)
  }

  return <main className="fr-play" style={{'--unit':color} as CSSProperties}>
    <header>
      <button aria-label="Back" className="fr-round" onClick={back}>←</button>
      <h1>{name}</h1>
      <button className="fr-equation" aria-label={'Read '+n+'/'+d} onClick={()=>read(n)}>
        <Fraction n={n} d={d}/> <span>=</span> <Value n={n} d={d}/> <span>=</span>
        <b><Value n={n*100} d={d}/>%</b>
      </button>
      <button aria-label="Sound" className="fr-round" aria-pressed={sound} onClick={()=>{
        if(sound) silence()
        toggle(!sound)
        storage.set('sound',sound?'off':'on')
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M2 8h4l6-5v18l-6-5H2z"/>
          <path d={sound?'M15 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6'} fill="none" stroke="currentColor" strokeWidth="2"/>
        </svg>
      </button>
    </header>
    <Stage n={n} d={d} jump={jump} sound={sound} advance={()=>step(1)}
      land={()=>{if(jump) settle(jump.to)}} finish={()=>{if(jump) start(jump.to,true)}}/>
    <footer>
      <Bar n={n} d={d} pick={scrub}/>
      <div className="fr-controls">
        <button className="fr-sniff" aria-label="Sniff" onClick={()=>step(-1)} disabled={!n}>
          Sniff! <span>−</span><Fraction n={1} d={d}/>
        </button>
        <div className="fr-multiples">
          <label>{n} × 1/{d}
            <input aria-label="Multiples" aria-valuetext={n+'/'+d} type="range" min={0} max={max} value={n}
              onChange={e=>scrub(e.currentTarget.valueAsNumber)}/>
          </label>
          <div>{[0,3,6,9,12].map(i=><button key={i} onClick={()=>scrub(i*d)}>{i*d}/{d}</button>)}</div>
        </div>
        <button className="fr-sneeze" aria-label="Sneeze" onClick={()=>step(1)} disabled={n===max}>
          Sneeze! <span>+</span><Fraction n={1} d={d}/>
        </button>
        <button className="fr-round" aria-label="Reset" onClick={()=>scrub(1)}>↺</button>
      </div>
    </footer>
  </main>
}

export default function App({services}:GameProps) {
  const [screen,open]=useState<string|null>(null)
  useEffect(()=>services.onBack(()=>{
    if(!screen) return false
    open(null)
    return true
  }),[services,screen])
  if(screen) return <Play services={services} d={Number(screen)} back={()=>open(null)}/>
  return <WindowRoad title="Fractions" numberStages={false} windows={windows} stages={stages} stageOf={stageOf}
    name={w=>units[Number(w)-1][0]} color={w=>units[Number(w)-1][1]} thumb={w=><Badge d={Number(w)}/>}
    last={services.storage.get('window') ?? '1'} onExit={services.exitToHome}
    onOpen={w=>{
      services.storage.set('window',w)
      setEffects(services.storage.get('sound')!=='off')
      wake()
      open(w)
    }}/>
}
