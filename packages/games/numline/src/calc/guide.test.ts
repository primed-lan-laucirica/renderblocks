import { describe, expect, it } from 'vitest'
import GUIDE from './guide.json'
import type { KeyId } from './keys'
import { press, START, view, WIDE, type Calc } from './machine'

/**
 * TI's own worked examples ("TI-30X IIS: A Guide for Teachers", 1999, the
 * Press / Display tables of pages 30 to 101), as read off the pages into
 * guide.json: after each row's keys, what the two lines of the display show.
 * Spaces are not compared (the guide's pictures set them loosely).
 */
interface Step {
  keys: string[]
  entry: string
  result: string
  full?: string
  random?: boolean
  unsure?: boolean
  flags: string[]
}

const tidy = (s: string) => s.replace(/\s+/g, '')
/** The display as the guide writes it: the choice of a menu between underscores, ⁻ for a minus sign, E for the exponent's mark. */
function shown(c: Calc) {
  const v = view(c)
  const win = v.top.slice(v.from, v.from + WIDE).map((ch, i) => {
    const at = v.from + i
    return (v.under && at === v.under[0] ? '_' : '') + ch + (v.under && at === v.under[1] - 1 ? '_' : '')
  })
  const fix = (s: string) => s.replace(/⁻(?!¹)/g, '-').replace(/ᴇ/g, 'E')
  return { entry: tidy(fix(win.join(''))), full: tidy(fix(v.top.join(''))), result: tidy(v.bottom.replace(/ᴇ/, 'x10^')), flags: v.flags }
}

/** Rows whose top line is not compared (the answer still is), by page and row, and why. */
const SKIP: Record<string, string> = {
  '54:1': 'the STO menu is drawn with no underline; everywhere else the choice is underlined',
  '59:1': 'eleven characters with the cursor after them: the guide draws all eleven, this copy scrolls one off to show the cursor',
}

describe("TI's guide", () => {
  // (Some examples carry on from the one before: its memories, its table.)
  let c: Calc = START
  for (const ex of GUIDE as { page: number; title: string; assumes: string; steps: Step[] }[]) {
    it(`p.${ex.page} ${ex.title}`, () => {
      if (!ex.assumes.startsWith('continues')) c = START
      ex.steps.forEach((s, i) => {
        c = (s.keys as KeyId[]).reduce(press, c)
        const got = shown(c)
        const where = `p.${ex.page} row ${i + 1} [${s.keys.join(' ')}]`
        if (!SKIP[`${ex.page}:${i}`]) expect(`${where}: ${got.entry}`).toBe(`${where}: ${tidy(s.entry)}`)
        if (s.full) expect(`${where}: ${got.full}`).toBe(`${where}: ${tidy(s.full)}`)
        if (!s.random) expect(`${where}: ${got.result}`).toBe(`${where}: ${tidy(s.result)}`)
      })
    })
  }
})
