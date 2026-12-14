import { describe, expect, it } from 'vitest'
import { KEY } from './calc/keys'
import { START, view } from './calc/machine'
import { after, answerOf, DECKS, jobsOf } from './decks'

const all = DECKS.flatMap((d) => d.cards.map((card) => ({ d, card })))
const says = (id: string, i: number) => answerOf(DECKS.find((d) => d.id === id)!.cards[i])

describe('the decks', () => {
  it('are forty-three, each a series of fifteen or more', () => {
    expect(DECKS.length).toBe(43)
    expect(new Set(DECKS.map((d) => d.id)).size).toBe(DECKS.length)
    for (const d of DECKS) expect(`${d.id} ${d.cards.length >= 15 && d.cards.length <= 26}`).toBe(`${d.id} true`)
  })
  it('use only real keys', () => {
    for (const { d, card } of all) for (const k of card.keys) expect(`${d.id} ${card.sum}: ${k in KEY}`).toBe(`${d.id} ${card.sum}: true`)
  })
  it('never use a key before the deck that is about it', () => {
    const known = new Set<string>()
    for (const d of DECKS) {
      for (const job of d.teaches) known.add(job)
      for (const card of d.cards) for (const job of jobsOf(card.keys)) expect(`${d.id} "${card.sum}" uses ${job}: ${known.has(job)}`).toBe(`${d.id} "${card.sum}" uses ${job}: true`)
    }
  })
  it('use every key a deck says it is about', () => {
    for (const d of DECKS) {
      const used = new Set(d.cards.flatMap((card) => jobsOf(card.keys)))
      for (const job of d.teaches) expect(`${d.id} ${job}: ${used.has(job) || job === '2nd'}`).toBe(`${d.id} ${job}: true`)
    }
  })
  it('between them use every key on the calculator, and every second job', () => {
    const used = new Set(all.flatMap(({ card }) => jobsOf(card.keys)))
    const jobs = Object.values(KEY).flatMap((d) => (d.id === '2nd' ? [] : [d.id, ...(d.above ? [`2nd ${d.id}`] : [])]))
    expect(jobs.filter((j) => !used.has(j))).toEqual([])
  })
  it('never end in an error, and leave the calculator as it was found', () => {
    for (const { d, card } of all) {
      const c = after(card)
      const tag = `${d.id} "${card.sum}"`
      expect(`${tag}: ${c.error}`).toBe(`${tag}: null`)
      expect(`${tag}: ${answerOf(card)}`).not.toBe(`${tag}: `)
      // (Settings are back to the start's: floating, degrees, no K, no table; RESET's own deck aside.)
      expect(`${tag}: ${[c.fix, c.notation, c.angle, c.kOn, c.kEdit, !!c.stat, !!c.menu, c.second, c.hyp]}`).toBe(`${tag}: ${[START.fix, START.notation, START.angle, false, false, false, false, false, false]}`)
    }
  })
  it('have the answers arithmetic gives', () => {
    const want = (id: string, f: (sum: string) => number | null) => {
      for (const card of DECKS.find((d) => d.id === id)!.cards) {
        const x = f(card.sum.replace(/−/g, '-'))
        if (x !== null) expect(`${card.sum} = ${Number(answerOf(card))}`).toBe(`${card.sum} = ${x}`)
      }
    }
    const pair = (sign: string, f: (a: number, b: number) => number) => (sum: string) => {
      const m = sum.match(new RegExp(`^(\\d+) \\${sign} (\\d+)$`))
      return m ? f(Number(m[1]), Number(m[2])) : null
    }
    want('add', pair('+', (a, b) => a + b))
    want('take', pair('-', (a, b) => a - b))
    want('times', pair('×', (a, b) => a * b))
    for (const id of ['squares', 'squares2']) want(id, (s) => (/^\d+\^\{2\}$/.test(s) ? Number(s.split('^')[0]) ** 2 : null))
    for (const id of ['cubes', 'cubes2']) want(id, (s) => (/^\d+\^\{3\}$/.test(s) ? Number(s.split('^')[0]) ** 3 : null))
    want('roots', (s) => (/^\\r\{\}\{\d+\}$/.test(s) && Number.isInteger(Math.sqrt(Number(s.match(/\d+/)![0]))) ? Math.sqrt(Number(s.match(/\d+/)![0])) : null))
  })
  it('show what his calculator would', () => {
    expect(says('numbers', 0)).toBe('7.')
    expect(says('fix', 9)).toBe('57.')
    expect(says('divide', 15)).toBe('0.333333333')
    expect(says('ans', 10)).toBe('1024.')
    expect(says('back', 10)).toBe('9.')
    expect(says('brackets', 15)).toBe('80.')
    expect(says('cubes', 21)).toBe('10648.')
    expect(says('cubes2', 24)).toBe('125000.')
    expect(says('squares2', 24)).toBe('2500.')
    expect(says('powers', 5)).toBe('1048576.')
    expect(says('xroots', 7)).toBe('22.')
    expect(says('neg', 12)).toBe('-25.')
    expect(says('fix-places', 0)).toBe('0.67')
    expect(says('fractions', 17)).toBe('7␣1/8')
    expect(says('turns', 10)).toBe('2␣1/4')
    expect(says('turns', 14)).toBe('3␣1/2')
    expect(says('turns', 16)).toBe('3␣1/2')
    expect(says('percent', 11)).toBe('12.')
    expect(says('memory', 11)).toBe('41.')
    expect(says('k', 13)).toBe('39.')
    expect(says('pi', 0)).toBe('3.141592654')
    expect(says('trig', 0)).toBe('0.5')
    expect(says('arcs', 13)).toBe('25.04169519')
    expect(says('drg', 0)).toBe('-0.988031624')
    expect(says('drg', 1)).toBe('0.4539905')
    expect(says('dms', 6)).toBe('3.85')
    expect(says('dms', 10)).toBe('3°51′0″')
    expect(says('polar', 0)).toBe('5.')
    expect(says('polar', 13)).toBe('3.5')
    expect(says('hyp', 8)).toBe('74.20321058')
    expect(says('ee', 12)).toBe('628700000.')
    expect(says('sci', 0)).toBe('1.2543ᴇ04')
    expect(says('sci', 8)).toBe('12.543ᴇ03')
    expect(says('log', 14)).toBe('1.361727836')
    expect(says('ln', 10)).toBe('3.135494216')
    expect(says('factorial', 4)).toBe('120.')
    expect(says('choose', 0)).toBe('12.')
    expect(says('choose', 8)).toBe('6.')
    expect(says('random', 13)).toBe('0.000018633')
    expect(says('stat1', 10)).toBe('78.')
    expect(says('stat1', 15)).toBe('2.')
    expect(says('stat2', 14)).toBe('18.45454545')
    expect(says('reset', 5)).toBe('MEM CLEARED')
  })
  it('have every square and every cube from 1 to 50, in order', () => {
    const sums = (ids: string[]) => ids.flatMap((id) => DECKS.find((d) => d.id === id)!.cards.map((card) => card.sum))
    expect(sums(['squares', 'squares2'])).toEqual(Array.from({ length: 50 }, (_, i) => `${i + 1}^{2}`))
    expect(sums(['cubes', 'cubes2'])).toEqual(Array.from({ length: 50 }, (_, i) => `${i + 1}^{3}`))
  })
  it('show a whole display for every card', () => {
    for (const { card } of all) expect(view(after(card)).on).toBe(true)
  })
})
