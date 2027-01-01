import { apply, FACES, grid, permutation, poses, possible, reverse, turn, type Face, type Move, type Pose, type Size } from './cube'

export type Observation = Partial<Record<Face,string>>
export type Tracking = 'lost' | 'uncertain' | 'aligned' | 'regrip' | 'hidden' | 'correct' | 'unexpected' | 'turned' | 'unmatched'
export interface Reading {
  status: Tracking
  state: string
  pose: Pose
  move?: Move
}
type Projection = { pose: Pose; indices: Record<Face, number[]> }
const tables = new Map<Size,Projection[]>()
function projections(n: Size) {
  if (!tables.has(n)) tables.set(n,poses.map(pose => {
    const source = permutation(n,reverse(pose))
    const indices = Object.fromEntries(FACES.map((f,i) => [f,source.slice(i*n*n,(i+1)*n*n)])) as Record<Face,number[]>
    return {pose,indices}
  }))
  return tables.get(n)!
}
export function observe(state: string, n: Size, pose: Pose, faces: Face[] = ['F']): Observation {
  const s = apply(state,n,pose)
  return Object.fromEntries(faces.map(f => [f, grid(s,n,f)]))
}
export function signature(view: Observation) {
  return FACES.map(f => view[f] ? f + view[f] : '').join('')
}

/** Infer only from stable visible evidence. The expected move is used to
 * label a confirmed result, never to break a tie with a different move. */
export class Tracker {
  state: string
  size: Size
  pose: Pose
  candidates?: Set<string>
  private alternatives: { move: Move; state: string }[] = []
  constructor(state: string, n: Size, pose: Pose = []) {
    this.state = state
    this.size = n
    this.pose = pose
  }
  read(view: Observation, expected?: Move): Reading {
    const n = this.size
    const faces = FACES.filter(f => view[f])
    const result = (status: Tracking, move?: Move) => ({status,state:this.state,pose:this.pose,move})
    if (!faces.length || faces.some(f => view[f]!.length !== n*n || view[f]!.includes('?'))) return result('lost')
    const options = projections(n)
    const matches = (s: string, p: Projection) => {
      for (const f of faces) {
        const v = view[f]!, indices = p.indices[f]
        for (let j = 0; j < indices.length; j++) if (v[j] !== s[indices[j]]) return false
      }
      return true
    }
    const old = options.find(p => p.pose.join() === this.pose.join())!
    const steady = options.filter(p => matches(this.state,p))
    if (steady.length) {
      this.candidates = undefined
      if (steady.includes(old)) {
        const hidden = expected && matches(turn(this.state,n,expected),old)
        return result(hidden ? 'hidden' : 'aligned')
      }
      // A turn facing the lens can look identical to rolling the
      // whole puzzle. Ask for a second side before changing the grip.
      if (expected && matches(turn(this.state,n,expected),old)) return result('hidden')
      if (steady.length !== 1) return result('uncertain')
      this.pose = steady[0].pose
      return result('regrip')
    }
    if (!this.alternatives.length) this.alternatives = possible(n).map(move => ({move,state:turn(this.state,n,move)}))
    const hits = this.alternatives.map(candidate => ({
      ...candidate, poses:options.filter(p => matches(candidate.state,p)),
    })).filter(h => h.poses.length)
    if (!hits.length) {
      this.candidates = undefined
      return result('unmatched')
    }
    // Intersect compatible turns across consecutive viewpoints if a single
    // face is insufficient. An unchanged grip is stronger evidence than
    // a hypothesis requiring both a turn and a simultaneous regrip.
    const prior = this.candidates
    const narrowed = prior && hits.filter(h => prior.has(h.move))
    const active = narrowed?.length ? narrowed : hits
    const here = active.filter(h => h.poses.includes(old))
    const choices = here.length ? here : active
    if (choices.length !== 1) {
      this.candidates = new Set(active.map(h => h.move))
      return result('uncertain')
    }
    const hit = choices[0]
    if (!here.length && hit.poses.length !== 1) return result('uncertain')
    this.pose = here.length ? old.pose : hit.poses[0].pose
    this.state = hit.state
    this.alternatives = []
    this.candidates = undefined
    return result(!expected ? 'turned' : hit.move === expected ? 'correct' : 'unexpected',hit.move)
  }
}
