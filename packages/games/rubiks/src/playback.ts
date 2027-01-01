import { invert, turn, type Move } from './cube'
import { plan, sequenceAt, solve, stageRange, type Plan } from './solver'

export const MODES = ['Watch', 'Follow', 'Imitate', 'Repeat'] as const
export type Mode = typeof MODES[number]
export type Scope = 'move' | 'sequence' | 'stage' | 'all'
export interface Player {
  p: Plan
  index: number
  playing: boolean
  mode: Mode
  waiting: boolean
  confirmed: boolean
  live: boolean
  backwards: boolean
  single: boolean
  edit?: Move
  epoch: number
  loop: { begin: number; end: number; scope: Scope }
}

export function player(p: Plan, mode: Mode = 'Follow', epoch = 0): Player {
  return {p,index:0,playing:false,mode,waiting:false,confirmed:false,live:false,backwards:false,
    single:false,epoch,loop:{begin:0,end:p.sequences[0]?.end ?? 0,scope:'sequence'}}
}
export const done = (s: Player) => !s.backwards && !s.edit && s.index >= s.p.moves.length
export const selected = (s: Player) => sequenceAt(s.p,Math.max(0,Math.min(s.p.moves.length-1,s.index-Number(s.backwards))))
export const shown = (s: Player) => s.p.states[s.index+Number(s.waiting)]
export function jump(s: Player, index: number, playing = false): Player {
  return {...s,index:Math.min(s.p.moves.length,Math.max(0,index)),playing,waiting:false,
    confirmed:false,live:false,backwards:false,single:false,edit:undefined,epoch:s.epoch+1}
}
export function repeat(s: Player, scope: Scope, at: number, play = true): Player {
  at=Math.max(0,Math.min(s.p.moves.length-1,at))
  const j=sequenceAt(s.p,at)
  if (j<0) return s
  const seq=s.p.sequences[j]
  const span=scope==='move' ? {begin:at,end:at+1} :
    scope==='stage' ? stageRange(s.p,j) : scope==='all' ? {begin:0,end:s.p.moves.length} : {begin:seq.begin,end:seq.end}
  return {...jump(s,span.begin,play),mode:'Repeat',loop:{...span,scope}}
}
export function changeMode(s: Player, mode: Mode): Player {
  if (mode==='Repeat') return repeat(s,'sequence',Math.min(s.index,s.p.moves.length-1))
  return {...jump(s,done(s) ? 0 : s.index),mode}
}
export function restart(s: Player) {
  return jump(s,s.mode==='Repeat' ? s.loop.begin : 0)
}
export function toggle(s: Player) {
  if (!s.p.moves.length && !s.edit) return s
  if (done(s)) return {...restart(s),playing:true}
  return {...s,live:false,playing:!s.playing}
}
export function step(s: Player, direction: 1|-1): Player {
  // A manual seek is never a visual confirmation.
  const current=s.mode==='Imitate' && s.waiting ? jump(s,s.index+1) : s
  const base={...current,mode:s.mode==='Imitate' ? 'Follow' as const : s.mode}
  if (s.waiting && direction===1) return base
  const lo=s.mode==='Repeat' ? s.loop.begin : 0
  const hi=s.mode==='Repeat' ? s.loop.end : s.p.moves.length
  if (direction<0) {
    if (base.index<=lo) return jump(base,lo)
    return {...jump(base,base.index,true),backwards:true,single:true}
  }
  if (s.index>=hi) return jump(base,lo)
  if (s.playing && !s.backwards && !s.waiting && !s.edit) {
    if (s.mode==='Repeat' && s.index+1===hi) return jump(base,lo)
    return jump(base,s.index+1)
  }
  return {...jump(base,s.index,true),single:true}
}

/** Rebuild a paused, ready-to-play solution as the learner experiments
 * with the physical cube. A new tracked turn is not a mistake here. */
export function mirror(s:Player, state:string): Player {
  const p=state===s.p.start ? s.p : solve(state,s.p.size)
  return {...player(p,'Imitate',s.epoch+1),live:true}
}

export function manual(s: Player, move: Move): Player {
  const at=shown(s)
  return {...player(plan(s.p.size,at,[],false),'Follow',s.epoch+1),edit:move,playing:true}
}
export function finish(s: Player): Player {
  if (s.edit) return player(solve(turn(s.p.start,s.p.size,s.edit),s.p.size),'Follow',s.epoch+1)
  if (s.backwards) return jump(s,s.index-1)
  if (done(s)) return {...s,playing:false}
  if (s.mode==='Imitate' && !s.confirmed) return {...s,waiting:true}
  const next=s.index+1
  if (s.mode==='Repeat' && next>=s.loop.end) return jump(s,s.loop.begin,!s.single)
  return jump(s,next,next<s.p.moves.length && s.mode!=='Follow' && !s.single)
}
export function confirm(s: Player, observed: string): Player {
  if (s.mode!=='Imitate' || !s.playing || s.confirmed || done(s) || observed!==s.p.states[s.index+1]) return s
  const checked={...s,confirmed:true}
  return s.waiting ? finish(checked) : checked
}

export const mark=(m:Move)=>m.replace("'","′")
export const currentMove=(s:Player)=>s.edit ?? (s.backwards?invert(s.p.moves[s.index-1]):s.p.moves[s.index])
