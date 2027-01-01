import { apply, combine, inner, outer, perm, permutation, reverse, solved, token, turn, type Move } from './cube'
import { centers, cornerOrder, parity, reduced, validate, wingIDs, wings } from './pieces'
import { layers, type Sequence } from './layers'

type Cycle = { a: number; b: number; c: number; moves: Move[] }
type Family = 'Centers' | 'Pair edges'
const tables = new Map<Family, Cycle[][]>()

/** Only two basic 4×4 patterns. Each cycles three pieces of one kind
 * while putting EVERY other piece back. A short setup and its inverse
 * put that same demonstration wherever it is needed. */
function cycles(family: Family) {
  const existing = tables.get(family)
  if (existing) return existing
  const middle = family === 'Centers'
  const slots = middle ? centers : wings.map(w => w[0])
  const pattern = token(middle ? "U 2R 2U 2R' U' 2R 2U' 2R'" : "U R 2U R' U' R 2U' R'")
  const base = permutation(4,pattern)
  const a = slots.findIndex(i => base[i] !== i)
  const b = slots.indexOf(base[slots[a]])
  const c = slots.indexOf(base[slots[b]])
  const actions = [...outer, ...inner].map(m => ({m, to:slots.map(i => slots.indexOf(perm(4,m)[i]))}))
  const byFirst: Cycle[][] = slots.map(() => [])
  const queue: {a: number; b: number; c: number; setup: string[]; pattern: string[]}[] = []
  const seen = new Set<number>()
  function add(a: number, b: number, c: number, setup: Move[], pattern: Move[]) {
    if (b < a && b < c) [a,b,c] = [b,c,a]
    else if (c < a && c < b) [a,b,c] = [c,a,b]
    const id = (a * 24 + b) * 24 + c
    if (seen.has(id)) return
    seen.add(id)
    const moves = combine([...reverse(setup), ...pattern, ...setup])
    byFirst[a].push({a,b,c,moves})
    byFirst[b].push({a:b,b:c,c:a,moves})
    byFirst[c].push({a:c,b:a,c:b,moves})
    queue.push({a,b,c,setup,pattern})
  }
  add(a,b,c,[],pattern)
  add(a,c,b,[],reverse(pattern))
  for (const route of queue) for (const {m,to} of actions) {
    add(to[route.a],to[route.b],to[route.c],[...route.setup,m],route.pattern)
  }
  if (byFirst.some(r => r.length !== 22*23)) throw Error('Incomplete cycle table')
  tables.set(family,byFirst)
  return byFirst
}

/** A pair may be placed in either direction. Choose the closest arrangement
 * that is a legal 3×3. Track both orientation and permutation parity so
 * the learner never gets stuck with just one reversed or swapped pair. */
function pairedGoal(ids: number[], cornerParity: number) {
  const count = 1 << 12
  const scores = new Int16Array(count*4).fill(-1)
  const prev = new Int32Array(count*4)
  const pick = new Int8Array(count*4)
  const bits = new Int8Array(count)
  scores[0] = 0
  for (let mask = 0; mask < count-1; mask++) {
    bits[mask] = bits[mask >> 1] + (mask & 1)
    const pos = bits[mask]
    for (let flags = 0; flags < 4; flags++) {
      const key = mask*4 + flags
      if (scores[key] < 0) continue
      for (let id = 0; id < 12; id++) {
        if (mask & (1 << id)) continue
        const inversions = bits[mask >> (id+1)] & 1
        for (let flip = 0; flip < 2; flip++) {
          const left = id*2+flip
          const keep = Number(ids[2*pos] === left) + Number(ids[2*pos+1] === (left^1))
          const score = scores[key] + [0,32,96][keep] + Number(id === pos && !flip)
          const dest = (mask | (1 << id))*4 + (flags ^ (inversions*2) ^ flip)
          if (score <= scores[dest]) continue
          scores[dest] = score
          prev[dest] = key
          pick[dest] = left
        }
      }
    }
  }
  const goal: number[] = []
  let key = (count-1)*4 + cornerParity*2
  while (key) {
    goal.unshift(pick[key],pick[key]^1)
    key = prev[key]
  }
  return goal
}

export function reduceFour(state: string): Sequence[] {
  let s = state
  const sequences: Sequence[] = []
  function emit(stage: string, name: string, moves: Move[]) {
    sequences.push({stage,name,moves})
    s = apply(s,4,moves)
  }
  if (parity(wingIDs(s))) {
    // One inner quarter turn changes wing parity. Do it before centers
    // so the center-building stage never has to be repeated later.
    const score = (m: string) => {
      const t = turn(s,4,m)
      return centers.filter(i => t[i] === solved(4)[i]).length +
        wingIDs(t).filter((id,i) => id === i).length
    }
    const options = inner.filter(m => !m.endsWith('2'))
    emit('Centers','Set up edges',[options.sort((a,b) => score(b) - score(a))[0]])
  }
  function arrange(family: Family, start: number[], goal: number[]) {
    let pass = 0
    for (let a = 0; a < 24; a++) {
      if (start[a] === goal[a]) continue
      let best = -1, picked: Cycle | undefined
      for (const candidate of cycles(family)[a]) {
        const {b,c,moves} = candidate
        if (start[c] !== goal[a]) continue
        const bOK = start[a] === goal[b], cOK = start[b] === goal[c]
        if ((!bOK && start[b] === goal[b]) || (!cOK && start[c] === goal[c])) continue
        const score = (1 + Number(bOK) + Number(cOK)) * 32 - moves.length
        if (score > best) { picked = candidate; best = score }
      }
      if (!picked) throw Error('No legal three-piece cycle')
      const {b,c,moves} = picked
      ;[start[a],start[b],start[c]] = [start[c],start[a],start[b]]
      emit(family, (family === 'Centers' ? 'Center cycle ' : 'Edge cycle ') + (++pass),moves)
    }
  }
  arrange('Centers',centers.map(i => 'URFDLB'.indexOf(s[i])),centers.map(i => Math.floor(i/16)))
  const ids = wingIDs(s)
  const goal = pairedGoal(ids,parity(cornerOrder(s,4)!.ids))
  arrange('Pair edges',ids,goal)
  const small = reduced(s)
  if (validate(small,3) || wingIDs(s).some((id,i) => goal[i] !== id)) throw Error('Pairing check failed')
  return [...sequences,...layers(small,3)]
}
