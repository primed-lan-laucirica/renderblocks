/**
 * The keys of the TI-30X IIS, where they are on the calculator: nine rows,
 * the arrow pad at the top right and ENTER two rows tall at the bottom
 * right. Each key's own name is on it; its second job (after 2nd) is printed
 * above it.
 */

export type KeyId =
  | '2nd' | 'drg' | 'del' | 'left' | 'right' | 'up' | 'down'
  | 'log' | 'prb' | 'dms'
  | 'ln' | 'abc' | 'data' | 'statvar' | 'clear'
  | 'pi' | 'sin' | 'cos' | 'tan' | 'div'
  | 'pow' | 'inv' | 'lpar' | 'rpar' | 'mul'
  | 'sq' | '7' | '8' | '9' | 'sub'
  | 'memvar' | '4' | '5' | '6' | 'add'
  | 'sto' | '1' | '2' | '3' | 'enter'
  | 'on' | '0' | 'dot' | 'neg'

/** What kind of key it is, for its colour: the 2nd key, a number, one of the four sums and ENTER, or the rest. */
export type KeyKind = 'second' | 'digit' | 'sum' | 'other' | 'arrow'

export interface KeyDef {
  id: KeyId
  /** What is printed on it. */
  label: string
  /** What is printed above it: its job after 2nd. */
  above?: string
  /** A word printed small on the key itself (ENTER, over its =). */
  small?: string
  kind: KeyKind
  /** Column 0–4 and row 0–8 on the calculator; ENTER is two rows tall. */
  col: number
  row: number
  tall?: boolean
}

const k = (id: KeyId, label: string, above: string | undefined, kind: KeyKind, col: number, row: number, tall = false): KeyDef => ({ id, label, above, kind, col, row, tall: tall || undefined })

export const KEYS: KeyDef[] = [
  k('2nd', '2nd', undefined, 'second', 0, 0),
  k('drg', 'DRG', 'SCI/ENG', 'other', 1, 0),
  k('del', 'DEL', 'INS', 'other', 2, 0),
  k('log', 'LOG', '10ˣ', 'other', 0, 1),
  k('prb', 'PRB', 'F◄►D', 'other', 1, 1),
  k('dms', '° ′ ″', 'R◄►P', 'other', 2, 1),
  k('ln', 'LN', 'eˣ', 'other', 0, 2),
  k('abc', 'A b/c', 'A b/c◄►d/e', 'other', 1, 2),
  k('data', 'DATA', 'STAT', 'other', 2, 2),
  k('statvar', 'STATVAR', 'EXIT STAT', 'other', 3, 2),
  k('clear', 'CLEAR', undefined, 'other', 4, 2),
  k('pi', 'π', 'HYP', 'other', 0, 3),
  k('sin', 'SIN', 'SIN⁻¹', 'other', 1, 3),
  k('cos', 'COS', 'COS⁻¹', 'other', 2, 3),
  k('tan', 'TAN', 'TAN⁻¹', 'other', 3, 3),
  k('div', '÷', 'K', 'sum', 4, 3),
  k('pow', '^', 'ˣ√', 'other', 0, 4),
  k('inv', 'x⁻¹', 'EE', 'other', 1, 4),
  k('lpar', '(', '%', 'other', 2, 4),
  k('rpar', ')', ',', 'other', 3, 4),
  k('mul', '×', undefined, 'sum', 4, 4),
  k('sq', 'x²', '√', 'other', 0, 5),
  k('7', '7', undefined, 'digit', 1, 5),
  k('8', '8', undefined, 'digit', 2, 5),
  k('9', '9', undefined, 'digit', 3, 5),
  k('sub', '−', undefined, 'sum', 4, 5),
  k('memvar', 'MEMVAR', 'CLRVAR', 'other', 0, 6),
  k('4', '4', undefined, 'digit', 1, 6),
  k('5', '5', undefined, 'digit', 2, 6),
  k('6', '6', undefined, 'digit', 3, 6),
  k('add', '+', undefined, 'sum', 4, 6),
  k('sto', 'STO►', 'RCL', 'other', 0, 7),
  k('1', '1', undefined, 'digit', 1, 7),
  k('2', '2', undefined, 'digit', 2, 7),
  k('3', '3', undefined, 'digit', 3, 7),
  { ...k('enter', '=', undefined, 'sum', 4, 7, true), small: 'ENTER' },
  k('on', 'ON', 'OFF', 'other', 0, 8),
  k('0', '0', 'RESET', 'digit', 1, 8),
  k('dot', '.', 'FIX', 'digit', 2, 8),
  k('neg', '(−)', 'ANS', 'digit', 3, 8),
]

/** The arrow pad, in the top right corner over the first two rows. */
export const ARROWS: KeyDef[] = [k('up', '▲', undefined, 'arrow', 0, 0), k('left', '◀', undefined, 'arrow', 0, 0), k('right', '▶', undefined, 'arrow', 0, 0), k('down', '▼', undefined, 'arrow', 0, 0)]

export const KEY: Record<KeyId, KeyDef> = Object.fromEntries([...KEYS, ...ARROWS].map((d) => [d.id, d])) as Record<KeyId, KeyDef>

/** A key as a card or a strip names it: √ is "2nd" then "x²", with the job it does written over the second ("√"). */
export interface Cap {
  id: KeyId
  /** Its job here, when that is the one printed above it. */
  above?: string
}

/** A run of keys as caps: a key after 2nd is shown with the job printed above it. */
export function caps(keys: KeyId[]): Cap[] {
  return keys.map((id, i) => (i > 0 && keys[i - 1] === '2nd' && id !== '2nd' && KEY[id].above ? { id, above: KEY[id].above } : { id }))
}
