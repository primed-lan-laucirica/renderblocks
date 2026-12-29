import { describe, expect, it } from 'vitest'
import { advance, bandCue, chapter, duration, LIMIT, reduce, shell, start } from './sequence'
import { weatherFor } from './weather'
import { before } from './skin'

describe('Cube Concert', () => {
  it('keeps a cue tied to its number and builds the storm independently of the soundtrack', () => {
    expect([1, 10, 19, 20, 30, 31, 60, LIMIT].map(bandCue)).toEqual([1, 10, 19, 20, 30, 1, 30, 10])
    expect([1, 4, 5, 8, 10, 11, 20, 21, 31, LIMIT].map(weatherFor)).toEqual([0, 30, 40, 70, 90, 91, 100, 100, 100, 100])
  })

  it('visits every side from 1 to 10,000 on autoplay, then rests on one trillion', () => {
    let turn = start(1)
    const seen: number[] = []
    while (turn.auto && seen.length <= LIMIT) {
      seen.push(turn.n)
      turn = reduce(turn, { type: 'elapsed' })
    }
    expect(seen.length).toBe(10_000)
    expect(seen.every((n, i) => n === i + 1)).toBe(true)
    expect(turn.n ** 3).toBe(1_000_000_000_000)
    expect(turn.auto).toBe(false)
    expect(turn.ended).toBe(true)
    expect(reduce(turn, { type: 'toggle' })).toMatchObject({ n: 1, from: 1, auto: true, ended: false })
  })

  it('holds for speech, coalesces taps and cancels the pending tap when paused', () => {
    let turn = start(19)
    expect(advance(turn, 12, true)).toBeNull()
    expect(advance(turn, 6, false)).toBe('elapsed')
    turn = reduce(turn, { type: 'queue' })
    expect(reduce(turn, { type: 'queue' })).toBe(turn)
    expect(advance(turn, 1.9, false)).toBeNull()
    expect(advance(turn, 8, true)).toBeNull()
    expect(advance(turn, 2, false)).toBe('ready')
    const next = reduce(turn, { type: 'ready' })
    expect(next).toMatchObject({ n: 20, from: 19, queued: false })
    expect(reduce(next, { type: 'ready' })).toBe(next)
    const paused = reduce(turn, { type: 'toggle' })
    expect(advance(paused, 600, false)).toBeNull()
    expect(reduce(paused, { type: 'elapsed' })).toBe(paused)
  })

  it('rebuilds a held cube without repeating speech, even after multiple holds', () => {
    const first = reduce(start(19), { type: 'rebuild' })
    const again = reduce(first, { type: 'rebuild' })
    expect(first).toMatchObject({ n: 19, from: 18, serial: 1, announce: false })
    expect(again).toMatchObject({ n: 19, from: 18, serial: 2, announce: false })
    expect(advance(again, 8, true)).toBeNull()
    expect(reduce(again, { type: 'replay' })).toMatchObject({ n: 19, announce: true })
    expect(reduce(again, { type: 'elapsed' })).toMatchObject({ n: 20, announce: true })
  })

  it('keeps manual control through jumps, layer replay and a step in either direction', () => {
    const initial = start(-2, false)
    expect(reduce(initial, { type: 'back' })).toBe(initial)
    const jump = reduce(initial, { type: 'jump', n: 31 })
    expect(jump).toMatchObject({ n: 31, from: 31, auto: false })
    expect(reduce(jump, { type: 'replay' })).toMatchObject({ n: 31, from: 30, serial: 2 })
    const back = reduce(jump, { type: 'back' })
    expect(back).toMatchObject({ n: 30, from: 31, auto: false })
    expect(reduce(back, { type: 'next' })).toMatchObject({ n: 31, from: 30, auto: false })
    expect(reduce(jump, { type: 'jump', n: 99_999 })).toMatchObject({ n: LIMIT, from: LIMIT })
    expect(start(NaN).n).toBe(1)
  })

  it('changes the sky at chapter boundaries and extends milestone performances', () => {
    expect(chapter(20)).toEqual({ start: 11, end: 20, world: 1 })
    expect(chapter(21)).toEqual({ start: 21, end: 30, world: 2 })
    expect(chapter(LIMIT)).toEqual({ start: 9991, end: LIMIT, world: 3 })
    expect([19, 20, 100, 1000].map(duration)).toEqual([6, 8, 10, 12])
  })

  it('partitions the added volume into the correct seven pieces at every step', () => {
    expect(new Set(shell.map(p => p.x + p.y * 2 + p.z * 4))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]))
    for (let n = 2; n <= LIMIT; n++) {
      const k = n - 1
      const volume = shell.reduce((count, p) => count + (p.x || k) * (p.y || k) * (p.z || k), 0)
      if (volume !== n ** 3 - k ** 3) throw new Error('Incorrect shell at ' + n)
    }
  })

  it('projects place-value boundaries exactly like enumerating each visible cell', () => {
    for (let n = 1; n <= 10; n++) {
      const indices = { front: [] as number[], right: [] as number[], top: [] as number[] }
      for (let i = 0; i < n ** 3; i++) {
        if (i % (n * n) < n) indices.front.push(i)
        if (i % n === n - 1) indices.right.push(i)
        if (Math.floor(i / (n * n)) === n - 1) indices.top.push(i)
      }
      for (const plane of ['front', 'right', 'top'] as const) {
        for (let end = 0; end <= n ** 3; end++) {
          if (before(plane, n, end) !== indices[plane].filter(i => i < end).length) {
            throw new Error('Incorrect ' + plane + ' at ' + n + ', ' + end)
          }
        }
        expect(before(plane, LIMIT, LIMIT ** 3)).toBe(100_000_000)
      }
    }
  })
})
