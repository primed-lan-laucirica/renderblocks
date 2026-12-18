import { describe, expect, it } from 'vitest'
import { power } from './rules'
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
