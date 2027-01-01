import { apply, combine, complete, FACES, invert, moveFace, poseOf, possible, relative, reverse, scramble, slice, snapshots, solved, token, turn, type Move, type Pose, type Size } from './cube'
import { canonical, errors, validate } from './pieces'
import { layers, type Sequence } from './layers'
import { reduceFour } from './reduction'

export interface Plan {
  size: Size
  start: string
  sequences: (Sequence & { begin: number; end: number })[]
  moves: Move[]
  states: string[]
}
export function plan(size: Size, start: string, parts: Sequence[], requireSolution = true): Plan {
  const moves: Move[] = []
  const sequences = parts.filter(p => p.moves.length).map(p => {
    const begin = moves.length
    moves.push(...p.moves)
    return { ...p, begin, end: moves.length }
  })
  const states = snapshots(start,size,moves)
  if (requireSolution && !complete(states.at(-1)!,size)) throw Error('Could not verify every turn')
  return { size,start,sequences,moves,states }
}

/** Keep easy positions easy. Test the nearest three turns before running
 * a full lesson, including when a child just experimented on a solved cube. */
const finishes = new Map<Size,Map<string,Move[]>>()
function shortFinish(s: string, n: Size): Move[] | null {
  const moves = possible(n).filter(m=>n!==3 || !m.includes('w'))
  // A middle slice moves the fixed centers as a group. Normalize the
  // reference frame so a simple M/E/S swipe has a one-move answer.
  const key=(state:string)=>n===3 ? canonical(state,3) : state
  let near = finishes.get(n)
  if (!near) {
    near = new Map([[solved(n),[]]])
    for (const a of moves) near.set(key(turn(solved(n),n,a)),[invert(a)])
    for (const a of moves) for (const b of moves) {
      const at = key(apply(solved(n),n,[a,b]))
      if (!near.has(at)) near.set(at, [invert(b),invert(a)])
    }
    finishes.set(n,near)
  }
  const now = near.get(s)
  if (now) return now
  for (const a of moves) {
    const rest = near.get(key(turn(s,n,a)))
    if (rest) return [a,...rest]
  }
  return null
}

export function solve(start: string, n: Size): Plan {
  const issue = validate(start,n)
  if (issue) throw Error(errors[issue])
  if (complete(start,n)) return plan(n,start,[])
  const s = canonical(start,n)
  const direct = shortFinish(s,n)
  const parts = direct ? [{ stage: 'Finish', name: 'Last turns', moves: direct }] : n === 4 ? reduceFour(s) : layers(s,n)
  return plan(n,start,parts)
}

export function patterns(n: Size): Sequence[] {
  const lesson = (name: string, stage: string, alg: string) => ({ name, stage, moves:token(alg) })
  return [
    lesson('One turn', 'First turn', 'R'),
    lesson('Four turns', 'First corners', "R U R' U'"),
    lesson('Insert a corner', 'First corners', "R U R'"),
    ...(n === 3 ? [lesson('Middle slice','Slice turns','M')] : []),
    ...(n === 4 ? [
      lesson('Inside slice', 'Centers', '2R'),
      lesson('Center cycle','Centers',"U 2R 2U 2R' U' 2R 2U' 2R'"),
      lesson('Edge cycle','Pair edges',"U R 2U R' U' R 2U' R'"),
    ] : []),
    ...(n !== 2 ? [
      lesson('Insert an edge','Middle layer',"U R U' R' U' F' U F"),
      lesson('Make a cross','Top cross',"F R U R' U' F'"),
    ] : []),
    lesson('Sune','Top face',"R U R' U R U2 R'"),
    lesson('Cycle corners','Place corners',"R' F R' B2 R F' R' B2 R2"),
    ...(n !== 2 ? [lesson('Cycle edges','Place edges',"R U' R U R U R U' R' U' R2")] : []),
  ]
}
export function lesson(n: Size, index: number) {
  const part = patterns(n)[index]
  return plan(n,apply(solved(n),n,reverse(part.moves)),[part])
}
export function mixed(n: Size, count?: number) {
  return solve(apply(solved(n),n,scramble(n,count ?? (n === 2 ? 12 : n === 3 ? 23 : 36))),n)
}
export function sequenceAt(p: Plan, i: number) {
  return p.sequences.findIndex(a => i >= a.begin && i < a.end)
}
export function stageRange(p: Plan, index: number) {
  const stage = p.sequences[index].stage
  const list = p.sequences.filter(part => part.stage === stage)
  return { begin: list[0].begin, end: list.at(-1)!.end }
}

export function correction(p: Plan, index: number, wrong: Move) {
  const at = turn(p.states[index],p.size,wrong)
  const expected=p.moves[index]
  // A child may stop halfway through a double turn. Show only what
  // remains, in the same direction, instead of undoing their progress.
  const delta=combine([invert(wrong),expected])
  const partial=delta.length===1 && expected.endsWith('2')
  const resume=index+Number(partial)
  const remaining = p.sequences.filter(q => q.end > resume).map(q => ({ ...q, moves:q.moves.slice(Math.max(0,resume-q.begin)) }))
  if (partial) return plan(p.size,at,[{stage:'One more turn',name:'Finish the half turn',moves:delta},...remaining])
  return plan(p.size,at,[{stage:'Back on track', name:'Undo this turn', moves:[invert(wrong)]}, ...remaining])
}

/** Match notation to the face actually facing the learner after a regrip. */
export function orientedMove(m: Move, pose: Pose) {
  return relative(m, poseOf(pose))
}
export function faceName(m: Move) {
  if (slice(m)) return ({M:'Middle',E:'Equator',S:'Standing'} as Record<string,string>)[m[0]]+' slice'
  const side = ['Top','Right','Front','Bottom','Left','Back'][FACES.indexOf(moveFace(m))]
  return (m.startsWith('2') ? 'Inner ' : m.includes('w') ? 'Wide ' : '') + side.toLowerCase()
}
