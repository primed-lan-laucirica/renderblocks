import { describe, expect, it } from 'vitest'
import { apply, complete, FACES, grid, perm, poses, possible, relative, reverse, scramble, solved, turn, type Size } from './cube'
import { centers, corners, edges, validate, wings } from './pieces'
import { moveForSwipe, type Hit } from './render'
import { correction, lesson, patterns, solve, stageRange } from './solver'
const sizes: Size[] = [2,3,4]
function cycle(s: string, indices: number[]) {
  const copy = [...s]
  indices.forEach((p,i) => copy[p] = s[indices[(i+1)%indices.length]])
  return copy.join('')
}
export function random(seed: number) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296)
}

describe('Twisty cube geometry', () => {
  for (const n of sizes) {
    it(n + '×' + n + ' rotates every slice exactly and translates moves through all 24 grips', () => {
      const numbered = Array.from({length:n*n*6},(_,i) => String.fromCharCode(i+30)).join('')
      expect(poses).toHaveLength(24)
      for (const m of possible(n)) {
        expect(new Set(perm(n,m)).size).toBe(numbered.length)
        expect(apply(numbered,n,Array(4).fill(m))).toBe(numbered)
        for (const p of poses) {
          expect(apply(numbered,n,[m,...p])).toBe(apply(numbered,n,[...p,relative(m,p)]))
        }
        const s = turn(solved(n),n,m)
        expect(validate(s,n)).toBeNull()
        expect(solve(s,n).moves).toHaveLength(1)
      }
    })
  }
  it('slides the touched row, including actual middle slices, without moving the rest of the puzzle',()=>{
    const front:Hit={p:[0,0,2],face:'F',poly:[],across:[1,0],above:[0,-1]}
    const right:Hit={p:[2,0,0],face:'R',poly:[],across:[1,0],above:[0,-1]}
    expect(moveForSwipe(3,front,60,0)).toBe('E')
    expect(moveForSwipe(3,front,0,60)).toBe('M')
    expect(moveForSwipe(3,right,0,60)).toBe('S')
    expect(moveForSwipe(4,{...front,p:[1,1,3]},0,-60)).toBe('2R')
    expect(grid(turn(solved(3),3,'M'),3,'F')).toBe('FUFFUFFUF')
    expect(solve(turn(solved(3),3,'M'),3).moves).toEqual(["M'"])
  })
  it('uses clockwise notation as viewed from the turning face', () => {
    const s = turn(solved(3),3,'R')
    expect(grid(s,3,'U')).toBe('UUFUUFUUF')
    expect(grid(s,3,'F')).toBe('FFDFFDFFD')
    expect(grid(turn(solved(3),3,'U'),3,'F')).toBe('RRRFFFFFF')
    expect(grid(turn(solved(3),3,'F'),3,'R')).toBe('URRURRURR')
  })
  it('rejects unreachable positions even when colour totals are right', () => {
    for (const n of sizes) {
      expect(validate(cycle(solved(n),corners(n)[0]),n)).toBe('twist')
      expect(validate(solved(n).slice(1)+'?',n)).toBe('missing')
      expect(validate(solved(n).replace('U','D'),n)).toBe('colors')
    }
    expect(validate(cycle(solved(3),edges[0]),3)).toBe('flip')
    expect(validate(cycle(solved(3),[edges[0][1],edges[1][1]]),3)).toBe('parity')
    expect(validate(cycle(solved(4),wings[0]),4)).toBe('wings')
    expect(validate(cycle(solved(4),[centers[0],centers[4]]),4)).toBeNull()
  })
})

describe('repeatable full solutions without a scramble history', () => {
  for (const n of sizes) {
    it('solves ' + n + '×' + n + ' from stickers in every grip, including turned inner layers', () => {
      const rand = random(2400+n)
      const stages = new Set<string>()
      for (let i = 0; i < 72; i++) {
        const state = apply(solved(n),n,[...scramble(n,13+i%32,rand),...poses[i%24]])
        const p = solve(state,n)
        if (i < 3) expect(solve(state,n)).toEqual(p)
        p.sequences.forEach((q,j) => {
          stages.add(q.stage)
          expect(stageRange(p,j).begin).toBeLessThanOrEqual(q.begin)
          expect(p.states[q.end]).toBe(apply(p.states[q.begin],n,q.moves))
        })
        expect(complete(p.states.at(-1)!,n)).toBe(true)
        expect(apply(p.states.at(-1)!,n,reverse(p.moves))).toBe(state)
        expect(validate(p.states[Math.floor(p.moves.length/2)],n)).toBeNull()
      }
      expect(stages.has('First corners')).toBe(true)
      if (n === 4) expect(stages).toContain('Pair edges')
    })
    it('has no locked lessons and can recover in the middle of a sequence for size ' + n, () => {
      for (const [i,pattern] of patterns(n).entries()) {
        const p = lesson(n,i)
        expect(p.moves).toEqual(pattern.moves)
        expect(p.states.at(-1)).toBe(solved(n))
        const j = Math.floor(p.moves.length/2)
        const fixed = correction(p,j,"L'")
        expect(fixed.states[1]).toBe(p.states[j])
        expect(fixed.states.at(-1)).toBe(solved(n))
      }
      for (const pose of poses) expect(solve(apply(solved(n),n,pose),n).moves).toHaveLength(0)
    })
  }
  it('handles 4×4 single flipped and exchanged edge pairs', () => {
    const swap = (s: string, a: number[], b: number[]) => a.reduce((t,x,i) => cycle(t,[x,b[i]]),s)
    const flip = swap(solved(4),wings[0],wings[1])
    const exchange = swap(swap(solved(4),wings[0],wings[2]),wings[1],wings[3])
    for (const s of [flip,exchange]) {
      const p = solve(s,4)
      expect(complete(p.states.at(-1)!,4)).toBe(true)
      expect(p.sequences.some(q => q.stage === 'Pair edges')).toBe(true)
    }
    expect(FACES).toHaveLength(6)
  })
})
