/**
 * Statistics: a table of numbers (1-VAR: each with how many times it
 * comes, FRQ; 2-VAR: pairs, x and y) and what STATVAR works out from it.
 */
import { CalcError } from './value'

export interface Table {
  vars: 1 | 2
  /** 1-VAR: x and how often (y is FRQ). 2-VAR: x and y. */
  rows: { x: number; y: number }[]
}

/** One result by name: n, x (the mean), Sx, sx (σx), Ex (Σx), Ex2 (Σx²) and, with two variables, the same for y, Exy, the line's a and b, r, and x' and y' (a guess from the line). */
export function stats(t: Table, name: string, arg?: number): number {
  if (!t.rows.length) throw new CalcError('STAT')
  let n = 0
  let ex = 0
  let ex2 = 0
  let ey = 0
  let ey2 = 0
  let exy = 0
  for (const r of t.rows) {
    const f = t.vars === 1 ? r.y : 1
    if (t.vars === 1 && (!Number.isInteger(f) || f < 0)) throw new CalcError('FRQ DOMAIN')
    n += f
    ex += f * r.x
    ex2 += f * r.x * r.x
    if (t.vars === 2) {
      ey += r.y
      ey2 += r.y * r.y
      exy += r.x * r.y
    }
  }
  if (n === 0) throw new CalcError('STAT')
  const spread = (e: number, e2: number, sample: boolean) => {
    if (sample && n < 2) throw new CalcError('STAT')
    return Math.sqrt(Math.max(0, (e2 - (e * e) / n) / (sample ? n - 1 : n)))
  }
  const two = () => {
    if (t.vars !== 2) throw new CalcError('STAT')
  }
  const line = () => {
    two()
    const sxx = ex2 - (ex * ex) / n
    if (sxx === 0) throw new CalcError('STAT')
    const a = (exy - (ex * ey) / n) / sxx
    return { a, b: ey / n - (a * ex) / n }
  }
  switch (name) {
    case 'n':
      return n
    case 'x':
      return ex / n
    case 'Sx':
      return spread(ex, ex2, true)
    case 'sx':
      return spread(ex, ex2, false)
    case 'Ex':
      return ex
    case 'Ex2':
      return ex2
    case 'y':
      two()
      return ey / n
    case 'Sy':
      two()
      return spread(ey, ey2, true)
    case 'sy':
      two()
      return spread(ey, ey2, false)
    case 'Ey':
      two()
      return ey
    case 'Ey2':
      two()
      return ey2
    case 'Exy':
      two()
      return exy
    case 'a':
      return line().a
    case 'b':
      return line().b
    case 'r': {
      two()
      const sxx = ex2 - (ex * ex) / n
      const syy = ey2 - (ey * ey) / n
      if (sxx === 0 || syy === 0) throw new CalcError('STAT')
      return (exy - (ex * ey) / n) / Math.sqrt(sxx * syy)
    }
    case "x'": {
      const { a, b } = line()
      if (a === 0) throw new CalcError('DIVIDE BY 0')
      return ((arg ?? 0) - b) / a
    }
    case "y'": {
      const { a, b } = line()
      return a * (arg ?? 0) + b
    }
  }
  throw new CalcError('SYNTAX')
}
