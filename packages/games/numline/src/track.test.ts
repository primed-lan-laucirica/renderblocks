import { describe, expect, it } from 'vitest'
import type { KeyId } from './calc/keys'
import { run, START } from './calc/machine'
import { DECKS } from './decks'
import { blank, helpOf, nextKey, placeOf, tidy, trackOf } from './track'

const card = (id: string, i: number) => DECKS.find((d) => d.id === id)!.cards[i]
const k = (s: string) => s.split(' ') as KeyId[]

describe('where he is in a card', () => {
  it('follows the keys one by one, for every card', () => {
    for (const d of DECKS)
      for (const c of d.cards) {
        const t = trackOf(c, START)
        let at = 0
        let calc = START
        c.keys.forEach((key, i) => {
          expect(`${d.id} "${c.sum}" key ${i}: ${nextKey(c, at)?.id}`).toBe(`${d.id} "${c.sum}" key ${i}: ${key}`)
          calc = run([key], calc)
          at = placeOf(t, calc, at)
        })
        expect(`${d.id} "${c.sum}": ${at}`).toBe(`${d.id} "${c.sum}": ${c.keys.length}`)
      }
  })
  it('is off on his own after a wrong key, and back on once it is put right', () => {
    const c = card('add', 1) // 2 + 3
    const t = trackOf(c, START)
    expect(placeOf(t, run(k('2 add')), 0)).toBe(2)
    expect(placeOf(t, run(k('2 add 4')), 2)).toBe(-1)
    expect(placeOf(t, run(k('2 add 4 del')), -1)).toBe(2)
    expect(placeOf(t, run(k('2 add 4 del 3 enter')), 2)).toBe(4)
    expect(nextKey(c, -1)).toBe(null)
  })
  it('starts again from a cleared line, whatever the settings', () => {
    const c = card('add', 1)
    const messy = run(k('2nd dot 2 7 mul'))
    expect(placeOf(trackOf(c, START), messy, 0)).toBe(-1)
    const cleared = run(k('clear'), messy)
    expect(blank(cleared)).toBe(true)
    const t = trackOf(c, cleared)
    expect(placeOf(t, run(k('2 add 3 enter'), cleared), 0)).toBe(4)
    expect(blank(tidy(run(k('2nd 0'))))).toBe(true)
  })
  it('says the glow is for the job above the key after 2nd', () => {
    const c = card('roots', 0)
    expect(nextKey(c, 0)).toEqual({ id: '2nd', above: false })
    expect(nextKey(c, 1)).toEqual({ id: 'sq', above: true })
  })
  it('helps less through a deck', () => {
    expect([0, 6, 7, 13, 14, 17].map((i) => helpOf(i, 18))).toEqual(['glow', 'glow', 'glow', 'keys', 'sum', 'sum'])
  })
})
