/**
 * The characters that get blown through the town: any number at all as a
 * Numberblock usually stands, plus every character he made in Designer (read
 * from shared storage). Each becomes a physics body shaped exactly like its
 * design — a tall tower catches the wind, a wide square holds its ground —
 * and heavier the bigger its number.
 */
import { cubeShape, cubeSide, draggable, firstShape, fmt, slots, startSlots, steps, type Shape } from '@renderblocks/designer/shapes'
import { DEFAULT_LOOK, fromDesign, visibleLook, type Design, type Look } from '@renderblocks/designer/look'
import { lineupRanges, MAX_MEMBERS, type SetId } from './sets'
import { cubeProfile, type Point } from './projection'

export interface Character {
  key: string
  n: bigint
  shape: Shape
  leftovers: number[]
  look: Look
  /** From Designer (his own) or a standard one. */
  mine: boolean
}

/** Characters bigger than this (in blocks, either way) are shrunk to fit the town. */
export const MAX_SIZE = 9

const sh = (kind: Shape['kind'], cols: number, rows: number, left = 0): Shape => ({ kind, cols: BigInt(cols), rows: BigInt(rows), left: BigInt(left) })

/**
 * Use Designer's cube for every perfect cube, even a sixth power such as
 * 64. One is a unit cube. An explicit saved arrangement takes its own path
 * through fromShared, so a saved 8 × 8 and the usual 4³ can play together.
 */
export function standard(n: bigint): Character {
  const v = Number(n)
  const cube = n === 1n ? { ...sh('cube', 1, 1), deep: 1n } : cubeShape(n)
  let shape: Shape
  if (cube) shape = cube
  else if (n <= 10n) shape = v === 4 ? sh('square', 2, 2) : v === 9 ? sh('square', 3, 3) : v === 6 || v === 10 ? sh('rectangle', 2, v / 2) : sh('tower', 1, v)
  else if (n <= 20n) shape = sh('pairs', 2, Math.floor(v / 2), v % 2)
  else shape = firstShape(n)
  return { key: `n-${n}`, n, shape, leftovers: startSlots(shape), look: visibleLook(shape, DEFAULT_LOOK), mine: false }
}

/** Match the equation to the arrangement, including T(1) and 1³. */
export function numberLabel(entry: bigint | Character) {
  const n = typeof entry === 'bigint' ? entry : entry.n
  const value = fmt(n)
  const k = typeof entry !== 'bigint' && entry.shape.kind === 'steps' ? entry.shape.cols : 0n
  const side = k ? 0n : n === 1n ? 1n : cubeSide(n)
  const power = k ? '= T(' + fmt(k) + ')' : side ? '= ' + fmt(side) + '³' : ''
  return { value, power, full: power ? value + ' ' + power : value }
}

/** The cards shown: Numberblocks 1–20. */
export const STANDARD = Array.from({ length: 20 }, (_, i) => standard(BigInt(i + 1)))

const lastTriangle = BigInt(MAX_MEMBERS * (MAX_MEMBERS + 1) / 2)
const stepCount = (n: bigint) => n <= lastTriangle ? steps(n) : 0n

/** The same value can be an ordinary block, a specific design, or one
 * member of Step Squad. Preserve the choice for each individual rider. */
export function memberKey(set: SetId, n: number | string) {
  return set === 'triangular' && stepCount(BigInt(n)) ? 'steps-' + n : 'n-' + n
}

function staircase(n: bigint): Character | null {
  const k = stepCount(n)
  if (!k) return null
  const shape: Shape = { kind: 'steps', cols: k, rows: k, left: 0n }
  return { key: 'steps-' + n, n, shape, leftovers: [], look: { ...DEFAULT_LOOK, arms: 'none', legs: 'none' }, mine: false }
}

export function fromKey(key: string, mine: Character[]): Character | null {
  const m = /^(n|mine|steps)-([1-9]\d*)$/.exec(key)
  if (!m) return null
  if (m[1] === 'mine') return mine.find((c) => c.key === key) ?? null
  const n = BigInt(m[2])
  return m[1] === 'steps' ? staircase(n) : standard(n)
}

/** Older versions stored only the number. Recognize an intact Add All
 * preset once. Leave single numbers, Designer items and partial runs alone. */
export function restoreLineup(saved: unknown, mine: Character[], legacy: boolean): string[] {
  if (!Array.isArray(saved)) return []
  const keys = saved.filter((k): k is string => typeof k === 'string')
    .map(k => k.replace(/^std-/, 'n-'))
    .filter(k => /^n-[1-9]\d*$/.test(k) || fromKey(k, mine) !== null)
  if (!legacy || !keys.includes('n-3')) return keys
  const sizes = new Set(lineupRanges('triangular').map(r => Math.floor((Math.sqrt(8 * r.to + 1) - 1) / 2)))
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] !== 'n-1' || keys[i + 1] !== 'n-3') continue
    let k = 1
    while (keys[i + k - 1] === 'n-' + (k * (k + 1) / 2)) k++
    const length = k - 1
    if (sizes.has(length)) {
      for (let j = i; j < i + length; j++) keys[j] = keys[j].replace(/^n-/, 'steps-')
    }
    i += length - 1
  }
  return keys
}

/** His Designer characters (newest numbers first), from the shared "designs" record. */
export function fromShared(raw: string | null): Character[] {
  try {
    const designs = JSON.parse(raw ?? '{}') as Record<string, Design>
    return Object.values(designs)
      .map((d) => fromDesign(d))
      .filter((d): d is NonNullable<typeof d> => d !== null)
      .map((d) => ({ key: `mine-${d.n}`, n: d.n, shape: d.shape, leftovers: d.leftovers, look: visibleLook(d.shape, d.look), mine: true }))
  } catch {
    return []
  }
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * The body in cell units (one block = 1, origin at the bottom-left of the
 * full rows): rectangles that together cover every block, its bounds, and
 * the scale it's drawn and simulated at (1, or smaller for giants).
 */
export function body(c: Character): { rects: Rect[]; hull?: Point[]; x0: number; x1: number; y0: number; y1: number; scale: number } {
  const s = c.shape
  if (s.kind === 'cube') {
    const { hull, w, h } = cubeProfile(s)
    return { rects: [{ x: 0, y: 0, w, h }], hull, x0: 0, x1: w, y0: 0, y1: h, scale: Math.min(1, MAX_SIZE / Math.max(w, h)) }
  }
  const cols = Number(s.cols)
  const rows = Number(s.rows)
  const rects: Rect[] = []
  // Rapier already uses a convex hull above 24 columns. Its five outer
  // vertices are known directly, without allocating 50,005,000 rectangles
  // across a full lineup. The drawing still uses the exact step count.
  if (s.kind === 'steps' && !c.mine && cols > 24) {
    const hull = [{ x: 0, y: 0 }, { x: cols, y: 0 }, { x: cols, y: cols }, { x: cols - 1, y: cols }, { x: 0, y: 1 }]
    return { rects, hull, x0: 0, x1: cols, y0: 0, y1: cols, scale: Math.min(1, MAX_SIZE / cols) }
  }
  if (s.kind === 'steps') for (let k = 0; k < cols; k++) rects.push({ x: k, y: 0, w: 1, h: k + 1 })
  else if (rows > 0) rects.push({ x: 0, y: 0, w: cols, h: rows })
  if (draggable(s) && c.leftovers.length) {
    const cells = slots(s)
    for (const i of c.leftovers) if (cells[i]) rects.push({ x: cells[i].col, y: cells[i].row, w: 1, h: 1 })
  } else if (s.left > 0n && s.kind !== 'steps') rects.push({ x: 0, y: rows, w: Number(s.left), h: 1 })
  const x0 = Math.min(...rects.map((r) => r.x))
  const x1 = Math.max(...rects.map((r) => r.x + r.w))
  const y0 = Math.min(...rects.map((r) => r.y))
  const y1 = Math.max(...rects.map((r) => r.y + r.h))
  const scale = Math.min(1, MAX_SIZE / Math.max(x1 - x0, y1 - y0))
  return { rects, x0, x1, y0, y1, scale }
}

/**
 * Its mass: the number of blocks, so Ten is ten times One — growing more
 * slowly past a thousand, so a giant is heavy but the physics stays steady.
 */
export function mass(n: bigint): number {
  const v = Number(n)
  return v <= 1000 ? v : 1000 * (1 + Math.log10(v / 1000))
}
