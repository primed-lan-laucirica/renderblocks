/**
 * Working out an entry line, in the calculator's own order (its Equation
 * Operating System): brackets first; then the names that open a bracket
 * (sin( log( √( …); fractions; what goes after a number (² ⁻¹ ! % and the
 * angle signs); powers and roots, left to right; the minus of a number below
 * zero (so ⁻3² is ⁻9); nPr and nCr; times and divide (2π and 2(3) are times
 * too); plus and minus; and last the changes of form (►DMS, ►F◄►D) and
 * storing (→A). ENTER closes any bracket left open.
 */
import { isDigit, isFunc, isVar, type Tok } from './tokens'
import { add, CalcError, dec, div, factorial, mul, nCr, neg, nPr, num, pow, rat, root, round13, sqrt, sub, type Val } from './value'

export type Angle = 'DEG' | 'RAD' | 'GRD'

export interface Ctx {
  angle: Angle
  ans: Val
  vars: Record<string, Val>
  /** A statistics result by name (n, x, Sx, …), or the two-variable guesses x' and y'. */
  stat: (name: string, arg?: number) => number
  /** The next random number, 0 to 1. */
  rand: () => number
}

/** How the answer is to be shown: as it comes; turned between fraction and decimal; turned between mixed and top-heavy; in degrees, minutes and seconds. */
export type Form = 'auto' | 'fd' | 'abc' | 'dms'

export interface Answer {
  val: Val
  form: Form
  /** The memory it was stored in (A to E), or rand: where the random numbers start from. */
  store?: string
}

const TURN: Record<Angle, number> = { DEG: 360, RAD: 2 * Math.PI, GRD: 400 }
const toRad = (x: number, a: Angle) => (x / TURN[a]) * 2 * Math.PI
const fromRad = (x: number, a: Angle) => (x / (2 * Math.PI)) * TURN[a]

/** Sine and cosine come out exact at the quarter turns (sin 180° is 0, not a speck). */
function circ(fn: 'sin' | 'cos' | 'tan', x: number, a: Angle): number {
  const quarters = (x / TURN[a]) * 4
  const near = Math.round(quarters)
  if (Math.abs(quarters - near) < 1e-11) {
    const k = ((near % 4) + 4) % 4
    const s = [0, 1, 0, -1][k]
    const c = [1, 0, -1, 0][k]
    if (fn === 'sin') return s
    if (fn === 'cos') return c
    if (c === 0) throw new CalcError('DOMAIN')
    return 0
  }
  const r = toRad(x, a)
  const out = fn === 'sin' ? Math.sin(r) : fn === 'cos' ? Math.cos(r) : Math.tan(r)
  return Math.abs(out) < 1e-13 ? 0 : out
}

function one(name: Tok, x: Val, ctx: Ctx): Val {
  const v = x.v
  const dom = (ok: boolean) => {
    if (!ok) throw new CalcError('DOMAIN')
  }
  switch (name) {
    case 'sin(':
      return dec(circ('sin', v, ctx.angle))
    case 'cos(':
      return dec(circ('cos', v, ctx.angle))
    case 'tan(':
      return dec(circ('tan', v, ctx.angle))
    case 'sin⁻¹(':
      dom(Math.abs(v) <= 1)
      return dec(fromRad(Math.asin(v), ctx.angle))
    case 'cos⁻¹(':
      dom(Math.abs(v) <= 1)
      return dec(fromRad(Math.acos(v), ctx.angle))
    case 'tan⁻¹(':
      return dec(fromRad(Math.atan(v), ctx.angle))
    case 'sinh(':
      return dec(Math.sinh(v))
    case 'cosh(':
      return dec(Math.cosh(v))
    case 'tanh(':
      return dec(Math.tanh(v))
    case 'sinh⁻¹(':
      return dec(Math.asinh(v))
    case 'cosh⁻¹(':
      dom(v >= 1)
      return dec(Math.acosh(v))
    case 'tanh⁻¹(':
      dom(Math.abs(v) < 1)
      return dec(Math.atanh(v))
    case 'log(':
      dom(v > 0)
      return whole(Math.log10(v))
    case 'ln(':
      dom(v > 0)
      return whole(Math.log(v))
    case '10^(':
      return pow(num(10), x)
    case 'e^(':
      return dec(Math.exp(v))
    case '√(':
      return sqrt(x)
    case 'x′(':
      return dec(ctx.stat("x'", v))
    case 'y′(':
      return dec(ctx.stat("y'", v))
  }
  throw new CalcError('SYNTAX')
}

/** A result that is a whole number but for float dust (log 1000 is 3). */
const whole = (x: number) => (Math.abs(x - Math.round(x)) < 1e-12 ? num(Math.round(x)) : dec(x))

function two(name: Tok, a: Val, b: Val, ctx: Ctx): Val {
  switch (name) {
    case 'RANDI(': {
      if (!Number.isInteger(a.v) || !Number.isInteger(b.v) || a.v > b.v) throw new CalcError('DOMAIN')
      return num(a.v + Math.floor(ctx.rand() * (b.v - a.v + 1)))
    }
    case 'R►Pr(':
      return whole(Math.hypot(a.v, b.v))
    case 'R►Pθ(':
      return dec(fromRad(Math.atan2(b.v, a.v), ctx.angle))
    case 'P►Rx(':
      return dec(a.v * circ('cos', b.v, ctx.angle))
    case 'P►Ry(':
      return dec(a.v * circ('sin', b.v, ctx.angle))
  }
  throw new CalcError('SYNTAX')
}
const TWO = ['RANDI(', 'R►Pr(', 'R►Pθ(', 'P►Rx(', 'P►Ry(']

class Reader {
  toks: Tok[]
  ctx: Ctx
  at = 0
  constructor(toks: Tok[], ctx: Ctx) {
    this.toks = toks
    this.ctx = ctx
  }
  peek() {
    return this.toks[this.at]
  }
  take(t: Tok) {
    if (this.toks[this.at] !== t) return false
    this.at++
    return true
  }
  get done() {
    return this.at >= this.toks.length
  }

  /** Whether what comes next could begin a number (so two things side by side are a times). */
  begins() {
    const t = this.peek()
    return t !== undefined && (isDigit(t) || t === '.' || t === 'pi' || t === 'ans' || t === '(' || t === 'RAND' || isVar(t) || isFunc(t) || t.startsWith('st:'))
  }

  sum(): Val {
    let left = this.product()
    for (;;) {
      if (this.take('+')) left = add(left, this.product())
      else if (this.take('-')) left = sub(left, this.product())
      else return left
    }
  }
  product(): Val {
    let left = this.choose()
    for (;;) {
      if (this.take('*')) left = mul(left, this.choose())
      else if (this.take('/')) left = div(left, this.choose())
      else if (this.begins()) left = mul(left, this.choose())
      else return left
    }
  }
  choose(): Val {
    let left = this.signed()
    for (;;) {
      if (this.take('nPr')) left = nPr(left, this.signed())
      else if (this.take('nCr')) left = nCr(left, this.signed())
      else return left
    }
  }
  signed(): Val {
    return this.take('neg') ? neg(this.signed()) : this.power()
  }
  power(): Val {
    let left = this.after()
    for (;;) {
      if (this.take('^')) left = pow(left, this.exponent())
      else if (this.take('xrt')) left = root(left, this.exponent())
      else return left
    }
  }
  /** What a power is raised to: it may be below zero (2^⁻3). */
  exponent(): Val {
    return this.take('neg') ? neg(this.exponent()) : this.after()
  }
  after(): Val {
    let v = this.first()
    for (;;) {
      if (this.take('sq')) v = mul(v, v)
      else if (this.take('inv')) v = v.fr && v.q ? rat(v.q.d, v.q.n, true) : div(num(1), v)
      else if (this.take('!')) v = factorial(v)
      else if (this.take('%')) v = dec(v.v / 100)
      else if (this.take('deg')) v = this.dms(v)
      else if (this.take('rad')) v = dec(fromRad(v.v, this.ctx.angle))
      else if (this.take('grd')) v = dec((v.v / 400) * TURN[this.ctx.angle])
      else return v
    }
  }
  /** 30°15′20″: degrees, then minutes and seconds if they are written; as an angle in the mode it is in. */
  dms(d: Val): Val {
    let deg = d.v
    const save = this.at
    if (this.begins() && !isFunc(this.peek()) && this.peek() !== '(') {
      const m = this.first()
      if (this.take('min')) {
        deg += m.v / 60
        const again = this.at
        if (this.begins() && !isFunc(this.peek()) && this.peek() !== '(') {
          const s = this.first()
          if (this.take('sec')) deg += s.v / 3600
          else this.at = again
        }
      } else this.at = save
    }
    return dec((deg / 360) * TURN[this.ctx.angle])
  }

  first(): Val {
    const t = this.peek()
    if (t === undefined) throw new CalcError('SYNTAX')
    if (isDigit(t) || t === '.') return this.number()
    this.at++
    if (t === 'pi') return dec(Math.PI)
    if (t === 'ans') return this.ctx.ans
    if (t === 'RAND') return dec(round13(this.ctx.rand()))
    if (isVar(t)) return this.ctx.vars[t] ?? num(0)
    if (t.startsWith('st:')) return dec(this.ctx.stat(t.slice(3)))
    if (t === '(') {
      const v = this.sum()
      this.close()
      return v
    }
    if (isFunc(t)) {
      const a = this.sum()
      if (TWO.includes(t)) {
        if (!this.take(',')) throw new CalcError(this.done ? 'ARGUMENT' : 'SYNTAX')
        const b = this.sum()
        this.close()
        return two(t, a, b, this.ctx)
      }
      this.close()
      return one(t, a, this.ctx)
    }
    throw new CalcError('SYNTAX')
  }
  /** A bracket's end: written, or left to ENTER at the end of the line. */
  close() {
    if (!this.take(')') && !this.done && !['sto', 'toDMS', 'toFD', 'toAbc'].includes(this.peek())) throw new CalcError('SYNTAX')
  }

  digits(): string {
    let s = ''
    while (!this.done && (isDigit(this.peek()) || this.peek() === '.')) s += this.toks[this.at++]
    return s
  }
  /** A number as written: 12, 1.5, 2ᴇ3, or a fraction, 3⌟4 and 1⌟3⌟4. */
  number(): Val {
    const s = this.digits()
    if ((s.match(/\./g) ?? []).length > 1 || s === '.') throw new CalcError('SYNTAX')
    if (this.take('ee')) {
      const minus = this.take('neg')
      const e = this.digits()
      if (!/^\d{1,2}$/.test(e)) throw new CalcError('SYNTAX')
      return dec(Number(`${s}e${minus ? '-' : ''}${e}`))
    }
    if (this.peek() !== 'frac') return s.includes('.') ? dec(Number(s)) : num(Number(s))
    const parts = [s]
    while (this.take('frac')) parts.push(this.digits())
    if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) throw new CalcError('SYNTAX')
    const n = parts.map(Number)
    if (parts.length === 3) return rat(n[0] * n[2] + n[1], n[2], true)
    const v = rat(n[0], n[1], true)
    return n[0] > n[1] ? { ...v, simple: true } : v
  }
}

/** Work out a line. Throws a CalcError (SYNTAX, DOMAIN, …) when it cannot be. */
export function evaluate(toks: Tok[], ctx: Ctx): Answer {
  const r = new Reader(toks, ctx)
  const val = r.sum()
  let form: Form = 'auto'
  let store: string | undefined
  if (r.take('toDMS')) form = 'dms'
  else if (r.take('toFD')) form = 'fd'
  else if (r.take('toAbc')) form = 'abc'
  if (r.take('sto')) {
    store = r.peek()
    if (!store || !(isVar(store) || store === 'rand')) throw new CalcError('SYNTAX')
    r.at++
  }
  if (!r.done) throw new CalcError('SYNTAX')
  return { val, form, store }
}
