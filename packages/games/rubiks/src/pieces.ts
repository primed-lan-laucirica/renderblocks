import { add, apply, cross, FACES, grid, indexAt, normal, poses, scale, solved, type Face, type Size, type Vec } from './cube'

export const CORNERS = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB']
export const EDGES = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR']
export function piece(n: Size, name: string, offset = 0): number[] {
  const sides = [...name] as Face[]
  let p: Vec = [0,0,0]
  for (const f of sides) p = add(p,scale(normal[f],n-1))
  if (offset) p = add(p,scale(cross(normal[sides[0]], normal[sides[1]]),offset))
  return sides.map(f => indexAt(n,p,f))
}
export const corners = (n: Size) => CORNERS.map(name => piece(n,name))
export const edges = EDGES.map(name => piece(3,name))
// On a 4×4 the two pieces on an edge are distinguishable even without
// fixed centres. Order their two colours by the handedness of the slot.
export const wings = EDGES.flatMap(name => [piece(4,name,1), piece(4,name,-1).reverse()])
export const centers = FACES.flatMap((_, f) => [5,6,9,10].map(i => 16*f + i))
export const read = (s: string, indices: number[]) => indices.map(i => s[i]).join('')
export const wingNames = wings.map(slot => read(solved(4),slot))
export const wingIDs = (s: string) => wings.map(slot => wingNames.indexOf(read(s,slot)))
export function parity(order: number[]) {
  let odd = 0
  for (let i = 0; i < order.length; i++) for (let j = i+1; j < order.length; j++) if (order[i] > order[j]) odd ^= 1
  return odd
}

const targets = new Map<Size,string[]>()
/** Work in the user's grip, without rotating the puzzle out of their
 * hands. Rename colours internally so moves stay in camera coordinates. */
export function canonical(s: string, n: Size) {
  if (n === 3) {
    const colors = FACES.map(f => grid(s,n,f)[4])
    if (new Set(colors).size !== 6) return ''
    return [...s].map(c => FACES[colors.indexOf(c)] ?? '?').join('')
  }
  if (!targets.has(n)) targets.set(n,poses.map(p => apply(solved(n),n,p)))
  let best = -1, target = ''
  for (const t of targets.get(n)!) {
    let score = 0
    for (let i = 0; i < t.length; i++) if (t[i] === s[i]) score += n === 4 && centers.includes(i) ? 4 : 1
    if (score > best) { best = score; target = t }
  }
  const colors = FACES.map(f => grid(target,n,f)[0])
  return [...s].map(c => FACES[colors.indexOf(c)] ?? '?').join('')
}

function orderOf(s: string, slots: number[][], names: string[]) {
  const ids: number[] = [], twists: number[] = []
  for (const slot of slots) {
    const v = read(s,slot)
    const id = names.findIndex(t => (t+t).includes(v))
    if (id < 0 || ids.includes(id)) return null
    ids.push(id)
    twists.push(v.indexOf(names[id][0]))
  }
  return { ids, twists }
}
export function cornerOrder(s: string, n: Size) {
  return orderOf(s,corners(n),CORNERS)
}
export type Problem = 'missing' | 'colors' | 'centres' | 'corners' | 'twist' | 'edges' | 'flip' | 'parity' | 'wings'
export const errors: Record<Problem,string> = {
  missing: 'Show all six faces',
  colors: 'Check the colour counts',
  centres: 'Check the six centre colours',
  corners: 'Check the corners or rotate a face',
  twist: 'A corner is twisted. Check the scan',
  edges: 'Check the edges or rotate a face',
  flip: 'An edge is flipped. Check the scan',
  parity: 'Two pieces disagree. Check the scan',
  wings: 'Check the paired edge colours',
}
const sum = (a: number[]) => a.reduce((s,v) => s+v,0)
/** Test physical reachability, beyond checking the six colour counts.
 * Even cubes have no fixed centre. A legal 4×4 may have odd wing parity. */
export function validate(state: string, n: Size): Problem | null {
  if (state.length !== 6*n*n || state.includes('?')) return 'missing'
  if (FACES.some(c => state.split(c).length-1 !== n*n)) return 'colors'
  const s = canonical(state,n)
  if (!s) return 'centres'
  const co = cornerOrder(s,n)
  if (!co) return 'corners'
  if (sum(co.twists)%3) return 'twist'
  if (n === 3) {
    const eo = orderOf(s,edges,EDGES)
    if (!eo) return 'edges'
    if (sum(eo.twists)%2) return 'flip'
    if (parity(eo.ids) !== parity(co.ids)) return 'parity'
  }
  if (n === 4) {
    const ids = wingIDs(s)
    if (ids.includes(-1) || new Set(ids).size !== 24) return 'wings'
    for (const color of FACES) if (centers.filter(i => s[i] === color).length !== 4) return 'centres'
  }
  return null
}

/** After pairing, taking one of each pair gives the same puzzle as a 3×3. */
export function reduced(s: string) {
  return FACES.map(f => {
    const side = grid(s,4,f)
    return [0,1,3,4,5,7,12,13,15].map(i => side[i]).join('')
  }).join('')
}
