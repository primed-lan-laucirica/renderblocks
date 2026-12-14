/**
 * Where he is in a card's run of keys, so the next key can glow. It is read
 * off the display, not off what he pressed: if the calculator shows what it
 * would after the first five keys, he is five keys in, however he got there
 * (a slip put right with DEL counts). When the display matches no step of
 * the run he is off on his own, and nothing glows: nothing is flagged, and
 * the mistake is his to find. A cleared line starts the run again from there.
 */
import type { KeyId } from './calc/keys'
import { press, view, type Calc } from './calc/machine'
import type { Card } from './decks'

/** What can be seen of the calculator (and whether its line is worked out), as one string to compare. */
export function sight(c: Calc): string {
  const v = view(c)
  return JSON.stringify([v.on, v.top.join(''), v.cursor, v.under, v.bottom, v.flags.filter((f) => !'←→↑↓'.includes(f)), c.done, c.ins])
}

export interface Track {
  /** The calculator as the run starts from. */
  base: Calc
  /** What it shows after each of the keys: sights[0] before any, sights[n] after all. */
  sights: string[]
}

export function trackOf(card: Card, base: Calc): Track {
  const sights = [sight(base)]
  let c = base
  for (const k of card.keys) {
    c = press(c, k)
    sights.push(sight(c))
  }
  return { base, sights }
}

/** How many keys in he is (the first step onward from `was` that the display matches, else the last one before), or -1: off on his own. */
export function placeOf(t: Track, c: Calc, was: number): number {
  const s = sight(c)
  for (let j = Math.max(0, was + 1); j < t.sights.length; j++) if (t.sights[j] === s) return j
  for (let j = Math.min(was, t.sights.length - 1); j >= 0; j--) if (t.sights[j] === s) return j
  return -1
}

/** A line with nothing on it, and nothing else open: from here a run can begin again. */
export const blank = (c: Calc) => c.on && !c.line.length && !c.done && !c.menu && !c.error && !c.editing && !c.note && !c.kEdit && !c.second && !c.hyp

/** Tidied for a new card: whatever was open is shut and the line is empty (as CLEAR does); memories, settings and earlier entries stay. */
export function tidy(c: Calc): Calc {
  if (!c.on) return press(c, 'on')
  return { ...c, line: [], cur: 0, done: false, shown: null, result: '', error: null, note: null, menu: null, editing: null, kEdit: false, second: false, hyp: false, ins: false, at: c.history.length }
}

/** The key to glow, and whether it is for the job printed above it. */
export function nextKey(card: Card, place: number): { id: KeyId; above: boolean } | null {
  if (place < 0 || place >= card.keys.length) return null
  return { id: card.keys[place], above: place > 0 && card.keys[place - 1] === '2nd' && card.keys[place] !== '2nd' }
}

/** How much a card shows of its keys, by where it is in its deck: the first of them glow on the calculator, the middle ones list the keys, the last show only the sum. */
export type Help = 'glow' | 'keys' | 'sum'
export function helpOf(index: number, of: number): Help {
  const part = index / Math.max(1, of)
  return part < 0.4 ? 'glow' : part < 0.75 ? 'keys' : 'sum'
}
