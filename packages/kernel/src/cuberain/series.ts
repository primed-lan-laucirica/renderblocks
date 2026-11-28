/**
 * Cube Raining — Two-Stage Set & Range Catalog (matched to Sneeze²'s breadth)
 *
 * 7 band families (Cubes, Squares, Step Triangles, Powers, Factors, Rectangles, Factorials)
 * with Core, Bigger (up to billions/trillions), Tiny/Decimal (down to 0.0001), and
 * custom keypad-built ranges.
 */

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

export const NB_COLORS: Record<number, string> = {
  1: '#E52521',
  2: '#FF8C00',
  3: '#FFD700',
  4: '#22C55E',
  5: '#38BDF8',
  6: '#6366F1',
  7: '#A855F7',
  8: '#EC4899',
  9: '#94A3B8',
  10: '#FFFFFF',
}

export function colorForNumber(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '#CBD5E1'
  if (n < 1) {
    const scaled = Math.round(n * 10000)
    const digit = Number(String(scaled).replace(/0+$/, '').slice(-1) || '1')
    return NB_COLORS[digit] ?? '#38BDF8'
  }
  const rounded = Math.round(n)
  if (rounded <= 10) return NB_COLORS[rounded]
  if (rounded === 100) return '#EF4444'
  if (rounded === 1000) return '#991B1B'
  const mod = rounded % 10
  return mod === 0 ? '#FFFFFF' : NB_COLORS[mod]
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

// ---------------------------------------------------------------------------
// Curated iconic characters (matching YouTube Cubes Band & Squares Band art)
// ---------------------------------------------------------------------------

const ICONIC_CUBES: Record<number, Partial<RainCharacter>> = {
  1: { color: '#E52521', faceStyle: 'one', danceStyle: 'hop' },
  2: { color: '#EC4899', faceStyle: 'octo', danceStyle: 'spin' },
  3: { color: '#FDBA74', accent: '#6366F1', faceStyle: 'cube27', danceStyle: 'wobble' },
  4: { color: '#A855F7', accent: '#22C55E', faceStyle: 'window64', danceStyle: 'spin' },
  5: { color: '#F87171', accent: '#38BDF8', faceStyle: 'cube125', danceStyle: 'hop' },
  6: { color: '#F5D0A9', accent: '#6D28D9', faceStyle: 'cube216', danceStyle: 'wobble' },
  7: { color: '#86EFAC', accent: '#FACC15', faceStyle: 'rainbow343', danceStyle: 'fly' },
  8: { color: '#22D3EE', accent: '#EC4899', faceStyle: 'octo512', danceStyle: 'stomp' },
  9: { color: '#FACC15', accent: '#DC2626', faceStyle: 'mosaic729', danceStyle: 'stomp' },
  10: { color: '#991B1B', accent: '#450A0A', faceStyle: 'crimson1000', danceStyle: 'stomp' },
  11: { color: '#EF4444', accent: '#FFFFFF', faceStyle: 'white10', danceStyle: 'march' },
  12: { color: '#DC2626', accent: '#FACC15', faceStyle: 'rainbow12c', danceStyle: 'wobble' },
  13: { color: '#C2410C', accent: '#FACC15', faceStyle: 'orange13c', danceStyle: 'hop' },
  16: { color: '#16A34A', accent: '#EC4899', faceStyle: 'green16c', danceStyle: 'spin' },
  17: { color: '#15803D', accent: '#94A3B8', faceStyle: 'silver17c', danceStyle: 'wobble' },
  19: { color: '#3730A3', accent: '#EC4899', faceStyle: 'heart19c', danceStyle: 'fly' },
  20: { color: '#C026D3', accent: '#F0ABFC', faceStyle: 'magenta20c', danceStyle: 'stomp' },
}

const CUBE_STYLES: BlockFaceStyle[] = [
  'window64',
  'cube125',
  'cube216',
  'rainbow343',
  'octo512',
  'mosaic729',
  'crimson1000',
  'rainbow12c',
  'orange13c',
  'green16c',
  'heart19c',
  'magenta20c',
]

function makeCubeChar(side: number, idx: number, total: number, minScale = 0.26, minChaos = 0.05): RainCharacter {
  const val = side ** 3
  const iconic = ICONIC_CUBES[side]
  const grid = Math.max(1, Math.min(10, Math.round(side)))
  const style: BlockFaceStyle =
    iconic?.faceStyle ?? (side % 10 === 0 ? 'crimson1000' : CUBE_STYLES[side % CUBE_STYLES.length])
  return {
    value: val,
    label: fmtVal(val),
    notation: `${fmtVal(side)}³`,
    sublabel: `${fmtVal(side)} × ${fmtVal(side)} × ${fmtVal(side)}`,
    cols: grid,
    rows: grid,
    depth: side === 1 ? 1 : Math.min(5, Math.max(2, Math.ceil(grid / 2))),
    scale: rampScale(idx, total, minScale, 0.96),
    naturalChaos: rampChaos(idx, total, minChaos, 0.98),
    color: iconic?.color ?? colorForNumber(side),
    accent: iconic?.accent,
    faceStyle: style,
    danceStyle: iconic?.danceStyle ?? danceFor(idx),
  }
}

function makeDecimalCubeChar(tenths: number, idx: number, total: number): RainCharacter {
  const side = tenths / 10
  const val = Number((side ** 3).toFixed(3))
  const grid = Math.max(1, Math.min(10, tenths))
  return {
    value: val,
    label: fmtVal(val, 3),
    notation: `${fmtVal(side, 1)}³`,
    sublabel: `${fmtVal(side, 1)} × ${fmtVal(side, 1)} × ${fmtVal(side, 1)}`,
    cols: grid,
    rows: grid,
    depth: Math.min(4, Math.max(1, Math.ceil(grid / 3))),
    scale: rampScale(total - 1 - idx, total, 0.28, 0.88),
    naturalChaos: rampChaos(idx, total, 0.14, 0.86),
    decimalPlaces: 3,
    color: colorForNumber(tenths),
    faceStyle: tenths === 10 ? 'crimson1000' : tenths === 7 ? 'rainbow343' : tenths === 1 ? 'one' : 'standard',
    danceStyle: danceFor(idx),
  }
}

function makeSquareChar(side: number, idx: number, total: number, minScale = 0.28): RainCharacter {
  const val = side * side
  const grid = Math.max(1, Math.min(10, Math.round(side)))
  const faceStyle: BlockFaceStyle =
    side === 1 || side === 10 || side === 100 || side === 1000
      ? 'one'
      : side === 3
        ? 'gray9'
        : side === 7
          ? 'rainbow343'
          : side === 8
            ? 'window64'
            : 'standard'
  const colorMap: Record<number, string> = {
    1: '#E52521',
    2: '#22C55E',
    3: '#94A3B8',
    4: '#4ADE80',
    5: '#38BDF8',
    6: '#FDE047',
    7: '#86EFAC',
    8: '#A855F7',
    9: '#F472B6',
    10: '#F87171',
  }
  return {
    value: val,
    label: fmtVal(val),
    notation: `${fmtVal(side)}²`,
    sublabel: `${fmtVal(side)} × ${fmtVal(side)}`,
    cols: grid,
    rows: grid,
    depth: 1,
    scale: rampScale(idx, total, minScale, 0.95),
    naturalChaos: rampChaos(idx, total, 0.06, 0.94),
    color: colorMap[side] ?? colorForNumber(side),
    accent: side === 6 ? '#7C3AED' : side === 10 ? '#DC2626' : undefined,
    faceStyle,
    danceStyle: danceFor(idx),
  }
}

function makeDecimalSquareChar(side: number, places: number, idx: number, total: number): RainCharacter {
  const val = Number((side * side).toFixed(places * 2))
  const grid = Math.max(1, Math.min(10, Math.round(side * 10 ** places)))
  return {
    value: val,
    label: fmtVal(val, places * 2),
    notation: `${fmtVal(side, places)}²`,
    sublabel: `${fmtVal(side, places)} × ${fmtVal(side, places)}`,
    cols: grid,
    rows: grid,
    depth: 1,
    scale: rampScale(total - 1 - idx, total, 0.26, 0.88),
    naturalChaos: rampChaos(idx, total, 0.12, 0.84),
    decimalPlaces: places * 2,
    color: colorForNumber(grid),
    faceStyle: grid === 1 ? 'one' : grid === 7 ? 'rainbow343' : 'standard',
    danceStyle: danceFor(idx),
  }
}

function triangleNum(k: number): number {
  return (k * (k + 1)) / 2
}

function makeStepChar(k: number, idx: number, total: number, minScale = 0.28): RainCharacter {
  const val = triangleNum(k)
  const steps = Math.max(1, Math.min(10, k))
  return {
    value: val,
    label: fmtVal(val),
    notation: `T(${fmtVal(k)})`,
    sublabel: k <= 4 ? Array.from({ length: k }, (_, i) => i + 1).join('+') : `1+2+…+${fmtVal(k)}`,
    shapeKind: 'stairs',
    cols: steps,
    rows: steps,
    depth: 1,
    scale: rampScale(idx, total, minScale, 0.95),
    naturalChaos: rampChaos(idx, total, 0.08, 0.95),
    color: colorForNumber(val),
    faceStyle: k === 1 ? 'one' : k === 7 ? 'rainbow7' : 'standard',
    danceStyle: idx % 2 === 0 ? 'march' : 'hop',
  }
}

function makeDecimalStepChar(k: number, scalePow: number, idx: number, total: number): RainCharacter {
  const val = Number((triangleNum(k) / 10 ** scalePow).toFixed(scalePow))
  return {
    value: val,
    label: fmtVal(val, scalePow),
    notation: `T(${k}) ÷ ${fmtVal(10 ** scalePow)}`,
    sublabel: `${k} tiny steps`,
    shapeKind: 'stairs',
    cols: k,
    rows: k,
    depth: 1,
    scale: rampScale(total - 1 - idx, total, 0.3, 0.86),
    naturalChaos: rampChaos(idx, total, 0.12, 0.8),
    decimalPlaces: scalePow,
    color: colorForNumber(k),
    faceStyle: k === 1 ? 'one' : 'standard',
    danceStyle: 'march',
  }
}

function makePowerChar(base: number, exp: number, idx: number, total: number): RainCharacter {
  const raw = base ** exp
  const isFrac = exp < 0
  const places = isFrac ? Math.min(4, Math.max(1, Math.ceil(-exp * Math.log10(base)) + 1)) : 0
  const val = isFrac ? Number(raw.toFixed(places)) : raw
  const grid =
    val === 1
      ? 1
      : isFrac
        ? Math.max(2, Math.min(8, 8 + exp))
        : Math.max(2, Math.min(10, Math.round(Math.log2(Math.max(2, val)))))
  return {
    value: val,
    label: fmtVal(val, places),
    notation: `${base}${toSup(exp)}`,
    sublabel: exp === 0 ? 'Power of zero' : `${base} to the ${exp}`,
    cols: grid,
    rows: grid,
    depth: exp >= 3 ? Math.min(5, Math.max(2, Math.floor(exp / 2))) : 1,
    scale: isFrac ? rampScale(total - 1 - idx, total, 0.28, 0.88) : rampScale(idx, total, 0.28, 0.96),
    naturalChaos: rampChaos(idx, total, 0.1, 0.98),
    decimalPlaces: places || undefined,
    color: colorForNumber(val >= 1 ? val : Math.abs(exp)),
    accent: base === 10 ? '#E52521' : undefined,
    faceStyle:
      val === 1
        ? 'one'
        : val === 8
          ? 'octo'
          : val === 64
            ? 'window64'
            : val === 512
              ? 'octo512'
              : val >= 1000 && base === 10
                ? 'crimson1000'
                : val === 10
                  ? 'white10'
                  : 'standard',
    danceStyle: danceFor(idx),
  }
}

function bestRectDims(n: number): [number, number] {
  let bestR = 1
  let bestC = n
  for (let d = Math.floor(Math.sqrt(n)); d >= 1; d--) {
    if (n % d === 0) {
      bestR = d
      bestC = n / d
      break
    }
  }
  return [bestR, bestC]
}

function makeFactorChar(n: number, idx: number, total: number): RainCharacter {
  const [r, c] = bestRectDims(n)
  const scaleVis = Math.max(r, c) > 10 ? 10 / Math.max(r, c) : 1
  const cols = Math.max(2, Math.min(10, Math.round(c * scaleVis)))
  const rows = Math.max(2, Math.min(10, Math.round(r * scaleVis)))
  return {
    value: n,
    label: fmtVal(n),
    notation: `${fmtVal(r)} × ${fmtVal(c)}`,
    sublabel: 'Super Rectangle',
    cols,
    rows,
    depth: n >= 100 ? 3 : 2,
    scale: rampScale(idx, total, 0.36, 0.95),
    naturalChaos: rampChaos(idx, total, 0.1, 0.96),
    color: colorForNumber(n),
    accent: n % 10 === 0 ? '#E52521' : '#0F172A',
    faceStyle: n % 100 === 0 ? 'white10' : n === 64 ? 'window64' : 'standard',
    danceStyle: danceFor(idx),
  }
}

function makeRectChar(r: number, c: number, idx: number, total: number): RainCharacter {
  const val = r * c
  const ratio = c / Math.max(1, r)
  const cols = Math.max(2, Math.min(10, Math.round(Math.min(10, Math.max(3, Math.sqrt(Math.min(val, 100)) * Math.sqrt(ratio))))))
  const rows = Math.max(2, Math.min(10, Math.round(cols / Math.max(0.5, ratio))))
  return {
    value: val,
    label: fmtVal(val),
    notation: `${fmtVal(r)} × ${fmtVal(c)}`,
    sublabel: `Area ${fmtVal(val)}`,
    cols,
    rows,
    depth: val >= 500 ? 3 : 1,
    scale: rampScale(idx, total, 0.34, 0.95),
    naturalChaos: rampChaos(idx, total, 0.1, 0.94),
    color: colorForNumber(val),
    accent: '#FACC15',
    faceStyle: val === 100 ? 'one' : 'standard',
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
  const grid = n <= 1 ? 1 : n === 2 ? 2 : Math.min(10, n + 1)
  const faceStyle: BlockFaceStyle =
    n <= 1
      ? 'one'
      : n === 5
        ? 'cube125'
        : n === 6
          ? 'mosaic729'
          : n === 7
            ? 'rainbow343'
            : n >= 8
              ? 'crimson1000'
              : 'standard'
  return {
    value: val,
    label: fmtVal(val),
    notation: `${n}!`,
    sublabel: n <= 1 ? `${n} factorial` : `1 × 2 × … × ${n}`,
    cols: n === 2 ? 1 : grid,
    rows: n === 2 ? 2 : grid,
    depth: n >= 4 ? Math.min(5, n - 2) : 1,
    scale: rampScale(idx, total, 0.26, 0.96),
    naturalChaos: rampChaos(idx, total, 0.12, 1.0),
    color: colorForNumber(val),
    faceStyle,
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

  const nums = sampleSpan(lo, hi, 20)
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
      faceStyle: n === 1 ? 'one' : 'standard',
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
      accent: n === 10 ? '#E52521' : undefined,
      faceStyle: n === 7 ? 'rainbow7' : n === 9 ? 'gray9' : n === 8 ? 'octo' : n === 10 ? 'white10' : 'standard',
      danceStyle: n === 8 ? 'spin' : 'wobble',
    }
  }
  const side = Math.min(10, Math.max(3, Math.ceil(Math.sqrt(Math.min(n, 100)))))
  const cols = n <= 20 ? 2 : Math.min(10, side)
  const rows = n <= 20 ? Math.ceil(n / 2) : Math.min(10, Math.ceil(Math.min(n, 100) / cols))
  return {
    value: n,
    label: fmtVal(n),
    notation: fmtVal(n),
    sublabel: 'Super Number!',
    cols,
    rows,
    depth: n >= 27 ? 3 : 2,
    scale: Math.min(0.92, 0.58 + Math.log10(n) * 0.12),
    naturalChaos: Math.min(0.95, 0.35 + Math.log10(n) * 0.2),
    color,
    accent: '#E52521',
    faceStyle: n % 10 === 0 ? 'white10' : 'standard',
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
