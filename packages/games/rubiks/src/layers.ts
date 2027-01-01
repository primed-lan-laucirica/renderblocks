import { apply, combine, FACES, outer, permutation, relative, reverse, solved, token, type Move, type Size } from './cube'
import { corners, edges, read } from './pieces'

export interface Sequence {
  stage: string
  name: string
  moves: Move[]
}

interface Action { name: string; moves: Move[]; to: number[] }
const cache = new Map<string,Action>()
function action(n: Size, moves: Move[], name = moves.join(' ')) {
  const key = [n, name,...moves].join(':')
  if (!cache.has(key)) cache.set(key,{name, moves, to: permutation(n,moves)})
  return cache.get(key)!
}

/** Always use the same short patterns. The four rotations move the
 * pattern to another slot without asking the learner to change grip. */
function patterns(n: Size, name: string, ...algs: string[]) {
  const choices = ['U',"U'",'U2'].map(m => action(n,[m],'Line up'))
  for (const alg of algs) for (const y of ['', 'y', 'y2', "y'"]) {
    const m = token(alg).map(move => relative(move,token(y)))
    choices.push(action(n,m,name),action(n,reverse(m),name))
  }
  return choices
}

/** Track one sticker per cubie. Its index determines the location AND
 * orientation of that piece. Search only the little case being taught. */
function find(start: number[], actions: Action[], goal: (a: number[]) => boolean) {
  if (goal(start)) return []
  const key = (a: number[]) => a.reduce((k,i) => k*64 + i,0)
  const seen = new Set([key(start)])
  const positions = [start], parent = [-1], via: Action[] = []
  for (let i = 0; i < positions.length; i++) {
    for (const a of actions) {
      const next = positions[i].map(j => a.to[j])
      const id = key(next)
      if (seen.has(id)) continue
      if (goal(next)) {
        const path = [a]
        for (let j = i; j > 0; j = parent[j]) path.push(via[j])
        return path.reverse()
      }
      seen.add(id)
      via[positions.length] = a
      positions.push(next)
      parent.push(i)
    }
  }
  throw Error('Could not match this layer')
}

const equal = (a: number[], b: number[]) => a.every((v,i) => v === b[i])
export function layers(state: string, n: 2 | 3): Sequence[] {
  const out: Sequence[] = []
  const target = solved(n)
  let s = state
  const co = corners(n)
  const where = (pieces: number[][], id: number) => {
    const colors = read(target,pieces[id])
    for (const slot of pieces) {
      const text = read(s,slot)
      if ((text+text).includes(colors)) return slot[text.indexOf(colors[0])]
    }
    throw Error('Missing piece')
  }
  function add(stage: string, name: string, path: Action[], split = false) {
    const moves = combine(path.flatMap(a => a.moves))
    if (!moves.length) return
    if (split) {
      let setup: Move[] = []
      for (const a of path) {
        if (a.moves.length === 1) { setup.push(...a.moves); continue }
        out.push({stage,name:a.name,moves:[...setup,...a.moves]})
        setup = []
      }
      if (setup.length) out.push({stage,name:'Line up',moves:setup})
    } else out.push({stage,name,moves})
    s = apply(s,n,moves)
  }
  function insert(stage: string, pieces: number[][], first: number, actions: Action[]) {
    const keep: number[] = []
    for (let i = first; i < first+4; i++) {
      const dest = pieces[i][0]
      const choices = actions.filter(a => keep.every(j => a.to[j] === j))
      const path = find([where(pieces,i)],choices,a => a[0] === dest)
      add(stage,read(target,pieces[i]).split('').join(' · '),path)
      keep.push(dest)
    }
  }
  if (n === 3) {
    const actions = outer.map(m => action(n,[m]))
    // Build a cross one edge at a time, restoring completed arms after
    // each sequence. Only four edge positions ever have to be searched.
    for (let count = 1; count <= 4; count++) {
      const ids = Array.from({length: count},(_,i) => i+4)
      const dest = ids.map(id => edges[id][0])
      const path = find(ids.map(id => where(edges,id)), actions, a => equal(a,dest))
      add('First cross','Arm ' + count,path)
    }
  }
  insert('First corners',co,4,patterns(n,'Lift and insert',"R U R'", "R U2 R'", "F' U F", "F' U2 F"))
  if (n === 3) {
    insert('Middle layer',edges,8,patterns(n,'Insert edge',"U R U' R' U' F' U F", "U' L' U L U F U' F'"))
  }
  function top(stage: string, pieces: number[][], actions: Action[], orient: boolean) {
    const dest = pieces.slice(0,4).map(p => p[0])
    const start = dest.map((_,i) => where(pieces,i))
    const path = find(start,actions,a => orient ? a.every(v => v < n*n) : equal(a,dest))
    add(stage,stage,path,true)
  }
  if (n === 3) top('Top cross',edges,patterns(n,'Turn the edges',"F R U R' U' F'"),true)
  top('Top face',co,patterns(n,'Sune',"R U R' U R U2 R'"),true)
  top('Place corners',co,patterns(n,'Cycle corners',"R' F R' B2 R F' R' B2 R2"),false)
  if (n === 3) top('Place edges',edges,patterns(n,'Cycle edges',"R U' R U R U R U' R' U' R2").slice(3),false)
  if (s !== target) throw Error('Layer check failed on ' + FACES.filter((_,i) => s.slice(i*n*n,(i+1)*n*n) !== target.slice(i*n*n,(i+1)*n*n)).join(''))
  return out
}
