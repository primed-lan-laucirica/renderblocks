/**
 * Cube Raining — Two-Stage Set & Range Catalog (matched to Sneeze²'s breadth)
 *
 * 7 band families (Cubes, Squares, Step Triangles, Powers, Factors, Rectangles, Factorials)
 * with Core, Bigger (up to billions/trillions), Tiny/Decimal (down to 0.0001), and
 * custom keypad-built ranges.
 */

import { NB_BRIGHT, primaryColorForValue, wearCountForValue } from './nbColor'

export type RainSetId = 'cubes' | 'squares' | 'steps' | 'powers' | 'factors' | 'rects' | 'factorials'
export type RainRangeTier = 'core' | 'big' | 'tiny'

export type StageThemeId = 'meadow' | 'teal-rain' | 'studio-squares' | 'synthwave-rain' | 'storm-night'
export type MusicStyleId = 'cubes-classic' | 'cubes-rain2' | 'cubes-epic3' | 'squares-funk' | 'synthwave'

export type BlockFaceStyle =
  | 'one'
  | 'octo'
  | 'cube27'
  | 'window64'
  | 'cube125'
  | 'cube216'
  | 'rainbow343'
  | 'octo512'
  | 'mosaic729'
  | 'crimson1000'
  | 'rainbow12c'
  | 'orange13c'
  | 'green16c'
  | 'silver17c'
  | 'heart19c'
  | 'magenta20c'
  | 'rainbow7'
  | 'gray9'
  | 'white10'
  | 'standard'

export interface RainCharacter {
  value: number
  /** Full formatted number shown on every shape, e.g. "1,000", "0.001", "1,000,000,000,000". */
  label: string
  /** Math expression / notation shown alongside the number, e.g. "10³", "4²", "T(10)", "5!", "3 × 5". */
  notation: string
  /** Secondary subtitle. */
  sublabel: string
  /** Grid shape or staircase silhouette. */
  shapeKind?: 'grid' | 'stairs'
  /** Front-face grid columns & rows (capped visually to <= 10 so big numbers render cleanly). */
  cols: number
  rows: number
  /** Visual 2.5D depth extrusion (1 = flat, 2–5 = chunky 3D cube). */
  depth: number
  /** Relative display scale (0.24 = tiny One, 0.96 = towering finale). */
  scale: number
  /** Base weather/chaos intensity in Auto Curve mode (0 = sunny, 1 = thunderstorm). */
  naturalChaos: number
  /** Decimal places to preserve when speaking/formatting (<1 decimal chains). */
  decimalPlaces?: number
  color: string
  accent?: string
  faceStyle?: BlockFaceStyle
  danceStyle: 'hop' | 'spin' | 'wobble' | 'stomp' | 'fly' | 'march'
}

export interface RainRange {
  id: string
  setId: RainSetId
  tier: RainRangeTier
  title: string
  subtitle: string
  badge: string
  stageTheme: StageThemeId
  musicStyle: MusicStyleId
  characters: RainCharacter[]
}

export interface RainSet {
  id: RainSetId
  title: string
  subtitle: string
  badge: string
  gradient: [string, string]
  stageTheme: StageThemeId
  musicStyle: MusicStyleId
  /** Prompt text on the "Any range" custom keypad button. */
  customPrompt: string
  /** Min/max input bounds for the custom range keypad. */
  customBounds: { min: number; max: number; unitLabel: string; bases?: number[] }
  ranges: RainRange[]
}

/** Legacy alias preserved for compatibility with existing callers/tests. */
export type RainSeriesId = 'cubes1' | 'cubes2' | 'squares' | 'factorials' | 'powers' | 'mix'
export interface RainSeries {
  id: RainSeriesId
  title: string
  subtitle: string
  badge: string
  gradient: [string, string]
  stageTheme: StageThemeId
  musicStyle: MusicStyleId
  characters: RainCharacter[]
}

export const NB_COLORS: Record<number, string> = { ...NB_BRIGHT }

export function colorForNumber(n: number, decimalPlaces?: number): string {
  if (!Number.isFinite(n) || n <= 0) return '#CBD5E1'
  return primaryColorForValue(n, decimalPlaces)
}

const SUP_DIGITS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
}

export function toSup(n: number | string): string {
  return String(n)
    .split('')
    .map((ch) => SUP_DIGITS[ch] ?? ch)
    .join('')
}

export function fmtVal(n: number, maxFrac = 4): string {
  if (!Number.isFinite(n)) return '0'
  if (Math.abs(n) >= 1 && Number.isInteger(n)) {
    return n.toLocaleString('en-US')
  }
  const fixed = Number(n.toFixed(maxFrac))
  return fixed.toLocaleString('en-US', { maximumFractionDigits: maxFrac })
}

const DANCES: RainCharacter['danceStyle'][] = ['hop', 'spin', 'wobble', 'fly', 'march', 'stomp']

function danceFor(idx: number): RainCharacter['danceStyle'] {
  return DANCES[idx % DANCES.length]
}

function rampScale(idx: number, total: number, min = 0.28, max = 0.96): number {
  if (total <= 1) return 0.72
  return Number((min + (idx / (total - 1)) * (max - min)).toFixed(2))
}

function rampChaos(idx: number, total: number, min = 0.06, max = 0.98): number {
  if (total <= 1) return 0.55
  return Number((min + (idx / (total - 1)) * (max - min)).toFixed(2))
}

/** Exact near-square [cols, rows] factorization with cols <= rows and cols * rows === n. */
function bestRectDims(n: number): [number, number] {
  const safe = Math.max(1, Math.round(n))
  if (safe === 1) return [1, 1]
  if (safe === 2 || safe === 3 || safe === 5 || safe === 7) return [1, safe]
  if (safe === 10) return [2, 5]
  for (let d = Math.floor(Math.sqrt(safe)); d >= 1; d--) {
    if (safe % d === 0) {
      return [d, safe / d]
    }
  }
  return [1, safe]
}

function canonicalFaceStyle(value: number, decimalPlaces?: number): BlockFaceStyle {
  const wear = wearCountForValue(value, decimalPlaces)
  if (wear === 1n) return 'one'
  if (wear === 8n) return 'octo'
  return 'standard'
}

// ---------------------------------------------------------------------------
// Mathematically exact character builders using Designer place-value colours
// ---------------------------------------------------------------------------

function makeCubeChar(side: number, idx: number, total: number, minScale = 0.26, minChaos = 0.05): RainCharacter {
  const s = Math.max(1, Math.round(side))
  const val = s ** 3
  return {
    value: val,
    label: fmtVal(val),
    notation: `${fmtVal(s)}³`,
    sublabel: `${fmtVal(s)} × ${fmtVal(s)} × ${fmtVal(s)}`,
    cols: s,
    rows: s,
    depth: s,
    scale: rampScale(idx, total, minScale, 0.96),
    naturalChaos: rampChaos(idx, total, minChaos, 0.98),
    color: colorForNumber(val),
    faceStyle: canonicalFaceStyle(val),
    danceStyle: danceFor(idx),
  }
}

function makeDecimalCubeChar(tenths: number, idx: number, total: number): RainCharacter {
  const side = tenths / 10
  const val = Number((side ** 3).toFixed(3))
  const s = Math.max(1, Math.round(tenths))
  return {
    value: val,
    label: fmtVal(val, 3),
    notation: `${fmtVal(side, 1)}³`,
    sublabel: `${fmtVal(side, 1)} × ${fmtVal(side, 1)} × ${fmtVal(side, 1)}`,
    cols: s,
    rows: s,
    depth: s,
    scale: rampScale(total - 1 - idx, total, 0.28, 0.88),
    naturalChaos: rampChaos(idx, total, 0.14, 0.86),
    decimalPlaces: 3,
    color: colorForNumber(val, 3),
    faceStyle: canonicalFaceStyle(val, 3),
    danceStyle: danceFor(idx),
  }
}

function makeSquareChar(side: number, idx: number, total: number, minScale = 0.28): RainCharacter {
  const s = Math.max(1, Math.round(side))
  const val = s * s
  return {
    value: val,
    label: fmtVal(val),
    notation: `${fmtVal(s)}²`,
    sublabel: `${fmtVal(s)} × ${fmtVal(s)}`,
    cols: s,
    rows: s,
    depth: 1,
    scale: rampScale(idx, total, minScale, 0.95),
    naturalChaos: rampChaos(idx, total, 0.06, 0.94),
    color: colorForNumber(val),
    faceStyle: canonicalFaceStyle(val),
    danceStyle: danceFor(idx),
  }
}

function makeDecimalSquareChar(side: number, places: number, idx: number, total: number): RainCharacter {
  const val = Number((side * side).toFixed(places * 2))
  const s = Math.max(1, Math.round(side * 10 ** places))
  return {
    value: val,
    label: fmtVal(val, places * 2),
    notation: `${fmtVal(side, places)}²`,
    sublabel: `${fmtVal(side, places)} × ${fmtVal(side, places)}`,
    cols: s,
    rows: s,
    depth: 1,
    scale: rampScale(total - 1 - idx, total, 0.26, 0.88),
    naturalChaos: rampChaos(idx, total, 0.12, 0.84),
    decimalPlaces: places * 2,
    color: colorForNumber(val, places * 2),
    faceStyle: canonicalFaceStyle(val, places * 2),
    danceStyle: danceFor(idx),
  }
}

function triangleNum(k: number): number {
  return (k * (k + 1)) / 2
}

function makeStepChar(k: number, idx: number, total: number, minScale = 0.28): RainCharacter {
  const steps = Math.max(1, Math.round(k))
  const val = triangleNum(steps)
  return {
    value: val,
    label: fmtVal(val),
    notation: `T(${fmtVal(steps)})`,
    sublabel: steps <= 4 ? Array.from({ length: steps }, (_, i) => i + 1).join('+') : `1+2+…+${fmtVal(steps)}`,
    shapeKind: 'stairs',
    cols: steps,
    rows: steps,
    depth: 1,
    scale: rampScale(idx, total, minScale, 0.95),
    naturalChaos: rampChaos(idx, total, 0.08, 0.95),
    color: colorForNumber(val),
    faceStyle: canonicalFaceStyle(val),
    danceStyle: idx % 2 === 0 ? 'march' : 'hop',
  }
}

function makeDecimalStepChar(k: number, scalePow: number, idx: number, total: number): RainCharacter {
  const steps = Math.max(1, Math.round(k))
  const val = Number((triangleNum(steps) / 10 ** scalePow).toFixed(scalePow))
  return {
    value: val,
    label: fmtVal(val, scalePow),
    notation: `T(${steps}) ÷ ${fmtVal(10 ** scalePow)}`,
    sublabel: `${steps} tiny steps`,
    shapeKind: 'stairs',
    cols: steps,
    rows: steps,
    depth: 1,
    scale: rampScale(total - 1 - idx, total, 0.3, 0.86),
    naturalChaos: rampChaos(idx, total, 0.12, 0.8),
    decimalPlaces: scalePow,
    color: colorForNumber(val, scalePow),
    faceStyle: canonicalFaceStyle(val, scalePow),
    danceStyle: 'march',
  }
}

function makePowerChar(base: number, exp: number, idx: number, total: number): RainCharacter {
  const raw = base ** exp
  const isFrac = exp < 0
  const places = isFrac ? Math.min(4, Math.max(1, Math.ceil(-exp * Math.log10(base)) + 1)) : 0
  const val = isFrac ? Number(raw.toFixed(places)) : raw

  let cols = 1
  let rows = 1
  let depth = 1
  if (exp === 0) {
    cols = 1
    rows = 1
    depth = 1
  } else if (!isFrac && exp >= 3 && exp % 3 === 0) {
    // True perfect cube (e.g. 2³=8, 2⁶=64, 2⁹=512, 3³=27, 10³=1000)
    const side = base ** (exp / 3)
    cols = side
    rows = side
    depth = side
  } else if (!isFrac) {
    if (exp === 1 && (base === 2 || base === 3 || base === 5)) {
      cols = 1
      rows = base
    } else if (val === 10) {
      cols = 2
      rows = 5
    } else {
      // Exact O(1) near-square upright factorization: cols = base^floor(e/2), rows = base^ceil(e/2)
      const lo = Math.floor(exp / 2)
      const hi = exp - lo
      cols = base ** lo
      rows = base ** hi
    }
  } else {
    // Negative powers: exact block count for their decimal wear count (e.g. 0.5 -> 1×5, 0.25 -> 5×5, 0.125 -> 5×5×5)
    const wear = Number(wearCountForValue(val, places))
    const cbrt = Math.round(Math.cbrt(wear))
    if (wear > 1 && cbrt ** 3 === wear) {
      cols = cbrt
      rows = cbrt
      depth = cbrt
    } else {
      const [c, r] = bestRectDims(wear)
      cols = c
      rows = r
    }
  }

  return {
    value: val,
    label: fmtVal(val, places),
    notation: `${base}${toSup(exp)}`,
    sublabel: exp === 0 ? 'Power of zero' : `${base} to the ${exp}`,
    cols,
    rows,
    depth,
    scale: isFrac ? rampScale(total - 1 - idx, total, 0.28, 0.88) : rampScale(idx, total, 0.28, 0.96),
    naturalChaos: rampChaos(idx, total, 0.1, 0.98),
    decimalPlaces: places || undefined,
    color: colorForNumber(val, places || undefined),
    faceStyle: canonicalFaceStyle(val, places || undefined),
    danceStyle: danceFor(idx),
  }
}

function makeFactorChar(n: number, idx: number, total: number): RainCharacter {
  const [r, c] = bestRectDims(n)
  return {
    value: n,
    label: fmtVal(n),
    notation: `${fmtVal(r)} × ${fmtVal(c)}`,
    sublabel: 'Super Rectangle',
    cols: r,
    rows: c,
    depth: 1,
    scale: rampScale(idx, total, 0.36, 0.95),
    naturalChaos: rampChaos(idx, total, 0.1, 0.96),
    color: colorForNumber(n),
    faceStyle: canonicalFaceStyle(n),
    danceStyle: danceFor(idx),
  }
}

function makeRectChar(r: number, c: number, idx: number, total: number): RainCharacter {
  const val = r * c
  return {
    value: val,
    label: fmtVal(val),
    notation: `${fmtVal(r)} × ${fmtVal(c)}`,
    sublabel: `Area ${fmtVal(val)}`,
    cols: c,
    rows: r,
    depth: 1,
    scale: rampScale(idx, total, 0.34, 0.95),
    naturalChaos: rampChaos(idx, total, 0.1, 0.94),
    color: colorForNumber(val),
    faceStyle: canonicalFaceStyle(val),
    danceStyle: danceFor(idx),
  }
}

function factorial(n: number): number {
  let out = 1
  for (let i = 2; i <= n; i++) out *= i
  return out
}

function makeFactorialChar(n: number, idx: number, total: number): RainCharacter {
  const val = factorial(n)
  const [r, c] = bestRectDims(val)
  return {
    value: val,
    label: fmtVal(val),
    notation: `${n}!`,
    sublabel: n <= 1 ? `${n} factorial` : `1 × 2 × … × ${n}`,
    cols: r,
    rows: c,
    depth: 1,
    scale: rampScale(idx, total, 0.26, 0.96),
    naturalChaos: rampChaos(idx, total, 0.12, 1.0),
    color: colorForNumber(val),
    faceStyle: canonicalFaceStyle(val),
    danceStyle: n >= 6 ? 'stomp' : danceFor(idx),
  }
}

const seq = (from: number, to: number): number[] => {
  const out: number[] = []
  const step = from <= to ? 1 : -1
  for (let x = from; step > 0 ? x <= to : x >= to; x += step) out.push(x)
  return out
}

// ---------------------------------------------------------------------------
// 7 Sets matching Sneeze²'s full breadth (Core + Bigger + Tiny/Decimals)
// ---------------------------------------------------------------------------

const RATOT_SIDES = [4, 8, 16, 32, 64, 100, 200, 400, 600, 800, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 100000]
const BIG_CUBES_1 = [25, 30, 40, 50, 60, 70, 80, 90, 100]
const BIG_CUBES_2 = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]
const BIG_CUBES_3 = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000]
const BIG_SQUARES_1 = [25, 30, 40, 50, 60, 70, 80, 90, 100]
const BIG_SQUARES_2 = [200, 500, 1000, 2000, 3000, 5000, 7500, 10000]
const BIG_STEPS_1 = [25, 30, 40, 50, 60, 75, 90, 100]
const BIG_STEPS_2 = [200, 500, 1000, 2000, 5000, 10000]

const SMALL_FACTORS = [12, 16, 18, 20, 24, 30, 36, 48, 60, 72, 100]
const MED_FACTORS = [120, 144, 180, 200, 240, 300, 360, 400]
const BIG_FACTORS = [500, 600, 720, 840, 1000, 1200, 2000, 2520, 3600, 5000, 5040, 7200, 10000]

const SMALL_RECTS: [number, number][] = [[2, 3], [3, 5], [4, 6], [5, 8], [6, 9], [6, 10], [8, 12], [8, 13], [13, 21]]
const MED_RECTS: [number, number][] = [[12, 20], [15, 25], [16, 24], [18, 48], [20, 30], [21, 34], [34, 55]]
const FIB_RECTS: [number, number][] = [[2, 3], [3, 5], [5, 8], [8, 13], [13, 21], [21, 34], [34, 55], [55, 89], [89, 144], [144, 233], [233, 377], [610, 987], [2584, 4181]]
const BIG_RECTS: [number, number][] = [[55, 89], [89, 144], [100, 160], [100, 250], [144, 233], [233, 377], [360, 1000], [610, 987], [1000, 1600], [2584, 4181], [6000, 10000]]

export const RAIN_SETS: RainSet[] = [
  {
    id: 'cubes',
    title: 'Cubes Band',
    subtitle: 'n³ · 0.001 to 1 Trillion',
    badge: 'n³',
    gradient: ['#38BDF8', '#1E3A8A'],
    stageTheme: 'meadow',
    musicStyle: 'cubes-classic',
    customPrompt: 'Any cube range (1³–10,000³)',
    customBounds: { min: 1, max: 10000, unitLabel: 'side n (for n³)' },
    ranges: [
      {
        id: 'cubes:1-10',
        setId: 'cubes',
        tier: 'core',
        title: 'Cubes Band 1',
        subtitle: '1 → 1,000 · Sunny to Storm',
        badge: '1³–10³',
        stageTheme: 'meadow',
        musicStyle: 'cubes-classic',
        characters: seq(1, 10).map((s, i, a) => makeCubeChar(s, i, a.length, 0.24, 0.04)),
      },
      {
        id: 'cubes:11-20',
        setId: 'cubes',
        tier: 'core',
        title: 'Cubes Band 2',
        subtitle: '1,331 → 8,000 · Deep Rain',
        badge: '11³–20³',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(11, 20).map((s, i, a) => makeCubeChar(s, i, a.length, 0.62, 0.48)),
      },
      {
        id: 'cubes:1-20',
        setId: 'cubes',
        tier: 'core',
        title: 'Full Cubes 1–20',
        subtitle: '1 → 8,000 · Complete Run',
        badge: '1³–20³',
        stageTheme: 'meadow',
        musicStyle: 'cubes-classic',
        characters: seq(1, 20).map((s, i, a) => makeCubeChar(s, i, a.length, 0.24, 0.04)),
      },
      {
        id: 'cubes:25-100',
        setId: 'cubes',
        tier: 'big',
        title: 'Mega Cubes',
        subtitle: '15,625 → 1,000,000',
        badge: '25³–100³',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: BIG_CUBES_1.map((s, i, a) => makeCubeChar(s, i, a.length, 0.54, 0.42)),
      },
      {
        id: 'cubes:100-1000',
        setId: 'cubes',
        tier: 'big',
        title: 'Million to Billion',
        subtitle: '1M → 1,000,000,000',
        badge: '100³–1,000³',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: BIG_CUBES_2.map((s, i, a) => makeCubeChar(s, i, a.length, 0.58, 0.55)),
      },
      {
        id: 'cubes:1000-10000',
        setId: 'cubes',
        tier: 'big',
        title: 'Billion to Trillion',
        subtitle: '1B → 1,000,000,000,000',
        badge: '1K³–10K³',
        stageTheme: 'synthwave-rain',
        musicStyle: 'cubes-epic3',
        characters: BIG_CUBES_3.map((s, i, a) => makeCubeChar(s, i, a.length, 0.62, 0.65)),
      },
      {
        id: 'cubes:tiny-tenths',
        setId: 'cubes',
        tier: 'tiny',
        title: 'Tiny Cubes',
        subtitle: '1 → 0.001 · Thousandths',
        badge: '1³→0.1³',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(10, 1).map((t, i, a) => makeDecimalCubeChar(t, i, a.length)),
      },
    ],
  },
  {
    id: 'squares',
    title: 'Squares Band',
    subtitle: 'n² · 0.0001 to 10 Billion',
    badge: 'n²',
    gradient: ['#A855F7', '#EC4899'],
    stageTheme: 'studio-squares',
    musicStyle: 'squares-funk',
    customPrompt: 'Any square range (1²–100,000²)',
    customBounds: { min: 1, max: 100000, unitLabel: 'side n (for n²)' },
    ranges: [
      {
        id: 'squares:1-10',
        setId: 'squares',
        tier: 'core',
        title: 'Squares 1–10',
        subtitle: '1 → 100 · Studio Groove',
        badge: '1²–10²',
        stageTheme: 'studio-squares',
        musicStyle: 'squares-funk',
        characters: seq(1, 10).map((s, i, a) => makeSquareChar(s, i, a.length, 0.28)),
      },
      {
        id: 'squares:11-20',
        setId: 'squares',
        tier: 'core',
        title: 'Square Club 11–20',
        subtitle: '121 → 400 · Meadow Rain',
        badge: '11²–20²',
        stageTheme: 'meadow',
        musicStyle: 'squares-funk',
        characters: seq(11, 20).map((s, i, a) => makeSquareChar(s, i, a.length, 0.56)),
      },
      {
        id: 'squares:1-20',
        setId: 'squares',
        tier: 'core',
        title: 'Full Square Club',
        subtitle: '1 → 400 · All 20 Squares',
        badge: '1²–20²',
        stageTheme: 'studio-squares',
        musicStyle: 'squares-funk',
        characters: seq(1, 20).map((s, i, a) => makeSquareChar(s, i, a.length, 0.28)),
      },
      {
        id: 'squares:25-100',
        setId: 'squares',
        tier: 'big',
        title: 'Big Squares',
        subtitle: '625 → 10,000',
        badge: '25²–100²',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-classic',
        characters: BIG_SQUARES_1.map((s, i, a) => makeSquareChar(s, i, a.length, 0.52)),
      },
      {
        id: 'squares:200-10000',
        setId: 'squares',
        tier: 'big',
        title: 'Mega Squares',
        subtitle: '40,000 → 100,000,000',
        badge: '200²–10K²',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: BIG_SQUARES_2.map((s, i, a) => makeSquareChar(s, i, a.length, 0.58)),
      },
      {
        id: 'squares:ratot',
        setId: 'squares',
        tier: 'big',
        title: 'RATOT Ladder',
        subtitle: '16 → 10,000,000,000 (Sneeze²)',
        badge: '4²–100K²',
        stageTheme: 'synthwave-rain',
        musicStyle: 'synthwave',
        characters: RATOT_SIDES.map((s, i, a) => makeSquareChar(s, i, a.length, 0.34)),
      },
      {
        id: 'squares:tiny-tenths',
        setId: 'squares',
        tier: 'tiny',
        title: 'Tenths Squares',
        subtitle: '1 → 0.01 · Hundredths',
        badge: '1²→0.1²',
        stageTheme: 'studio-squares',
        musicStyle: 'squares-funk',
        characters: seq(10, 1).map((t, i, a) => makeDecimalSquareChar(t / 10, 1, i, a.length)),
      },
      {
        id: 'squares:tiny-hundredths',
        setId: 'squares',
        tier: 'tiny',
        title: 'Micro Squares',
        subtitle: '0.01 → 0.0001 · Ten-Thousandths',
        badge: '0.1²→0.01²',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(10, 1).map((t, i, a) => makeDecimalSquareChar(t / 100, 2, i, a.length)),
      },
    ],
  },
  {
    id: 'steps',
    title: 'Step Triangles',
    subtitle: '1+2+…+n · Step Squads to 50M',
    badge: 'T(n)',
    gradient: ['#F97316', '#E11D48'],
    stageTheme: 'meadow',
    musicStyle: 'cubes-classic',
    customPrompt: 'Any step range (T(1)–T(10,000))',
    customBounds: { min: 1, max: 10000, unitLabel: 'height n (for T(n))' },
    ranges: [
      {
        id: 'steps:1-10',
        setId: 'steps',
        tier: 'core',
        title: 'Step Squad 1–10',
        subtitle: '1 → 55 · Classic Steps',
        badge: 'T(1)–T(10)',
        stageTheme: 'meadow',
        musicStyle: 'cubes-classic',
        characters: seq(1, 10).map((k, i, a) => makeStepChar(k, i, a.length, 0.28)),
      },
      {
        id: 'steps:11-20',
        setId: 'steps',
        tier: 'core',
        title: 'Step Squad 11–20',
        subtitle: '66 → 210 · Rainy March',
        badge: 'T(11)–T(20)',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(11, 20).map((k, i, a) => makeStepChar(k, i, a.length, 0.56)),
      },
      {
        id: 'steps:1-20',
        setId: 'steps',
        tier: 'core',
        title: 'Full Steps 1–20',
        subtitle: '1 → 210 · All 20 Stairs',
        badge: 'T(1)–T(20)',
        stageTheme: 'meadow',
        musicStyle: 'cubes-classic',
        characters: seq(1, 20).map((k, i, a) => makeStepChar(k, i, a.length, 0.28)),
      },
      {
        id: 'steps:25-100',
        setId: 'steps',
        tier: 'big',
        title: 'Giant Stairs',
        subtitle: '325 → 5,050',
        badge: 'T(25)–T(100)',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: BIG_STEPS_1.map((k, i, a) => makeStepChar(k, i, a.length, 0.52)),
      },
      {
        id: 'steps:200-10000',
        setId: 'steps',
        tier: 'big',
        title: 'Mega Stairs',
        subtitle: '20,100 → 50,005,000',
        badge: 'T(200)–T(10K)',
        stageTheme: 'synthwave-rain',
        musicStyle: 'cubes-epic3',
        characters: BIG_STEPS_2.map((k, i, a) => makeStepChar(k, i, a.length, 0.6)),
      },
      {
        id: 'steps:tiny-tenths',
        setId: 'steps',
        tier: 'tiny',
        title: 'Tenths Stairs',
        subtitle: '1.0 → 0.1 · Below One',
        badge: '1.0→0.1',
        stageTheme: 'studio-squares',
        musicStyle: 'squares-funk',
        characters: [4, 3, 2, 1].map((k, i, a) => makeDecimalStepChar(k, 1, i, a.length)),
      },
    ],
  },
  {
    id: 'powers',
    title: 'Powers Band',
    subtitle: '2ⁿ, 3ⁿ, 5ⁿ, 10ⁿ · 0.0001 to 1T',
    badge: 'bⁿ',
    gradient: ['#EC4899', '#312E81'],
    stageTheme: 'synthwave-rain',
    musicStyle: 'synthwave',
    customPrompt: 'Any power range (b^from – b^to)',
    customBounds: { min: 0, max: 30, unitLabel: 'exponent n', bases: [2, 3, 5, 10] },
    ranges: [
      {
        id: 'powers:2:0-10',
        setId: 'powers',
        tier: 'core',
        title: 'Powers of 2',
        subtitle: '1 → 1,024 · Synthwave Rain',
        badge: '2⁰–2¹⁰',
        stageTheme: 'synthwave-rain',
        musicStyle: 'synthwave',
        characters: seq(0, 10).map((e, i, a) => makePowerChar(2, e, i, a.length)),
      },
      {
        id: 'powers:2:10-20',
        setId: 'powers',
        tier: 'core',
        title: 'Mega Doublers',
        subtitle: '1,024 → 1,048,576',
        badge: '2¹⁰–2²⁰',
        stageTheme: 'synthwave-rain',
        musicStyle: 'cubes-epic3',
        characters: seq(10, 20).map((e, i, a) => makePowerChar(2, e, i, a.length)),
      },
      {
        id: 'powers:3:0-10',
        setId: 'powers',
        tier: 'core',
        title: 'Powers of 3',
        subtitle: '1 → 59,049 · Triplers',
        badge: '3⁰–3¹⁰',
        stageTheme: 'meadow',
        musicStyle: 'cubes-classic',
        characters: seq(0, 10).map((e, i, a) => makePowerChar(3, e, i, a.length)),
      },
      {
        id: 'powers:5:0-8',
        setId: 'powers',
        tier: 'core',
        title: 'Powers of 5',
        subtitle: '1 → 390,625 · High-Five Band',
        badge: '5⁰–5⁸',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(0, 8).map((e, i, a) => makePowerChar(5, e, i, a.length)),
      },
      {
        id: 'powers:10:0-9',
        setId: 'powers',
        tier: 'big',
        title: 'Powers of 10 (to 1B)',
        subtitle: '1 → 1,000,000,000',
        badge: '10⁰–10⁹',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: seq(0, 9).map((e, i, a) => makePowerChar(10, e, i, a.length)),
      },
      {
        id: 'powers:10:0-12',
        setId: 'powers',
        tier: 'big',
        title: 'Powers of 10 (to 1T)',
        subtitle: '1 → 1,000,000,000,000',
        badge: '10⁰–10¹²',
        stageTheme: 'synthwave-rain',
        musicStyle: 'cubes-epic3',
        characters: seq(0, 12).map((e, i, a) => makePowerChar(10, e, i, a.length)),
      },
      {
        id: 'powers:2:10-30',
        setId: 'powers',
        tier: 'big',
        title: 'Billion Doublers',
        subtitle: '1,024 → 1,073,741,824',
        badge: '2¹⁰–2³⁰',
        stageTheme: 'storm-night',
        musicStyle: 'synthwave',
        characters: [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30].map((e, i, a) => makePowerChar(2, e, i, a.length)),
      },
      {
        id: 'powers:tiny-halves',
        setId: 'powers',
        tier: 'tiny',
        title: 'Halving Decimals',
        subtitle: '1 → 0.0039 · 2⁰ to 2⁻⁸',
        badge: '2⁰→2⁻⁸',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(0, -8).map((e, i, a) => makePowerChar(2, e, i, a.length)),
      },
      {
        id: 'powers:tiny-tenths',
        setId: 'powers',
        tier: 'tiny',
        title: 'Decimal Tenths',
        subtitle: '1 → 0.0001 · 10⁰ to 10⁻⁴',
        badge: '10⁰→10⁻⁴',
        stageTheme: 'studio-squares',
        musicStyle: 'squares-funk',
        characters: seq(0, -4).map((e, i, a) => makePowerChar(10, e, i, a.length)),
      },
    ],
  },
  {
    id: 'factors',
    title: 'Super Factors',
    subtitle: 'Highly Composite · 12 to 10,000',
    badge: '×÷',
    gradient: ['#10B981', '#0F766E'],
    stageTheme: 'meadow',
    musicStyle: 'squares-funk',
    customPrompt: 'Any factor range (4–10,000)',
    customBounds: { min: 4, max: 10000, unitLabel: 'number n' },
    ranges: [
      {
        id: 'factors:small',
        setId: 'factors',
        tier: 'core',
        title: 'Super Rectangles',
        subtitle: '12 → 100 · Factor Heroes',
        badge: '12–100',
        stageTheme: 'meadow',
        musicStyle: 'squares-funk',
        characters: SMALL_FACTORS.map((n, i, a) => makeFactorChar(n, i, a.length)),
      },
      {
        id: 'factors:med',
        setId: 'factors',
        tier: 'core',
        title: 'Hundreds Factors',
        subtitle: '120 → 400 · Packed Divisors',
        badge: '120–400',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-classic',
        characters: MED_FACTORS.map((n, i, a) => makeFactorChar(n, i, a.length)),
      },
      {
        id: 'factors:big',
        setId: 'factors',
        tier: 'big',
        title: 'Mega Composites',
        subtitle: '500 → 10,000 (incl. 2,520 & 5,040)',
        badge: '500–10K',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: BIG_FACTORS.map((n, i, a) => makeFactorChar(n, i, a.length)),
      },
    ],
  },
  {
    id: 'rects',
    title: 'Golden Rectangles',
    subtitle: 'Fibonacci & Giant Ratios',
    badge: 'a×b',
    gradient: ['#EAB308', '#EA580C'],
    stageTheme: 'studio-squares',
    musicStyle: 'squares-funk',
    customPrompt: 'Any rectangle range (side 2–10,000)',
    customBounds: { min: 2, max: 10000, unitLabel: 'short side n' },
    ranges: [
      {
        id: 'rects:small',
        setId: 'rects',
        tier: 'core',
        title: 'Small Rectangles',
        subtitle: '2×3 → 13×21 · Classic Shapes',
        badge: '6–273',
        stageTheme: 'studio-squares',
        musicStyle: 'squares-funk',
        characters: SMALL_RECTS.map(([r, c], i, a) => makeRectChar(r, c, i, a.length)),
      },
      {
        id: 'rects:med',
        setId: 'rects',
        tier: 'core',
        title: 'Medium Rectangles',
        subtitle: '12×20 → 34×55',
        badge: '240–1,870',
        stageTheme: 'meadow',
        musicStyle: 'cubes-classic',
        characters: MED_RECTS.map(([r, c], i, a) => makeRectChar(r, c, i, a.length)),
      },
      {
        id: 'rects:fib',
        setId: 'rects',
        tier: 'big',
        title: 'Fibonacci Ladder',
        subtitle: '2×3 → 2,584×4,181 (10.8M)',
        badge: 'φ Spiral',
        stageTheme: 'synthwave-rain',
        musicStyle: 'synthwave',
        characters: FIB_RECTS.map(([r, c], i, a) => makeRectChar(r, c, i, a.length)),
      },
      {
        id: 'rects:big',
        setId: 'rects',
        tier: 'big',
        title: 'Giant Rectangles',
        subtitle: '55×89 → 6,000×10,000 (60M)',
        badge: '4.9K–60M',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: BIG_RECTS.map(([r, c], i, a) => makeRectChar(r, c, i, a.length)),
      },
    ],
  },
  {
    id: 'factorials',
    title: 'Days of Rain !',
    subtitle: 'Factorials 0! to 12! (479M)',
    badge: 'n!',
    gradient: ['#475569', '#0F172A'],
    stageTheme: 'storm-night',
    musicStyle: 'cubes-epic3',
    customPrompt: 'Any factorial range (0!–12!)',
    customBounds: { min: 0, max: 12, unitLabel: 'n (for n!)' },
    ranges: [
      {
        id: 'fact:0-6',
        setId: 'factorials',
        tier: 'core',
        title: 'Factorials 0!–6!',
        subtitle: '1 → 720 · Rainy Start',
        badge: '0!–6!',
        stageTheme: 'teal-rain',
        musicStyle: 'cubes-rain2',
        characters: seq(0, 6).map((n, i, a) => makeFactorialChar(n, i, a.length)),
      },
      {
        id: 'fact:0-10',
        setId: 'factorials',
        tier: 'core',
        title: 'Factorials 0!–10!',
        subtitle: '1 → 3,628,800 · Storm Surge',
        badge: '0!–10!',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: seq(0, 10).map((n, i, a) => makeFactorialChar(n, i, a.length)),
      },
      {
        id: 'fact:7-12',
        setId: 'factorials',
        tier: 'big',
        title: 'Mega Factorials',
        subtitle: '5,040 → 479,001,600',
        badge: '7!–12!',
        stageTheme: 'storm-night',
        musicStyle: 'cubes-epic3',
        characters: seq(7, 12).map((n, i, a) => makeFactorialChar(n, i, a.length)),
      },
    ],
  },
]

export const RAIN_SET_BY_ID: Record<RainSetId, RainSet> = Object.fromEntries(
  RAIN_SETS.map((s) => [s.id, s]),
) as Record<RainSetId, RainSet>

/** Sample up to `maxLen` evenly spaced integer points from `lo..hi` inclusive. */
function sampleSpan(lo: number, hi: number, maxLen = 20): number[] {
  const a = Math.min(lo, hi)
  const b = Math.max(lo, hi)
  const count = b - a + 1
  if (count <= maxLen) return seq(a, b)
  const out: number[] = []
  for (let i = 0; i < maxLen; i++) {
    const v = Math.round(a + (i / (maxLen - 1)) * (b - a))
    if (out[out.length - 1] !== v) out.push(v)
  }
  return out
}

/** Build a playable RainRange from the Custom Range keypad for any Set. */
export function buildCustomRange(
  setId: RainSetId,
  rawFrom: number,
  rawTo: number,
  base = 2,
): RainRange | null {
  const set = RAIN_SET_BY_ID[setId]
  if (!set) return null
  const { min, max } = set.customBounds
  const clamp = (x: number) => Math.max(min, Math.min(max, Math.round(x)))
  const lo = clamp(Math.min(rawFrom, rawTo))
  const hi = clamp(Math.max(rawFrom, rawTo))
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null

  const nums = setId === 'cubes' ? seq(lo, hi) : sampleSpan(lo, hi, 20)
  let characters: RainCharacter[] = []
  let badge = `${fmtVal(lo)}–${fmtVal(hi)}`

  if (setId === 'cubes') {
    characters = nums.map((s, i, a) => makeCubeChar(s, i, a.length))
    badge = `${fmtVal(lo)}³–${fmtVal(hi)}³`
  } else if (setId === 'squares') {
    characters = nums.map((s, i, a) => makeSquareChar(s, i, a.length))
    badge = `${fmtVal(lo)}²–${fmtVal(hi)}²`
  } else if (setId === 'steps') {
    characters = nums.map((k, i, a) => makeStepChar(k, i, a.length))
    badge = `T(${fmtVal(lo)})–T(${fmtVal(hi)})`
  } else if (setId === 'powers') {
    const safeBase = [2, 3, 5, 10].includes(base) ? base : 2
    const maxExp = safeBase === 2 ? 30 : safeBase === 3 ? 19 : safeBase === 5 ? 13 : 12
    const pLo = Math.min(lo, maxExp)
    const pHi = Math.min(hi, maxExp)
    characters = sampleSpan(pLo, pHi, 20).map((e, i, a) => makePowerChar(safeBase, e, i, a.length))
    badge = `${safeBase}${toSup(pLo)}–${safeBase}${toSup(pHi)}`
  } else if (setId === 'factors') {
    // Pick composite numbers in lo..hi
    const comps = nums.filter((n) => {
      for (let d = 2; d * d <= n; d++) if (n % d === 0) return true
      return false
    })
    const finalNums = comps.length > 0 ? comps : nums
    characters = finalNums.map((n, i, a) => makeFactorChar(n, i, a.length))
  } else if (setId === 'rects') {
    characters = nums.map((r, i, a) => makeRectChar(r, Math.round(r * 1.618) + (r === Math.round(r * 1.618) ? 1 : 0), i, a.length))
    badge = `${fmtVal(lo)}×… – ${fmtVal(hi)}×…`
  } else if (setId === 'factorials') {
    characters = nums.map((n, i, a) => makeFactorialChar(n, i, a.length))
    badge = `${lo}!–${hi}!`
  }

  if (characters.length === 0) return null
  return {
    id: `custom:${setId}:${lo}-${hi}:${base}`,
    setId,
    tier: 'core',
    title: `${set.title} (${badge})`,
    subtitle: `${characters[0].label} → ${characters[characters.length - 1].label}`,
    badge,
    stageTheme: set.stageTheme,
    musicStyle: set.musicStyle,
    characters,
  }
}

/** Flat curated 6-series list (kept for QT reward playlists & tests). */
export const RAIN_SERIES: RainSeries[] = [
  {
    id: 'cubes1',
    title: 'Cubes Band 1',
    subtitle: '1³ to 10³ · Sunny to Storm',
    badge: '1³–10³',
    gradient: ['#38BDF8', '#1E3A8A'],
    stageTheme: 'meadow',
    musicStyle: 'cubes-classic',
    characters: RAIN_SET_BY_ID.cubes.ranges[0].characters,
  },
  {
    id: 'cubes2',
    title: 'Cubes Band 2',
    subtitle: '11³ to 20³ · Deep Rain',
    badge: '11³–20³',
    gradient: ['#0F766E', '#1E293B'],
    stageTheme: 'teal-rain',
    musicStyle: 'cubes-rain2',
    characters: RAIN_SET_BY_ID.cubes.ranges[1].characters,
  },
  {
    id: 'squares',
    title: 'Squares Band',
    subtitle: '1² to 10² · Studio Groove',
    badge: '1²–10²',
    gradient: ['#A855F7', '#EC4899'],
    stageTheme: 'studio-squares',
    musicStyle: 'squares-funk',
    characters: RAIN_SET_BY_ID.squares.ranges[0].characters,
  },
  {
    id: 'factorials',
    title: 'Days of Rain !',
    subtitle: 'Factorials 0! to 10!',
    badge: '0!–10!',
    gradient: ['#475569', '#0F172A'],
    stageTheme: 'storm-night',
    musicStyle: 'cubes-epic3',
    characters: RAIN_SET_BY_ID.factorials.ranges[1].characters,
  },
  {
    id: 'powers',
    title: 'Neon Powers',
    subtitle: '2⁰ to 2¹⁰ · Synthwave Rain',
    badge: '2ⁿ',
    gradient: ['#EC4899', '#312E81'],
    stageTheme: 'synthwave-rain',
    musicStyle: 'synthwave',
    characters: RAIN_SET_BY_ID.powers.ranges[0].characters,
  },
  {
    id: 'mix',
    title: 'Step Triangles',
    subtitle: 'T(1) to T(10) · Step Squad',
    badge: 'T(n)',
    gradient: ['#F97316', '#E11D48'],
    stageTheme: 'meadow',
    musicStyle: 'cubes-classic',
    characters: RAIN_SET_BY_ID.steps.ranges[0].characters,
  },
]

export const RAIN_SERIES_BY_ID: Record<RainSeriesId, RainSeries> = Object.fromEntries(
  RAIN_SERIES.map((s) => [s.id, s]),
) as Record<RainSeriesId, RainSeries>

/** Build a RainCharacter on the fly for any positive number (e.g. from a passed QT answer). */
export function characterForNumber(rawValue: number): RainCharacter {
  const n = Math.max(1, Math.round(rawValue))
  for (const s of RAIN_SERIES) {
    const hit = s.characters.find((c) => c.value === n)
    if (hit) return hit
  }
  const color = colorForNumber(n)
  if (n <= 5) {
    return {
      value: n,
      label: fmtVal(n),
      notation: fmtVal(n),
      sublabel: 'Numberblock!',
      cols: n === 4 ? 2 : 1,
      rows: n === 4 ? 2 : n,
      depth: 1,
      scale: 0.42 + n * 0.04,
      naturalChaos: 0.18,
      color,
      faceStyle: canonicalFaceStyle(n),
      danceStyle: 'hop',
    }
  }
  if (n <= 10) {
    return {
      value: n,
      label: fmtVal(n),
      notation: fmtVal(n),
      sublabel: n === 7 ? 'Lucky Rainbow!' : 'Numberblock!',
      cols: n === 7 ? 1 : n === 9 ? 3 : 2,
      rows: n === 7 ? 7 : n === 9 ? 3 : Math.ceil(n / 2),
      depth: 1,
      scale: 0.62,
      naturalChaos: 0.32,
      color,
      faceStyle: canonicalFaceStyle(n),
      danceStyle: n === 8 ? 'spin' : 'wobble',
    }
  }
  const cbrt = Math.round(Math.cbrt(n))
  if (cbrt > 1 && cbrt ** 3 === n) {
    return {
      value: n,
      label: fmtVal(n),
      notation: `${fmtVal(cbrt)}³`,
      sublabel: `${fmtVal(cbrt)} × ${fmtVal(cbrt)} × ${fmtVal(cbrt)}`,
      cols: cbrt,
      rows: cbrt,
      depth: cbrt,
      scale: Math.min(0.92, 0.54 + Math.log10(n) * 0.12),
      naturalChaos: Math.min(0.95, 0.35 + Math.log10(n) * 0.2),
      color,
      faceStyle: canonicalFaceStyle(n),
      danceStyle: 'stomp',
    }
  }
  const [c, r] = bestRectDims(n)
  // For primes > 10 (where c === 1), use Designer's near-square width so it's not a 1×17 hairline
  const cols = c === 1 ? Math.max(2, Math.floor(Math.sqrt(n))) : c
  const rows = c === 1 ? Math.ceil(n / cols) : r
  return {
    value: n,
    label: fmtVal(n),
    notation: fmtVal(n),
    sublabel: 'Super Number!',
    cols,
    rows,
    depth: 1,
    scale: Math.min(0.92, 0.58 + Math.log10(n) * 0.12),
    naturalChaos: Math.min(0.95, 0.35 + Math.log10(n) * 0.2),
    color,
    faceStyle: canonicalFaceStyle(n),
    danceStyle: 'spin',
  }
}

/** Pick an exciting ~30-second QT reward playlist starring `highlightNumber` first. */
export function buildRewardPlaylist(highlightNumber?: number, seed = Date.now()): {
  characters: RainCharacter[]
  stageTheme: StageThemeId
  musicStyle: MusicStyleId
} {
  const pick = RAIN_SERIES[Math.abs(Math.floor(seed)) % RAIN_SERIES.length]
  const base = pick.characters
  const stride = Math.max(1, Math.floor(base.length / 5))
  const sampled: RainCharacter[] = []
  for (let i = 0; i < base.length && sampled.length < 5; i += stride) {
    sampled.push(base[i])
  }
  const last = base[base.length - 1]
  if (sampled[sampled.length - 1]?.value !== last.value) {
    sampled[sampled.length - 1] = last
  }

  if (highlightNumber && Number.isFinite(highlightNumber) && highlightNumber >= 1) {
    const hero = {
      ...characterForNumber(highlightNumber),
      scale: Math.max(0.56, characterForNumber(highlightNumber).scale),
      naturalChaos: 0.28,
    }
    return {
      characters: [hero, ...sampled.filter((c) => c.value !== hero.value).slice(0, 5)],
      stageTheme: pick.stageTheme,
      musicStyle: pick.musicStyle,
    }
  }

  return {
    characters: sampled,
    stageTheme: pick.stageTheme,
    musicStyle: pick.musicStyle,
  }
}
