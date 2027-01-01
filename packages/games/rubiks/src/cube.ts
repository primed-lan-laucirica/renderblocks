/** Shared integer geometry for the simulator, solver, camera and teacher.
 * A state is six row-major grids as viewed from OUTSIDE the cube.
 * Coordinates are doubled so both odd and even cubes rotate exactly. */
export type Size = 2 | 3 | 4
export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const
export type Face = typeof FACES[number]
export type Vec = [number, number, number]
export type Move = string
export type Pose = Move[]
export const COLORS: Record<string, string> = {
  U: '#ffda23', R: '#ff7914', F: '#05b776', D: '#f8fbff', L: '#ed354e', B: '#2374ed', '?': '#495672',
}
export const COLOR_NAMES: Record<string, string> = { U: 'Yellow', R: 'Orange', F: 'Green', D: 'White', L: 'Red', B: 'Blue', '?': 'Unknown' }
export const normal: Record<Face, Vec> = { U: [0,1,0], R: [1,0,0], F: [0,0,1], D: [0,-1,0], L: [-1,0,0], B: [0,0,-1] }
export const up: Record<Face, Vec> = { U: [0,0,-1], R: [0,1,0], F: [0,1,0], D: [0,0,1], L: [0,1,0], B: [0,1,0] }
export const add = (a: Vec, b: Vec): Vec => [a[0]+b[0], a[1]+b[1], a[2]+b[2]]
export const scale = (a: Vec, k: number): Vec => [a[0]*k, a[1]*k, a[2]*k]
export const dot = (a: Vec, b: Vec) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
export const cross = (a: Vec, b: Vec): Vec => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
export const right = (face: Face) => cross(up[face], normal[face])
export const faceOf = (v: Vec): Face => FACES.find(f => dot(normal[f], v) > 0.99)!
export const opposite = (f: Face) => faceOf(scale(normal[f], -1))
export const solved = (n: Size) => FACES.map(f => f.repeat(n*n)).join('')
export const grid = (s: string, n: Size, f: Face) => s.slice(FACES.indexOf(f)*n*n, (FACES.indexOf(f)+1)*n*n)
export const complete = (s: string, n: Size) => s.length === n*n*6 && !s.includes('?') &&
  FACES.every(f => new Set(grid(s,n,f)).size === 1) && new Set(s).size === 6

export interface Tile { p: Vec; face: Face; i: number }
const tileCache = new Map<Size, Tile[]>()
export function tiles(n: Size): Tile[] {
  const cached = tileCache.get(n)
  if (cached) return cached
  const list: Tile[] = []
  for (const face of FACES) for (let j = 0; j < n*n; j++) {
    const p = add(scale(normal[face], n-1), add(scale(right(face), 2*(j%n)-n+1), scale(up[face], n-1-2*Math.floor(j/n))))
    list.push({ p, face, i: list.length })
  }
  tileCache.set(n, list)
  return list
}
export function indexAt(n: Size, p: Vec, f: Face) {
  return FACES.indexOf(f)*n*n + (n-1-dot(p,up[f]))/2*n + (n-1+dot(p,right(f)))/2
}
export function rotate(v: Vec, axis: Vec, angle: number): Vec {
  const c = Math.cos(angle)
  return add(add(scale(v,c),scale(cross(axis,v),Math.sin(angle))),scale(axis,dot(axis,v)*(1-c)))
}
export const token = (s: string) => s.trim() ? s.trim().split(/\s+/) : []
export const invert = (m: Move): Move => m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0,-1) : m + "'"
export const reverse = (ms: Move[]) => ms.map(invert).reverse()
export const suffix = (m: Move) => m.endsWith('2') ? '2' : m.endsWith("'") ? "'" : ''
export const turns = (m: Move) => m.endsWith('2') ? 2 : m.endsWith("'") ? -1 : 1
export const variations = (moves: readonly string[]) => moves.flatMap(m => [m, m + "'", m + '2'])
export const outer = variations(FACES)
export const inner = variations(FACES.map(f => '2' + f))
export const wide = variations(FACES.map(f => f + 'w'))
export const slices = variations(['M','E','S'])
export const slice = (m: Move) => /^[MES]/.test(m)
// M, E and S turn in the same direction as L, D and F respectively.
export const sliceFor: Record<Face,Move> = {L:'M',R:"M'",D:'E',U:"E'",F:'S',B:"S'"}
export const possible = (n: Size) => n===4 ? [...outer,...inner,...wide] : n===3 ? [...outer,...slices,...wide] : outer
export const rotation = (m: Move) => /^[xyz]/.test(m)
export const moveFace = (m: Move) => (m.match(/[URFDLB]/)?.[0] ?? ({x:'R',y:'U',z:'F',M:'L',E:'D',S:'F'} as Record<string,Face>)[m[0]]) as Face
export function affects(p: Vec, n: Size, m: Move) {
  if (rotation(m)) return true
  const depth = (n - 1 - dot(p, normal[moveFace(m)])) / 2
  if (slice(m)) return depth===1
  return m[0] === '2' ? depth === 1 : m.includes('w') ? depth <= 1 : depth === 0
}
export function rotated(v: Vec, m: Move): Vec {
  return rotate(v, normal[moveFace(m)], -turns(m)*Math.PI/2).map(Math.round) as Vec
}
export const reorient = (v: Vec, pose: Pose) => pose.reduce(rotated,v)
export function relative(m: Move, pose: Pose) {
  if (!pose.length) return m
  if (slice(m)) {
    const base=sliceFor[faceOf(reorient(normal[moveFace(m)],pose))]
    return turns(m)===2 ? base[0]+'2' : turns(m)===1 ? base : invert(base)
  }
  return m.replace(/[URFDLB]/, f => faceOf(reorient(normal[f as Face], pose)))
}
export function combine(ms: Move[]) {
  const out: Move[] = []
  for (const m of ms) {
    const last = out.at(-1)
    const base = m.replace(/[2']$/, '')
    if (last && base === last.replace(/[2']$/, '')) {
      out.pop()
      const t = (turns(last)+turns(m)+4)%4
      if (t) out.push(base + ['', '', '2', "'"][t])
    } else out.push(m)
  }
  return out
}

/** A permutation gives the destination of each sticker. */
const permCache = new Map<string, number[]>()
export function perm(n: Size, m: Move): number[] {
  const key = n + ':' + m
  let a = permCache.get(key)
  if (!a) {
    if (!/^(?:[xyzMES]|[URFDLB]|2[URFDLB]|[URFDLB]w)[2']?$/.test(m) || (slice(m) && n!==3)) throw Error('Invalid move ' + m)
    a = tiles(n).map(({p, face, i}) => affects(p,n,m) ? indexAt(n,rotated(p,m),faceOf(rotated(normal[face],m))) : i)
    permCache.set(key,a)
  }
  return a
}
export function permutation(n: Size, moves: Move[]) {
  const a = tiles(n).map(t => t.i)
  for (const m of moves) {
    const to = perm(n,m)
    for (let i = 0; i < a.length; i++) a[i] = to[a[i]]
  }
  return a
}
export function applyPerm(s: string, p: number[]) {
  const out = Array<string>(s.length)
  for (let i = 0; i < s.length; i++) out[p[i]] = s[i]
  return out.join('')
}
export const turn = (s: string, n: Size, m: Move) => applyPerm(s,perm(n,m))
export function apply(s: string, n: Size, moves: Move[]) {
  for (const m of moves) s = turn(s,n,m)
  return s
}
export function snapshots(s: string, n: Size, moves: Move[]) {
  const out = [s]
  for (const m of moves) out.push(s = turn(s,n,m))
  return out
}

const axisTurns = variations(['x','y','z'])
export function poseKey(pose: Pose) { return apply(solved(2),2,pose) }
export const poses: Pose[] = [[]]
const poseMap = new Map([[poseKey([]), poses[0]]])
for (const p of poses) for (const m of axisTurns) {
  const next = [...p,m], key = poseKey(next)
  if (!poseMap.has(key)) { poses.push(next); poseMap.set(key,next) }
}
export const poseOf = (p: Pose) => poseMap.get(poseKey(p))!
export function faceRotation(s: string, n: Size, count = 1) {
  for (let k = 0; k < count; k++) s = [...s].map((_, i) => s[(n-1-i%n)*n+Math.floor(i/n)]).join('')
  return s
}
export function scramble(n: Size, length: number, rand = Math.random): Move[] {
  const pool = n === 4 ? [...outer,...inner] : outer
  const moves: Move[] = []
  while (moves.length < length) {
    const prev = moves.at(-1)
    const choices = pool.filter(m => !prev || !dot(normal[moveFace(prev)],normal[moveFace(m)]))
    moves.push(choices[Math.floor(rand()*choices.length)])
  }
  return moves
}
