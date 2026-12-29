import { describe, expect, it } from 'vitest'
import { fmt, MAX_BASE, MIN_BASE, MIN_E, power, shown } from './rules'
import { clipsOf } from './voice'

describe('the voice', () => {
  it('says a whole number as it is', () => {
    expect(clipsOf(power(2, 4))).toEqual(['sixteen'])
    expect(clipsOf(power(10, 3))).toEqual(['one', 'thousand'])
  })

  it('says a number below one as its decimal, never as a division', () => {
    expect(clipsOf(power(2, -1))).toEqual(['zero', 'point', 'five'])
    expect(clipsOf(power(2, -3))).toEqual(['zero', 'point', 'one', 'two', 'five'])
    expect(clipsOf(power(10, -2))).toEqual(['zero', 'point', 'zero', 'one'])
    // One that never ends: as far as it is shown.
    expect(clipsOf(power(3, -1))).toEqual(['zero', 'point', 'three', 'three', 'three', 'three'])
    // (Shown as 0.08333…: four digits from the first that is not a zero.)
    expect(clipsOf(power(12, -1))).toEqual(['zero', 'point', 'zero', 'eight', 'three', 'three', 'three'])
    for (const n of [2, 3, 7, 12, 100]) for (let e = -1; e >= -9; e--) expect(clipsOf(power(n, e))).not.toContain('dividedBy')
  })
})

describe('the offline narrator', () => {
  const quickClips = (v: ReturnType<typeof power>) => clipsOf(v, 'quick')
  it('reads only the displayed decimal for every negative power, preserving leading zeros', () => {
    const names = 'zero one two three four five six seven eight nine'.split(' ')
    for (let n = MIN_BASE; n <= MAX_BASE; n++) {
      for (let e = MIN_E; e < 0; e++) {
        const v = power(n, e)
        const words = quickClips(v)
        const heard = words.length === 1 && /^d\d+$/.test(words[0])
          ? '0.' + words[0].slice(1)
          : words.map(w => w === 'point' ? '.' : names.indexOf(w)).join('')
        expect(heard).toBe(shown(v).replace('…', ''))
        expect(clipsOf(v)).toEqual([...heard].map(d => d === '.' ? 'point' : names[Number(d)]))
        expect(fmt(v)).toBe('1/' + (BigInt(n) ** BigInt(-e)).toLocaleString('en-US'))
      }
    }
    expect(quickClips(power(2, -3))).toEqual(['d125'])
    expect(quickClips(power(2, -9))).toEqual(['d001953125'])
    expect(quickClips(power(3, -1))).toEqual(['zero', 'point', 'three', 'three', 'three', 'three'])
    expect(quickClips(power(2, 0))).toEqual(['n1'])
  })

  it('uses one take for each square and cube through 100 and the large doublings', () => {
    for (let n = 1; n <= 100; n++) {
      expect(quickClips(power(n, 2))).toEqual(['n' + n ** 2])
      expect(quickClips(power(n, 3))).toEqual(['n' + n ** 3])
    }
    for (let e = 10; e <= 36; e++) expect(quickClips(power(2, e))).toEqual(['n' + 2 ** e])
    expect(quickClips(power(3, 8))).toEqual(['n6561'])
    expect(quickClips(power(3, 5))).toEqual(['two', 'hundred', 'forty', 'three'])
  })
})
