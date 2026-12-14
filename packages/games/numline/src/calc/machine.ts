/**
 * The calculator itself: what it holds (the entry line and its cursor, the
 * answer, its memories and settings, earlier entries) and what each key
 * does to that. `press` takes it and a key and gives the calculator after;
 * `view` says what its two-line display shows. Nothing here draws anything.
 *
 * It follows TI's guide for the TI-30X IIS ("A Guide for Teachers", 1999),
 * whose worked examples are this file's tests (guide.test.ts).
 */
import { evaluate, type Angle, type Ctx, type Form } from './evaluate'
import { decimal, shown, written, type Notation } from './format'
import type { KeyId } from './keys'
import { stats, type Table } from './stats'
import { cells, NEEDS_LEFT, show, showAll, VARS, width, type Tok } from './tokens'
import { CalcError, num, type ErrKind, type Val } from './value'

/** A row of choices on the top line, one underlined; the bottom line may show the underlined one's value. */
export type MenuKind = 'drg' | 'notation' | 'fix' | 'prb' | 'dms' | 'rp' | 'stat' | 'statvar' | 'exitstat' | 'reset' | 'memvar' | 'sto' | 'rcl'

export interface Menu {
  kind: MenuKind
  items: string[]
  at: number
}

/** The statistics table being filled in: which row and which of its two cells, and what has been typed there. */
export interface Editing {
  row: number
  cell: 0 | 1
  typed: Tok[]
  /** What ENTER has just kept, on the result line. */
  kept: string
}

export interface Calc {
  on: boolean
  /** The entry line, and where in it the cursor is (line.length: after the end). */
  line: Tok[]
  cur: number
  /** Typing pushes in (INS) instead of writing over. */
  ins: boolean
  second: boolean
  hyp: boolean
  /** The result line. */
  result: string
  /** The line has been worked out: the next key begins a new one. */
  done: boolean
  /** The answer that is showing, so a change of FIX or SCI can write it again. */
  shown: { val: Val; form: Form } | null
  error: ErrKind | null
  /** A word the top line shows until the next key (MEM CLEARED). */
  note: string | null
  /** Earlier entries, oldest first, and which is showing (history.length: the new line). */
  history: Tok[][]
  at: number
  ans: Val
  vars: Record<string, Val>
  angle: Angle
  notation: Notation
  fix: number | null
  /** The constant: what is put after each entry while K is on. */
  k: Tok[]
  kOn: boolean
  /** The entry line is the constant being written (after 2nd K). */
  kEdit: boolean
  menu: Menu | null
  /** Statistics: the table (one or two numbers a row), while STAT is on. */
  stat: Table | null
  editing: Editing | null
  /** Where the random numbers have got to. */
  seed: number
}

export const START: Calc = {
  on: true,
  line: [],
  cur: 0,
  ins: false,
  second: false,
  hyp: false,
  result: '',
  done: false,
  shown: null,
  error: null,
  note: null,
  history: [],
  at: 0,
  ans: num(0),
  vars: {},
  angle: 'DEG',
  notation: 'FLO',
  fix: null,
  k: [],
  kOn: false,
  kEdit: false,
  menu: null,
  stat: null,
  editing: null,
  // (The guide's own calculator shows this seed before one is stored.)
  seed: 1083958869,
}

/** The entry line holds this many characters. */
export const ROOM = 88
/** The display shows this many of them at once. */
export const WIDE = 11
/** How many earlier entries are kept. */
const DEEP = 40

const look = (c: Calc) => ({ notation: c.notation, fix: c.fix })

/** The next random number (0 to 1) and the seed after it (the guide's own: from a seed of 1 come 0.000018633 and 0.745579721). */
const MOD = 2147483563
function random(seed: number): [number, number] {
  const next = (seed * 40014) % MOD
  return [next / MOD, next]
}

function ctxOf(c: Calc, box: { seed: number }): Ctx {
  return {
    angle: c.angle,
    ans: c.ans,
    vars: c.vars,
    stat: (name, arg) => {
      if (!c.stat) throw new CalcError('SYNTAX')
      return stats(c.stat, name, arg)
    },
    rand: () => {
      const [r, s] = random(box.seed)
      box.seed = s
      return r
    },
  }
}

// ── menus ────────────────────────────────────────────────────────────────

const STATVARS_1 = ['st:n', 'st:x', 'st:Sx', 'st:sx', 'st:Ex', 'st:Ex2']
const STATVARS_2 = ['st:n', 'st:x', 'st:Sx', 'st:sx', 'st:y', 'st:Sy', 'st:sy', 'st:Ex', 'st:Ex2', 'st:Ey', 'st:Ey2', 'st:Exy', 'st:a', 'st:b', 'st:r', 'x′(', 'y′(']

function menuOf(c: Calc, kind: MenuKind): Menu {
  switch (kind) {
    case 'drg':
      return { kind, items: ['DEG', 'RAD', 'GRD'], at: ['DEG', 'RAD', 'GRD'].indexOf(c.angle) }
    case 'notation':
      return { kind, items: ['FLO', 'SCI', 'ENG'], at: ['FLO', 'SCI', 'ENG'].indexOf(c.notation) }
    case 'fix':
      return { kind, items: ['F', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], at: c.fix === null ? 0 : c.fix + 1 }
    case 'prb':
      return { kind, items: ['nPr', 'nCr', '!', 'RAND', 'RANDI('], at: 0 }
    case 'dms':
      return { kind, items: ['deg', 'min', 'sec', 'rad', 'grd', 'toDMS'], at: 0 }
    case 'rp':
      return { kind, items: ['R►Pr(', 'R►Pθ(', 'P►Rx(', 'P►Ry('], at: 0 }
    case 'stat':
      return { kind, items: ['1-VAR', '2-VAR', 'CLRDATA'], at: c.stat ? c.stat.vars - 1 : 0 }
    case 'statvar':
      if (!c.stat || !c.stat.rows.length) throw new CalcError('STAT')
      return { kind, items: c.stat.vars === 1 ? STATVARS_1 : STATVARS_2, at: 0 }
    case 'exitstat':
      if (!c.stat) throw new CalcError('STAT')
      return { kind, items: ['Y', 'N'], at: 0 }
    case 'reset':
      return { kind, items: ['N', 'Y'], at: 0 }
    case 'memvar':
      return { kind, items: VARS, at: 0 }
    case 'sto':
      return { kind, items: [...VARS, 'rand'], at: 0 }
    case 'rcl':
      return { kind, items: [...VARS, 'rand'], at: 0 }
  }
}

/** What a menu's row reads: a word before it, and each choice as the display writes it. */
const MENU_HEAD: Partial<Record<MenuKind, string>> = { exitstat: 'EXIT ST:', reset: 'RESET: ' }
const menuWord = (m: Menu, i: number) => show(m.items[i]).trim().replace('(', '').replace('►DMS', '►DMS')

/** A menu too wide for the display is in screens: which choices each holds. The two guesses, x′ and y′, have the last to themselves. */
function screens(m: Menu): number[][] {
  if (m.kind === 'fix' || MENU_HEAD[m.kind]) return [m.items.map((_, i) => i)]
  const out: number[][] = [[]]
  let used = 0
  m.items.forEach((t, i) => {
    const w = cells(menuWord(m, i)).length
    const row = out[out.length - 1]
    if (row.length && (used + 1 + w > WIDE || t === 'x′(')) {
      out.push([i])
      used = w
    } else {
      row.push(i)
      used += (row.length > 1 ? 1 : 0) + w
    }
  })
  return out
}

/** The value a menu shows under its underlined choice. */
function menuValue(c: Calc, m: Menu): string {
  const t = m.items[m.at]
  try {
    if (m.kind === 'memvar' || m.kind === 'rcl' || m.kind === 'sto') {
      if (t === 'rand') return decimal(c.seed, { notation: 'FLO', fix: null })
      // (STO shows what is about to be stored: the answer on the display.)
      return m.kind === 'sto' ? c.result : written(c.vars[t] ?? num(0), 'auto', look(c))
    }
    if (m.kind === 'statvar' && c.stat && t.startsWith('st:')) return decimal(stats(c.stat, t.slice(3)), look(c))
  } catch {
    return ''
  }
  return ''
}

// ── the entry line ───────────────────────────────────────────────────────

/** Put tokens down at the cursor: over what is there, or pushed in (INS, or at the end). A new line begins after an answer. */
function put(c: Calc, toks: Tok[]): Calc {
  let { line, cur } = c
  if (c.done) {
    line = []
    cur = 0
  }
  // On an empty line, a sign that needs something before it works on the last answer: + becomes Ans+.
  if (!line.length && !c.kEdit && NEEDS_LEFT.includes(toks[0])) {
    line = ['ans']
    cur = 1
  }
  const next = c.ins || cur >= line.length ? [...line.slice(0, cur), ...toks, ...line.slice(cur)] : [...line.slice(0, cur), ...toks, ...line.slice(cur + toks.length)]
  if (width(next) > ROOM) return c
  return { ...c, line: next, cur: cur + toks.length, done: false, shown: null, result: '', at: c.done ? c.history.length : c.at }
}

function fresh(c: Calc): Calc {
  return { ...c, line: [], cur: 0, done: false, shown: null, result: '', at: c.history.length, ins: false }
}

/** ENTER: work the line out. Again after an answer, it works the same line out again; with K on, the constant is put after the line (after Ans, when nothing new was typed). */
function enter(c: Calc): Calc {
  if (c.kEdit) return { ...fresh(c), k: c.line, kOn: c.line.length > 0, kEdit: false, note: c.line.length ? `K=${showAll(c.line)}` : null }
  let line = c.line
  if (c.kOn) line = c.done || !line.length ? ['ans', ...c.k] : [...line, ...c.k]
  if (!line.length) return c
  const box = { seed: c.seed }
  try {
    const a = evaluate(line, ctxOf(c, box))
    const [result, kept] = shown(a.val, a.form, look(c))
    const vars = a.store && a.store !== 'rand' ? { ...c.vars, [a.store]: kept } : c.vars
    const seed = a.store === 'rand' ? Math.max(1, Math.abs(Math.round(a.val.v)) % MOD) : box.seed
    const same = c.done && c.history.length > 0 && c.history[c.history.length - 1] === line
    const history = same ? c.history : [...c.history, line].slice(-DEEP)
    return { ...c, line, cur: line.length, done: true, result, shown: { val: kept, form: a.form === 'dms' ? 'dms' : 'auto' }, ans: kept, vars, history, at: history.length, seed, ins: false }
  } catch (e) {
    if (e instanceof CalcError) return { ...c, line, cur: line.length, error: e.kind, result: '', shown: null }
    throw e
  }
}

/** A setting that changes how answers are written (FIX, SCI) writes the one that is showing again. */
function rewrite(c: Calc): Calc {
  return c.done && c.shown ? { ...c, result: written(c.shown.val, c.shown.form, look(c)) } : c
}

/** A number as the keys that would type it (RCL puts a memory's value on the line, not its name). */
function typed(v: Val): Tok[] {
  const s = decimal(v.v, { notation: 'FLO', fix: null }).replace(/\.$/, '')
  return [...s].map((ch) => (ch === '-' ? 'neg' : ch === 'ᴇ' ? 'ee' : ch))
}

// ── statistics: the table ────────────────────────────────────────────────

function cellValue(t: Table, e: Editing): number | null {
  const r = t.rows[e.row]
  if (!r) return e.cell === 1 ? 1 : null
  return e.cell === 0 ? r.x : r.y
}

/** Keep what has been typed in a cell of the table. */
function setCell(c: Calc, e: Editing): Calc {
  if (!c.stat || !e.typed.length) return c
  const box = { seed: c.seed }
  let v: number
  try {
    v = evaluate(e.typed, ctxOf(c, box)).val.v
    if (c.stat.vars === 1 && e.cell === 1 && (!Number.isInteger(v) || v < 0 || v > 99)) throw new CalcError('FRQ DOMAIN')
  } catch (err) {
    if (err instanceof CalcError) return { ...c, error: err.kind }
    throw err
  }
  const rows = c.stat.rows.slice()
  const was = rows[e.row] ?? { x: 0, y: 1 }
  rows[e.row] = e.cell === 0 ? { ...was, x: v } : { ...was, y: v }
  return { ...c, stat: { ...c.stat, rows } }
}

const at = (row: number, cell: 0 | 1): Editing => ({ row, cell, typed: [], kept: '' })

/** A key while the table is open: numbers are typed into the cell, ENTER keeps it, and the arrows keep it and move on (down a row: x, then FRQ or y, then the next x). */
function dataKey(c: Calc, key: KeyId, tok: Tok[] | null): Calc {
  const e = c.editing!
  if (tok) return { ...c, editing: { ...e, typed: [...e.typed, ...tok], kept: '' } }
  if (key === 'del') return { ...c, editing: { ...e, typed: e.typed.slice(0, -1) } }
  if (key === 'clear') return e.typed.length ? { ...c, editing: { ...e, typed: [] } } : { ...c, editing: null }
  const saved = setCell(c, e)
  if (saved.error) return saved
  const t = saved.stat!
  if (key === 'enter') {
    const v = cellValue(t, e)
    return { ...saved, editing: { ...e, typed: [], kept: v === null || (e.cell === 0 && !t.rows[e.row]) ? '' : decimal(v, look(c)) } }
  }
  if (key === 'down') {
    // Past the last row that has a number in it there is nothing further down.
    if (e.cell === 0 && e.row >= t.rows.length) return { ...saved, editing: at(e.row, 0) }
    return { ...saved, editing: e.cell === 0 ? at(e.row, 1) : at(e.row + 1, 0) }
  }
  if (e.cell === 1) return { ...saved, editing: at(e.row, 0) }
  return { ...saved, editing: e.row === 0 ? at(0, 0) : at(e.row - 1, 1) }
}

// ── a key ────────────────────────────────────────────────────────────────

/** What a key puts on the entry line (its own job, or its second), if it puts anything. */
function tokensOf(key: KeyId, second: boolean, hyp: boolean): Tok[] | null {
  if (!second) {
    if (/^\d$/.test(key)) return [key]
    switch (key) {
      case 'dot':
        return ['.']
      case 'add':
        return ['+']
      case 'sub':
        return ['-']
      case 'mul':
        return ['*']
      case 'div':
        return ['/']
      case 'pow':
        return ['^']
      case 'inv':
        return ['inv']
      case 'sq':
        return ['sq']
      case 'lpar':
        return ['(']
      case 'rpar':
        return [')']
      case 'pi':
        return ['pi']
      case 'neg':
        return ['neg']
      case 'abc':
        return ['frac']
      case 'log':
        return ['log(']
      case 'ln':
        return ['ln(']
      case 'sin':
      case 'cos':
      case 'tan':
        return [`${key}${hyp ? 'h' : ''}(`]
    }
    return null
  }
  switch (key) {
    case 'log':
      return ['10^(']
    case 'ln':
      return ['e^(']
    case 'prb':
      return ['toFD']
    case 'abc':
      return ['toAbc']
    case 'sin':
    case 'cos':
    case 'tan':
      return [`${key}${hyp ? 'h' : ''}⁻¹(`]
    case 'pow':
      return ['xrt']
    case 'inv':
      return ['ee']
    case 'lpar':
      return ['%']
    case 'rpar':
      return [',']
    case 'sq':
      return ['√(']
    case 'neg':
      return ['ans']
  }
  return null
}

const MENU_KEY: Partial<Record<KeyId, [MenuKind | null, MenuKind | null]>> = {
  drg: ['drg', 'notation'],
  prb: ['prb', null],
  dms: ['dms', 'rp'],
  data: [null, 'stat'],
  statvar: ['statvar', 'exitstat'],
  memvar: ['memvar', null],
  sto: ['sto', 'rcl'],
  '0': [null, 'reset'],
  dot: [null, 'fix'],
}

function choose(c: Calc, m: Menu): Calc {
  const t = m.items[m.at]
  const shut = { ...c, menu: null }
  switch (m.kind) {
    case 'drg':
      return { ...shut, angle: t as Angle }
    case 'notation':
      return rewrite({ ...shut, notation: t as Notation })
    case 'fix':
      return rewrite({ ...shut, fix: t === 'F' ? null : Number(t) })
    case 'prb':
    case 'dms':
    case 'rp':
    case 'statvar':
      return put(shut, [t])
    case 'stat':
      if (t === 'CLRDATA') return c.stat ? { ...shut, stat: { vars: c.stat.vars, rows: [] } } : shut
      return { ...shut, stat: { vars: t === '1-VAR' ? 1 : 2, rows: c.stat?.vars === (t === '1-VAR' ? 1 : 2) ? c.stat.rows : [] } }
    case 'exitstat':
      return t === 'Y' ? { ...fresh(shut), stat: null, editing: null } : shut
    case 'reset':
      return t === 'Y' ? { ...START, note: 'MEM CLEARED' } : shut
    case 'memvar':
      return put(shut, [t])
    case 'sto': {
      // What is stored is the line (or, on an empty line or after an answer, the answer). A to E are stored at once; rand is put on the line for ENTER.
      const base = c.done || !c.line.length ? ['ans'] : c.line
      const line = [...base, 'sto', t]
      const put = { ...shut, line, cur: line.length, done: false, result: '', shown: null }
      return t === 'rand' ? put : enter(put)
    }
    case 'rcl':
      return put(shut, t === 'rand' ? typed(num(c.seed)) : typed(c.vars[t] ?? num(0)))
  }
}

function menuKey(c: Calc, m: Menu, key: KeyId): Calc | null {
  if (key === 'left') return { ...c, menu: { ...m, at: (m.at + m.items.length - 1) % m.items.length } }
  if (key === 'right') return { ...c, menu: { ...m, at: (m.at + 1) % m.items.length } }
  if (key === 'enter') return choose(c, m)
  if (key === 'clear') return { ...c, menu: null }
  if (m.kind === 'fix' && /^\d$/.test(key)) return rewrite({ ...c, menu: null, fix: Number(key) })
  if (m.kind === 'fix' && key === 'dot') return rewrite({ ...c, menu: null, fix: null })
  // (The guide types the second number straight after nPr and nCr, with no ENTER to choose.)
  if (m.kind === 'prb' && m.at < 2 && /^\d$/.test(key)) return put(choose(c, m), [key])
  return null
}

/** The calculator after a key. */
export function press(c0: Calc, key: KeyId): Calc {
  // (It always comes on in degrees.)
  if (!c0.on) return key === 'on' ? { ...c0, on: true, angle: 'DEG' } : c0
  if (key === '2nd') return { ...c0, second: !c0.second }
  const second = c0.second
  const hyp = c0.hyp
  const c: Calc = { ...c0, second: false, hyp: false, note: null }

  if (key === 'on') return second ? { ...fresh(c), on: false, menu: null, error: null, editing: null, kEdit: false } : c
  if (c.error) return key === 'clear' ? { ...c, error: null, done: false } : c
  try {
    return act(c, key, second, hyp)
  } catch (e) {
    if (e instanceof CalcError) return { ...c, menu: null, error: e.kind }
    throw e
  }
}

function act(c: Calc, key: KeyId, second: boolean, hyp: boolean): Calc {

  if (c.menu) {
    const after = !second ? menuKey(c, c.menu, key) : null
    if (after) return after
    c = { ...c, menu: null }
  }

  const tok = tokensOf(key, second, hyp)

  if (c.editing && c.stat) {
    const handled = tok !== null || (!second && ['del', 'clear', 'enter', 'down', 'up'].includes(key))
    if (handled) return dataKey(c, key, tok)
    c = { ...setCell(c, c.editing), editing: null }
    if (c.error) return c
  }

  if (tok) return put(c, tok)

  const menu = MENU_KEY[key]?.[second ? 1 : 0]
  if (menu) return { ...c, menu: menuOf(c, menu) }

  if (second) {
    switch (key) {
      case 'pi':
        return { ...c, hyp: !hyp }
      case 'del':
        return { ...c, ins: !c.ins }
      case 'memvar':
        return { ...c, vars: {} }
      case 'div':
        // K: on, and the line is the constant to write; again, and it is off.
        if (c.kOn || c.kEdit) return { ...fresh(c), kOn: false, kEdit: false }
        if (c.stat) return c
        return { ...fresh(c), kEdit: true, line: c.k, cur: c.k.length }
      case 'left':
        return c.done ? c : { ...c, cur: 0 }
      case 'right':
        return c.done ? c : { ...c, cur: c.line.length }
      case 'up':
        return c.history.length ? { ...c, line: c.history[0], cur: c.history[0].length, at: 0, done: false, shown: null, result: '' } : c
      case 'down':
        return fresh(c)
    }
    return c
  }

  switch (key) {
    case 'data':
      if (!c.stat) throw new CalcError('STAT')
      return { ...c, editing: at(0, 0) }
    case 'enter':
      return enter(c)
    case 'clear':
      // In the middle of a line, CLEAR clears from the cursor on; at its end, the whole line.
      if (!c.done && c.cur > 0 && c.cur < c.line.length) return { ...c, line: c.line.slice(0, c.cur) }
      return fresh(c)
    case 'del': {
      if (c.done) return c
      if (c.cur < c.line.length) return { ...c, line: [...c.line.slice(0, c.cur), ...c.line.slice(c.cur + 1)] }
      return c.cur > 0 ? { ...c, line: c.line.slice(0, -1), cur: c.cur - 1 } : c
    }
    case 'left':
      // After an answer the arrows go back into the line, to change it.
      return c.done ? { ...c, done: false, shown: null, cur: Math.max(0, c.line.length - 1) } : { ...c, cur: Math.max(0, c.cur - 1) }
    case 'right':
      return c.done ? { ...c, done: false, shown: null, cur: 0 } : { ...c, cur: Math.min(c.line.length, c.cur + 1) }
    case 'up': {
      const at = Math.min(c.at, c.history.length) - 1
      return at < 0 ? c : { ...c, line: c.history[at], cur: c.history[at].length, at, done: false, shown: null, result: '' }
    }
    case 'down': {
      const at = c.at + 1
      if (at > c.history.length) return c
      return at === c.history.length ? fresh(c) : { ...c, line: c.history[at], cur: c.history[at].length, at, done: false, shown: null, result: '' }
    }
  }
  return c
}

/** The calculator after a run of keys. */
export const run = (keys: KeyId[], from: Calc = START) => keys.reduce(press, from)

// ── the display ──────────────────────────────────────────────────────────

export interface View {
  on: boolean
  /** The top line, whole, as character cells (the display shows WIDE of them, from `from`). */
  top: string[]
  from: number
  /** The cell the cursor blinks on (none: after an answer, in a menu). */
  cursor: number | null
  /** The cells of the top line that are underlined (a menu's choice). */
  under: [number, number] | null
  bottom: string
  /** The small words lit along the display: 2nd HYP FIX SCI ENG STAT DEG RAD GRAD K, and ← → ↑ ↓ for more to see. */
  flags: string[]
}

const SUB = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n: number) => [...String(n)].map((d) => SUB[Number(d)]).join('')

export function view(c: Calc): View {
  if (!c.on) return { on: false, top: [], from: 0, cursor: null, under: null, bottom: '', flags: [] }
  const flags: string[] = []
  if (c.second) flags.push('2nd')
  if (c.hyp) flags.push('HYP')
  if (c.fix !== null) flags.push('FIX')
  if (c.notation !== 'FLO') flags.push(c.notation)
  if (c.stat) flags.push('STAT')
  flags.push(c.angle === 'GRD' ? 'GRAD' : c.angle)
  if (c.kOn) flags.push('K')
  const still = (top: string, bottom = ''): View => ({ on: true, top: cells(top), from: 0, cursor: null, under: null, bottom, flags })

  if (c.error) return still(c.error, 'Error')
  if (c.note) return still(c.note)

  if (c.menu) {
    const m = c.menu
    const all = screens(m)
    const n = all.findIndex((row) => row.includes(m.at))
    let top = MENU_HEAD[m.kind] ?? ''
    let under: [number, number] | null = null
    all[n].forEach((i, k) => {
      if (k > 0 && m.kind !== 'fix') top += ' '
      const w = menuWord(m, i)
      if (i === m.at) under = [cells(top).length, cells(top).length + cells(w).length]
      top += w
    })
    if (n > 0) flags.push('←')
    if (n < all.length - 1) flags.push('→')
    return { on: true, top: cells(top), from: 0, cursor: null, under, bottom: menuValue(c, m), flags }
  }

  if (c.editing && c.stat) {
    const e = c.editing
    const name = c.stat.vars === 1 && e.cell === 1 ? 'FRQ' : `${e.cell === 0 ? 'X' : 'Y'}${sub(e.row + 1)}`
    const had = cellValue(c.stat, e)
    const top = cells(`${name}=${e.typed.length ? showAll(e.typed) : had === null || (e.cell === 0 && !c.stat.rows[e.row]) ? '' : decimal(had, { notation: 'FLO', fix: null }).replace(/\.$/, '')}`)
    flags.push('↑', '↓')
    return { on: true, top, from: Math.max(0, top.length - WIDE), cursor: null, under: null, bottom: e.kept, flags }
  }

  const head = c.kEdit ? 'K=' : ''
  const top = cells(head + showAll(c.line))
  const cursor = c.done ? null : head.length + width(c.line.slice(0, c.cur))
  // The window follows the cursor; a worked-out line is shown from its start.
  const from = cursor === null ? 0 : Math.max(0, cursor - (WIDE - 1))
  if (from > 0) flags.push('←')
  if (top.length - from > WIDE) flags.push('→')
  if (c.at > 0) flags.push('↑')
  if (c.at < c.history.length) flags.push('↓')
  return { on: true, top, from, cursor, under: null, bottom: c.result, flags }
}
