import { useRef } from 'react'
import { Board } from './Board'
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

function Setting({ angle=false, value, set }: {angle?:boolean,value:number,set:(v:number)=>void}) {
  const label = angle ? 'Turn' : 'Length'
  const max = angle ? 180 : 15
  const presets = angle ? [1,5,10,15,18,20,24,30,36,40,45,60,72,90,108,120,135,144,150,160,180]
    : Array.from({length:max},(_,i)=>i+1)
  if (!presets.includes(value)) presets.push(value)
  return <div className="geo-row">
    <button aria-label={'Decrease '+label} disabled={value===1} onClick={()=>set(value-1)}>−</button>
    <select aria-label={label} value={value} onChange={e=>set(Number(e.target.value))}>
      {presets.sort((a,b)=>a-b).map(n=><option key={n} value={n}>{label} {n}{angle?'°':''}</option>)}
    </select>
    <button aria-label={'Increase '+label} disabled={value===max} onClick={()=>set(value+1)}>+</button>
  </div>
}

export function SequencePlay({ index, state, update, sound }: {
  index:number, state:Sequence, update:(change:Partial<Sequence>)=>void, sound:boolean
}) {
  const {id,name,max}=activities[index]
  const {step,angle,length}=state
  const [result,detail]=measure(id,state)
  const choo=useRef<HTMLAudioElement>(null)
  const sniff=useRef<HTMLAudioElement>(null)
  const jumps=id==='polygon' ? [0,1,2,3,5,7,9,17,47,97,497,997] :
    [0,1,2,3,4,5,10,20,50,100,360,500,1000,5000,10000].filter(n=>n<=max)
  function advance(direction:number) {
    const clip=direction>0 ? choo.current : sniff.current
    if (sound && clip) {
      choo.current?.pause()
      sniff.current?.pause()
      clip.currentTime=0
      clip.volume=.45
      void clip.play().catch(()=>{})
    }
    update({step:step+direction})
  }
  return <div className="geo-work geo-sequence">
    <Board label={name}><Figure id={id} state={state}/></Board>
    <section>
      {sound && <>
        <audio ref={choo} preload="auto" src="/games/sneeze/sfx/choo3.mp3"/>
        <audio ref={sniff} preload="auto" src="/games/sneeze/sfx/sniff1.mp3"/>
      </>}
      <h2>{name}</h2>
      <strong aria-live="polite">{result}</strong>
      <p>{detail}</p>
      {(id==='angle'||id==='draw'||id==='rotate') && <Setting angle value={angle} set={v=>update({angle:v})}/>}
      {(id==='draw'||id==='move'||id==='add') && <Setting value={length} set={v=>update({length:v})}/>}
      <div className="geo-row">
        <button aria-label="Undo step" disabled={!step} onClick={()=>advance(-1)}>↶</button>
        <button className="geo-go" disabled={step===max} onClick={()=>advance(1)}>Sneeze!</button>
        <button aria-label="Reset steps" disabled={!step} onClick={()=>update({step:0})}>↺</button>
      </div>
      <select aria-label="Jump to step" value={step} onChange={e=>update({step:Number(e.target.value)})}>
        {[...new Set([...jumps,step,max])].sort((a,b)=>a-b).map(n =>
          <option key={n} value={n}>Step {n}{id==='polygon'?' · '+(n+3)+' sides':''}</option>)}
      </select>
    </section>
  </div>
}
