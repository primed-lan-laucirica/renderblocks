import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { apply, COLORS, grid, reverse, solved, type Face, type Pose, type Size } from './cube'
import { Btn, Icon, type SymbolName } from './Icons'
import { done, jump, mark, MODES, repeat, restart, selected, step, toggle, type Mode, type Player, type Scope } from './playback'
import { patterns, orientedMove, type Plan } from './solver'
import { Mini } from './Teacher'

export type Panel = 'Lessons' | 'Solution' | 'Settings'
export type Update = (s:Player)=>void
const symbols:Record<Mode,SymbolName>={Watch:'watch',Follow:'follow',Imitate:'imitate',Repeat:'repeat'}
export function Sizes({n,onSize}:{n:Size; onSize:(n:Size)=>void}) {
  return <div className="rk-sizes rk-group" aria-label="Cube size">{([2,3,4] as const).map(k=>
    <button key={k} aria-pressed={n===k} onClick={()=>onSize(k)}>{k}×{k}</button>)}</div>
}
export function Sheet({title,close,children}:{title:Panel; close:()=>void; children:ReactNode}) {
  return <div className="rk-curtain" onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section role="dialog" aria-modal="true" aria-label={title} className={'rk-sheet rk-'+title.toLowerCase()}>
      <div className="rk-sheet-h"><Icon name={title==='Lessons'?'lessons':title==='Solution'?'stages':'settings'}/>
        <h2>{title}</h2><Btn icon="close" label={'Close '+title} onClick={close}/></div>
      <div className="rk-sheet-content">{children}</div>
    </section>
  </div>
}
type LessonChoice = 'free' | 'mix' | 'manual' | number
export function Lessons({n,onSelect}:{n:Size;onSelect:(value:LessonChoice)=>void}) {
  return <>
    <div className="rk-row">
      <Btn icon="cube" label="Free play" onClick={()=>onSelect('free')}>Free play</Btn>
      <Btn icon="mix" label="Full solve" onClick={()=>onSelect('mix')}>Full solve</Btn>
      <Btn icon="edit" label="Enter cube" onClick={()=>onSelect('manual')}>Enter cube</Btn>
    </div>
    <div className="rk-patterns">
      {patterns(n).map((p,i)=>
        <button key={p.name} onClick={()=>onSelect(i)}>
          <Mini n={n} state={apply(solved(n),n,reverse(p.moves))} move={p.moves[0]}/>
          <strong>{p.name}</strong>
          <small>{p.moves.length} {i===0 || p.moves.length===1?'turn':'turns'}</small>
        </button>)}
    </div>
  </>
}

function SequenceName({p,i}:{p:Plan; i:number}) {
  const q=p.sequences[i]
  if (!q.name.includes(' · ')) return <>{q.name}</>
  const target=p.states.at(-1)!
  return <span className="rk-pieces" aria-label={q.name}>
    {q.name.split(' · ').map(f=>
      <i key={f} style={{background:COLORS[grid(target,p.size,f as Face)[0]]}}/>)}
  </span>
}
const scopes:Scope[]=['move','sequence','stage','all']
export function Solution({s,pose,notation,update}:{s:Player;pose:Pose;notation:boolean;update:Update}) {
  const active=selected(s), p=s.p
  const focus=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{focus.current?.scrollIntoView({block:'nearest'})},[])
  const at=done(s)?p.moves.length-1:s.index
  return <>
    <div className="rk-loops">
      <Icon name="repeat"/>
      {scopes.map(k=><button className="rk-btn" key={k} aria-pressed={s.mode==='Repeat' && s.loop.scope===k}
        aria-label={'Repeat '+k} onClick={()=>update(repeat(s,k,at))}>{k}</button>)}
    </div>
    <div className="rk-seqs">
      {p.sequences.map((q,i)=>
        <div key={q.begin}>
          {p.sequences[i-1]?.stage!==q.stage && <div className="rk-stage-h">
            <strong>{q.stage}</strong>
            <Btn icon="repeat" label={'Loop '+q.stage} onClick={()=>update(repeat(s,'stage',q.begin))}/>
          </div>}
          <div className="rk-alg">
            <button ref={i===active?focus:undefined} className="rk-choose" aria-current={i===active}
              onClick={()=>update(jump({...s,mode:s.mode==='Watch'?'Watch':'Follow'},q.begin))}>
              <Mini n={p.size} state={p.states[q.end]} pose={pose} small/>
              <span><b><SequenceName p={p} i={i}/></b>
                <small>{notation ? q.moves.map(m=>mark(orientedMove(m,pose))).join(' ') : q.moves.length+' turns'}</small>
              </span><em>{q.begin+1}–{q.end}</em>
            </button>
            <Btn icon="repeat" label={'Repeat sequence '+(i+1)} onClick={()=>update(repeat(s,'sequence',q.begin))}/>
          </div>
        </div>)}
    </div>
  </>
}

type RibbonProps={s:Player; pose:Pose; notation:boolean; update:Update; show:()=>void}
export function Ribbon({s,pose,notation,update,show}:RibbonProps) {
  const j=selected(s),q=s.p.sequences[j]
  const target=useRef<HTMLButtonElement>(null)
  const i=s.index-Number(s.backwards)
  useLayoutEffect(()=>{
    const el=target.current, parent=el?.parentElement
    if (el && parent) parent.scrollLeft=el.offsetLeft-parent.clientWidth/2+el.offsetWidth/2
  },[i,j,notation])
  if (!q) return null
  const seek=(k:number)=>{
    if (s.mode==='Repeat') return update(repeat(s,s.loop.scope,k))
    update(jump({...s,mode:s.mode==='Imitate'?'Follow':s.mode},k))
  }
  return <div className="rk-ribbon">
    <Btn className="rk-step-count" label="Solution" icon="stages" onClick={show}>
      <b>{Math.min(i+1,s.p.moves.length)}<span> / {s.p.moves.length}</span></b>
    </Btn>
    <div className="rk-moves">{q.moves.map((m,k)=>{
      const at=q.begin+k
      return <button ref={at===i?target:undefined} key={at} aria-label={'Move '+(at+1)}
        aria-current={at===i?'step':undefined} className={at<i?'past':''} onClick={()=>seek(at)}>
        {notation?mark(orientedMove(m,pose)):at<i?<Icon name="check" size={17}/>:k+1}
      </button>
    })}</div>
    <button className="rk-loop" onClick={show} aria-label="Choose a sequence to repeat">
      {s.mode==='Repeat'?<><Icon name="repeat" size={18}/><span>{s.loop.scope}</span></>:
        <><span><SequenceName p={s.p} i={j}/></span><Icon name="up" size={15}/></>}
    </button>
  </div>
}

interface BarProps {
  s:Player
  update:Update
  onMode:(m:Mode)=>void
  speed:number
  setSpeed:(v:number)=>void
  onMix:()=>void
}
export function Speed({speed,setSpeed}:Pick<BarProps,'speed'|'setSpeed'>) {
  return <label className="rk-speed">
    <Icon name="speed" size={20}/>
    <input type="range" min="0.25" max="2.5" step="0.05" value={speed} aria-label="Animation speed"
      onChange={e=>setSpeed(Number(e.target.value))}/>
    <b>{Number(speed.toFixed(2))}×</b>
  </label>
}
export function Bar({s,update,onMode,speed,setSpeed,onMix}:BarProps) {
  const empty=!s.p.moves.length, finished=done(s)
  return <footer className="rk-bar">
    <div className="rk-modes rk-group">
      {MODES.map(m=><button key={m} onClick={()=>onMode(m)} disabled={m==='Repeat' && empty}
        aria-pressed={s.mode===m} aria-label={m}><Icon name={symbols[m]} size={21}/><span>{m}</span></button>)}
    </div>
    <div className="rk-transport">
      <Btn label="Restart" icon="restart" onClick={()=>update(restart(s))} disabled={empty}/>
      <Btn label="Previous" icon="prev" onClick={()=>update(step(s,-1))} disabled={empty || (!s.index && !s.playing)}/>
      {empty && !s.edit ? <Btn label="Shuffle cube" className="rk-play" icon="mix" onClick={onMix}/> :
        <Btn label={s.playing?'Pause':finished?'Replay':'Play'} icon={s.playing?'pause':finished?'restart':'play'} className="rk-play"
          onClick={()=>update(toggle(s))}/>}
      <Btn label="Next" icon="next" onClick={()=>update(step(s,1))} disabled={empty || finished}/>
    </div>
    <Speed speed={speed} setSpeed={setSpeed}/>
  </footer>
}
