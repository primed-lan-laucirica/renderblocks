/**
 * How an answer is written on the result line: ten figures at most, a point
 * after a whole number (15.), and a power of ten when it is too big or too
 * small for ten figures, or when SCI or ENG is on.
 */
import type { Form } from './evaluate'
import type { Val } from './value'

export type Notation = 'FLO' | 'SCI' | 'ENG'

export interface Look {
  notation: Notation
  /** Decimal places fixed at this many (FIX), or floating. */
  fix: number | null
}

const MINUS = '-'

/** A mantissa to `places` decimals, or (floating) to as many figures as fit in ten, with no zeros left trailing. */
function plain(x: number, places: number | null, figures = 10): string {
  const neg = x < 0
  const a = Math.abs(x)
  let s: string
  if (places !== null) s = a.toFixed(places)
  else {
    const whole = a < 1 ? 1 : Math.floor(Math.log10(a)) + 1
    s = a.toFixed(Math.max(0, Math.min(figures - whole, 9)))
    if (s.includes('.')) s = s.replace(/0+$/, '')
  }
  if (!s.includes('.')) s += '.'
  if (places === 0 && !s.endsWith('.')) s = `${s}.`
  return (neg && Number(s) !== 0 ? MINUS : '') + s
}

/** mantissa and power of ten: 1.2345ᴇ10 is written 1.2345×10 with the 10 raised; here, mantissa + 'ᴇ' + power. */
function powered(x: number, look: Look, step: 1 | 3): string {
  if (x === 0) return plain(0, look.fix)
  let e = Math.floor(Math.log10(Math.abs(x)))
  let m = x / 10 ** e
  // (Rounding can carry the mantissa up to 10.)
  const figures = look.fix !== null ? look.fix + 1 : 10
  if (Math.abs(Number(m.toPrecision(Math.min(figures, 10)))) >= 10) {
    e++
    m = x / 10 ** e
  }
  if (step === 3) {
    const down = ((e % 3) + 3) % 3
    e -= down
    m = x / 10 ** e
  }
  const body = plain(Number(m.toPrecision(10)), look.fix)
  return `${body}ᴇ${e < 0 ? MINUS : ''}${String(Math.abs(e)).padStart(2, '0')}`
}

export function decimal(x: number, look: Look): string {
  if (look.notation === 'SCI') return powered(x, look, 1)
  if (look.notation === 'ENG') return powered(x, look, 3)
  const a = Math.abs(Number(x.toPrecision(10)))
  // A small number keeps the nine-decimal layout while that shows anything of it (0.000018633); a power of ten only past that, or past ten figures.
  if (a !== 0 && (a >= 1e10 || Number(a.toFixed(9)) === 0)) return powered(x, { ...look }, 1)
  return plain(a < 1 ? x : Number(x.toPrecision(10)), look.fix)
}

/** n / d as the result line writes it: a mixed number (1␣3/4, a small mark after the whole part) or top-heavy (7/4). */
export function fraction(n: number, d: number, mixed: boolean): string {
  const neg = n < 0
  const a = Math.abs(n)
  const sign = neg ? MINUS : ''
  if (d === 1) return `${sign}${a}`
  if (!mixed || a < d) return `${sign}${a}/${d}`
  return `${sign}${Math.floor(a / d)}␣${a % d}/${d}`
}

/** The nearest fraction with a bottom number up to `most`, if it is the number itself (to thirteen figures). */
export function asFraction(x: number, most = 1000): { n: number; d: number } | null {
  for (let d = 1; d <= most; d++) {
    const n = Math.round(x * d)
    if (Math.abs(x - n / d) <= Math.abs(x) * 1e-12 + 1e-13) return { n, d }
  }
  return null
}

/** Degrees as degrees, minutes and seconds: 30°15′20″. */
export function dms(x: number): string {
  const neg = x < 0
  let total = Math.round(Math.abs(x) * 3600 * 100) / 100
  const d = Math.floor(total / 3600)
  total -= d * 3600
  const m = Math.floor(total / 60)
  const s = Number((total - m * 60).toFixed(2))
  return `${neg ? MINUS : ''}${d}°${m}′${s}″`
}

/** The biggest bottom number a fraction is shown with; past it, the decimal. */
export const MOST_BOTTOM = 1000

/** The answer as the result line shows it, and the answer as it is then kept (turned top-heavy, it stays so). */
export function written(val: Val, form: Form, look: Look): string {
  return shown(val, form, look)[0]
}

export function shown(val: Val, form: Form, look: Look): [string, Val] {
  if (form === 'dms') return [dms(val.v), val]
  const q = val.q && val.q.d !== 1 && val.q.d <= MOST_BOTTOM && Math.abs(val.q.n) < 1e10 ? val.q : null
  if (form === 'fd') {
    if (val.fr && q) return [decimal(val.v, look), { v: val.v }]
    const f = q ?? asFraction(val.v)
    return f && f.d !== 1 ? [fraction(f.n, f.d, true), { v: val.v, q: f, fr: true }] : [decimal(val.v, look), val]
  }
  if (form === 'abc') {
    if (!q) return [decimal(val.v, look), val]
    // A mixed number turns top-heavy; a top-heavy one turns back.
    return val.top || val.simple ? [fraction(q.n, q.d, true), { v: val.v, q: val.q, fr: true }] : [fraction(q.n, q.d, false), { v: val.v, q: val.q, fr: true, top: true }]
  }
  return val.fr && q ? [fraction(q.n, q.d, !val.top), val] : [decimal(val.v, look), val]
}
