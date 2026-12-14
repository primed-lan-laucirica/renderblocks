/**
 * What stands on the entry line. Each press of a key puts down one token (a
 * digit, a sign, or a whole name with its bracket, sin( ), and the cursor and
 * DEL move over a token as one thing, as on the calculator.
 */

/** A token's id; what the display shows for it is in SHOWS (itself, when not listed). */
export type Tok = string

export const SHOWS: Record<string, string> = {
  '*': '*',
  '/': '/',
  neg: '⁻',
  sq: '²',
  inv: '⁻¹',
  xrt: 'ˣ√',
  nPr: ' nPr ',
  nCr: ' nCr ',
  rand: 'rand',
  pi: 'π',
  ans: 'Ans',
  frac: '⌟',
  ee: 'ᴇ',
  sto: '→',
  toDMS: '►DMS',
  toFD: '►F◄►D',
  toAbc: '►Ab/c◄►d/e',
  deg: '°',
  min: '′',
  sec: '″',
  rad: 'r',
  grd: 'g',
  // Statistics: the names STATVAR puts down.
  'st:n': 'n',
  'st:x': 'x̄',
  'st:Sx': 'Sx',
  'st:sx': 'σx',
  'st:y': 'ȳ',
  'st:Sy': 'Sy',
  'st:sy': 'σy',
  'st:Ex': 'Σx',
  'st:Ex2': 'Σx²',
  'st:Ey': 'Σy',
  'st:Ey2': 'Σy²',
  'st:Exy': 'Σxy',
  'st:a': 'a',
  'st:b': 'b',
  'st:r': 'r',
}

export const show = (t: Tok) => SHOWS[t] ?? t
export const showAll = (toks: Tok[]) => toks.map(show).join('')

/** A line of the display as its character cells: a raised ⁻¹ is one cell, so are the little fractions b/c and d/e of ►Ab/c◄►d/e, and a bar over a letter (x̄) stays with its letter. */
export const cells = (s: string): string[] => s.match(/⁻¹|b\/c|d\/e|[^\u0300-\u036f][\u0300-\u036f]*/gu) ?? []
/** How many cells tokens take on the entry line. */
export const width = (toks: Tok[]) => cells(showAll(toks)).length

export const isDigit = (t: Tok) => t.length === 1 && t >= '0' && t <= '9'
export const VARS = ['A', 'B', 'C', 'D', 'E']
export const isVar = (t: Tok) => VARS.includes(t)

/** Names that open a bracket: one argument, or (the last five) two with a comma between. */
export const FUNCS = ['sin(', 'cos(', 'tan(', 'sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(', 'sinh(', 'cosh(', 'tanh(', 'sinh⁻¹(', 'cosh⁻¹(', 'tanh⁻¹(', 'log(', 'ln(', '10^(', 'e^(', '√(', 'RANDI(', 'R►Pr(', 'R►Pθ(', 'P►Rx(', 'P►Ry(', 'x′(', 'y′(']
export const isFunc = (t: Tok) => FUNCS.includes(t)

/** Signs that go after a number and work on what is before them. */
export const POSTFIX = ['sq', 'inv', '!', '%', 'deg', 'min', 'sec', 'rad', 'grd']
/** Signs that go between two numbers. */
export const BINARY = ['+', '-', '*', '/', '^', 'xrt', 'nPr', 'nCr']
/** What can only follow something: typed first after an answer, it is put after Ans. */
export const NEEDS_LEFT = [...BINARY, ...POSTFIX, 'sto', 'toDMS', 'toFD', 'toAbc']
