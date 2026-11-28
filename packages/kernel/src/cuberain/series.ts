/**
 * Cube Raining — Numberblock Band Series Catalog
 *
 * Grounded in multi-video visual & audio research across "Cubes band numberblocks"
 * (Cubes Band 1 1³–10³, Cubes Band 2 11³–20³, Squares Band 1²–10², Days of Rain
 * Factorials 0!–8!, Synthwave Rain Powers of 2, and Super Mix).
 */

export type RainSeriesId = 'cubes1' | 'cubes2' | 'squares' | 'factorials' | 'powers' | 'mix'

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
  /** Short title shown in HUD pill, e.g. "1,000" or "64". */
  label: string
  /** Math expression / exponent shown above the character's head, e.g. "10³", "4² = 16", "5!". */
  notation: string
  /** Secondary tag, e.g. "Ten Cubed" or "Four Squared". */
  sublabel: string
  /** Front-face grid width & height (number of visible cubes across & up). */
  cols: number
  rows: number
  /** Visual depth layers for 2.5D cube extrusion (1 = flat, 2–5 = chunky 3D cube). */
  depth: number
  /** Relative display scale (0.24 = tiny One, 0.94 = towering 1000). */
  scale: number
  /** Base intensity (0 = sunny/happy, 1 = full storm/dramatic) in Auto Curve mode. */
  naturalChaos: number
  /** Primary color (used as fallback & card glow). */
  color: string
  /** Optional accent / border color. */
  accent?: string
  /** Signature community-inspired visual face/grid style. */
  faceStyle?: BlockFaceStyle
  /** Dance choreography flavor. */
  danceStyle: 'hop' | 'spin' | 'wobble' | 'stomp' | 'fly' | 'march'
}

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

/** Official Numberblocks 1–10 base colors (matches RB shared palette). */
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
  if (n <= 0) return '#CBD5E1'
  if (n <= 10) return NB_COLORS[n]
  if (n === 100) return '#EF4444'
  if (n === 1000) return '#991B1B'
  const mod = n % 10
  return mod === 0 ? '#FFFFFF' : NB_COLORS[mod]
}

export const RAIN_SERIES: RainSeries[] = [
  {
    id: 'cubes1',
    title: 'Cubes Band 1',
    subtitle: '1³ to 10³ · Sunny to Storm',
    badge: '1³–10³',
    gradient: ['#38BDF8', '#1E3A8A'],
    stageTheme: 'meadow',
    musicStyle: 'cubes-classic',
    characters: [
      { value: 1, label: '1', notation: '1³', sublabel: '1 × 1 × 1', cols: 1, rows: 1, depth: 1, scale: 0.24, naturalChaos: 0.04, color: '#E52521', faceStyle: 'one', danceStyle: 'hop' },
      { value: 8, label: '8', notation: '2³', sublabel: '2 × 2 × 2', cols: 2, rows: 2, depth: 2, scale: 0.34, naturalChaos: 0.12, color: '#EC4899', faceStyle: 'octo', danceStyle: 'spin' },
      { value: 27, label: '27', notation: '3³', sublabel: '3 × 3 × 3', cols: 3, rows: 3, depth: 3, scale: 0.44, naturalChaos: 0.22, color: '#FDBA74', accent: '#6366F1', faceStyle: 'cube27', danceStyle: 'wobble' },
      { value: 64, label: '64', notation: '4³', sublabel: '4 × 4 × 4', cols: 4, rows: 4, depth: 3, scale: 0.54, naturalChaos: 0.34, color: '#A855F7', accent: '#22C55E', faceStyle: 'window64', danceStyle: 'spin' },
      { value: 125, label: '125', notation: '5³', sublabel: '5 × 5 × 5', cols: 5, rows: 5, depth: 3, scale: 0.63, naturalChaos: 0.45, color: '#F87171', accent: '#38BDF8', faceStyle: 'cube125', danceStyle: 'hop' },
      { value: 216, label: '216', notation: '6³', sublabel: '6 × 6 × 6', cols: 6, rows: 6, depth: 4, scale: 0.72, naturalChaos: 0.58, color: '#F5D0A9', accent: '#6D28D9', faceStyle: 'cube216', danceStyle: 'wobble' },
      { value: 343, label: '343', notation: '7³', sublabel: '7 × 7 × 7', cols: 7, rows: 7, depth: 4, scale: 0.80, naturalChaos: 0.70, color: '#86EFAC', accent: '#FACC15', faceStyle: 'rainbow343', danceStyle: 'fly' },
      { value: 512, label: '512', notation: '8³', sublabel: '8 × 8 × 8', cols: 8, rows: 8, depth: 4, scale: 0.86, naturalChaos: 0.82, color: '#22D3EE', accent: '#EC4899', faceStyle: 'octo512', danceStyle: 'stomp' },
      { value: 729, label: '729', notation: '9³', sublabel: '9 × 9 × 9', cols: 9, rows: 9, depth: 4, scale: 0.91, naturalChaos: 0.92, color: '#FACC15', accent: '#DC2626', faceStyle: 'mosaic729', danceStyle: 'stomp' },
      { value: 1000, label: '1,000', notation: '10³', sublabel: '10 × 10 × 10', cols: 10, rows: 10, depth: 5, scale: 0.96, naturalChaos: 1.0, color: '#991B1B', accent: '#450A0A', faceStyle: 'crimson1000', danceStyle: 'stomp' },
    ],
  },
  {
    id: 'cubes2',
    title: 'Cubes Band 2',
    subtitle: '10³ to 20³ · Deep Rain',
    badge: '11³–20³',
    gradient: ['#0F766E', '#1E293B'],
    stageTheme: 'teal-rain',
    musicStyle: 'cubes-rain2',
    characters: [
      { value: 1000, label: '1,000', notation: '10³', sublabel: 'Ten Cubed', cols: 10, rows: 10, depth: 4, scale: 0.68, naturalChaos: 0.50, color: '#991B1B', faceStyle: 'crimson1000', danceStyle: 'stomp' },
      { value: 1331, label: '1,331', notation: '11³', sublabel: 'Eleven Cubed', cols: 10, rows: 10, depth: 4, scale: 0.74, naturalChaos: 0.58, color: '#EF4444', accent: '#FFFFFF', faceStyle: 'white10', danceStyle: 'march' },
      { value: 1728, label: '1,728', notation: '12³', sublabel: 'Twelve Cubed', cols: 10, rows: 10, depth: 4, scale: 0.79, naturalChaos: 0.66, color: '#DC2626', accent: '#FACC15', faceStyle: 'rainbow12c', danceStyle: 'wobble' },
      { value: 2197, label: '2,197', notation: '13³', sublabel: 'Thirteen Cubed', cols: 10, rows: 10, depth: 4, scale: 0.83, naturalChaos: 0.72, color: '#C2410C', accent: '#FACC15', faceStyle: 'orange13c', danceStyle: 'hop' },
      { value: 4096, label: '4,096', notation: '16³', sublabel: 'Sixteen Cubed', cols: 10, rows: 10, depth: 4, scale: 0.87, naturalChaos: 0.80, color: '#16A34A', accent: '#EC4899', faceStyle: 'green16c', danceStyle: 'spin' },
      { value: 4913, label: '4,913', notation: '17³', sublabel: 'Seventeen Cubed', cols: 10, rows: 10, depth: 4, scale: 0.90, naturalChaos: 0.86, color: '#15803D', accent: '#94A3B8', faceStyle: 'silver17c', danceStyle: 'wobble' },
      { value: 6859, label: '6,859', notation: '19³', sublabel: 'Nineteen Cubed', cols: 10, rows: 10, depth: 4, scale: 0.93, naturalChaos: 0.92, color: '#3730A3', accent: '#EC4899', faceStyle: 'heart19c', danceStyle: 'fly' },
      { value: 8000, label: '8,000', notation: '20³', sublabel: 'Twenty Cubed', cols: 10, rows: 10, depth: 5, scale: 0.96, naturalChaos: 0.98, color: '#C026D3', accent: '#F0ABFC', faceStyle: 'magenta20c', danceStyle: 'stomp' },
    ],
  },
  {
    id: 'squares',
    title: 'Squares Band',
    subtitle: '1² to 10² · Spinning Studio',
    badge: '1²–10²',
    gradient: ['#A855F7', '#EC4899'],
    stageTheme: 'studio-squares',
    musicStyle: 'squares-funk',
    characters: [
      { value: 1, label: '1', notation: '1² = 1', sublabel: '1 × 1', cols: 1, rows: 1, depth: 1, scale: 0.28, naturalChaos: 0.05, color: '#E52521', faceStyle: 'one', danceStyle: 'hop' },
      { value: 4, label: '4', notation: '2² = 4', sublabel: '2 × 2', cols: 2, rows: 2, depth: 1, scale: 0.38, naturalChaos: 0.14, color: '#22C55E', danceStyle: 'spin' },
      { value: 9, label: '9', notation: '3² = 9', sublabel: '3 × 3', cols: 3, rows: 3, depth: 1, scale: 0.48, naturalChaos: 0.24, color: '#94A3B8', faceStyle: 'gray9', danceStyle: 'wobble' },
      { value: 16, label: '16', notation: '4² = 16', sublabel: '4 × 4', cols: 4, rows: 4, depth: 1, scale: 0.56, naturalChaos: 0.35, color: '#4ADE80', accent: '#F97316', danceStyle: 'spin' },
      { value: 25, label: '25', notation: '5² = 25', sublabel: '5 × 5', cols: 5, rows: 5, depth: 1, scale: 0.64, naturalChaos: 0.46, color: '#38BDF8', danceStyle: 'hop' },
      { value: 36, label: '36', notation: '6² = 36', sublabel: '6 × 6', cols: 6, rows: 6, depth: 1, scale: 0.72, naturalChaos: 0.56, color: '#FDE047', accent: '#7C3AED', danceStyle: 'march' },
      { value: 49, label: '49', notation: '7² = 49', sublabel: '7 × 7', cols: 7, rows: 7, depth: 1, scale: 0.79, naturalChaos: 0.66, color: '#86EFAC', accent: '#A855F7', faceStyle: 'rainbow343', danceStyle: 'fly' },
      { value: 64, label: '64', notation: '8² = 64', sublabel: '8 × 8', cols: 8, rows: 8, depth: 1, scale: 0.85, naturalChaos: 0.76, color: '#A855F7', accent: '#22C55E', faceStyle: 'window64', danceStyle: 'spin' },
      { value: 81, label: '81', notation: '9² = 81', sublabel: '9 × 9', cols: 9, rows: 9, depth: 1, scale: 0.90, naturalChaos: 0.86, color: '#F472B6', accent: '#94A3B8', danceStyle: 'wobble' },
      { value: 100, label: '100', notation: '10² = 100', sublabel: '10 × 10', cols: 10, rows: 10, depth: 1, scale: 0.95, naturalChaos: 0.94, color: '#F87171', accent: '#EF4444', faceStyle: 'one', danceStyle: 'stomp' },
    ],
  },
  {
    id: 'factorials',
    title: 'Days of Rain !',
    subtitle: 'Factorials 0! to 8!',
    badge: '0!–8!',
    gradient: ['#475569', '#0F172A'],
    stageTheme: 'storm-night',
    musicStyle: 'cubes-epic3',
    characters: [
      { value: 1, label: '1', notation: '0! = 1', sublabel: 'Zero Factorial', cols: 1, rows: 1, depth: 1, scale: 0.26, naturalChaos: 0.14, color: '#E52521', faceStyle: 'one', danceStyle: 'hop' },
      { value: 2, label: '2', notation: '2! = 2', sublabel: '1 × 2', cols: 1, rows: 2, depth: 1, scale: 0.36, naturalChaos: 0.24, color: '#FF8C00', danceStyle: 'wobble' },
      { value: 6, label: '6', notation: '3! = 6', sublabel: '1 × 2 × 3', cols: 2, rows: 3, depth: 1, scale: 0.48, naturalChaos: 0.38, color: '#6366F1', danceStyle: 'march' },
      { value: 24, label: '24', notation: '4! = 24', sublabel: 'Super Rectangle', cols: 4, rows: 6, depth: 2, scale: 0.62, naturalChaos: 0.54, color: '#F97316', accent: '#22C55E', danceStyle: 'spin' },
      { value: 120, label: '120', notation: '5! = 120', sublabel: '10 × 12 Tower', cols: 10, rows: 10, depth: 3, scale: 0.76, naturalChaos: 0.70, color: '#DC2626', accent: '#F59E0B', faceStyle: 'cube125', danceStyle: 'stomp' },
      { value: 720, label: '720', notation: '6! = 720', sublabel: 'Mega Mosaic', cols: 6, rows: 8, depth: 3, scale: 0.85, naturalChaos: 0.84, color: '#6D28D9', accent: '#22D3EE', faceStyle: 'mosaic729', danceStyle: 'stomp' },
      { value: 5040, label: '5,040', notation: '7! = 5,040', sublabel: 'Storm Giant', cols: 8, rows: 10, depth: 4, scale: 0.91, naturalChaos: 0.93, color: '#16A34A', accent: '#FACC15', faceStyle: 'rainbow343', danceStyle: 'fly' },
      { value: 40320, label: '40,320', notation: '8! = 40,320', sublabel: 'Thunder Colossus', cols: 10, rows: 10, depth: 5, scale: 0.96, naturalChaos: 1.0, color: '#991B1B', accent: '#1E293B', faceStyle: 'crimson1000', danceStyle: 'stomp' },
    ],
  },
  {
    id: 'powers',
    title: 'Neon Powers',
    subtitle: '2⁰ to 2¹⁰ · Synthwave Rain',
    badge: '2ⁿ',
    gradient: ['#EC4899', '#312E81'],
    stageTheme: 'synthwave-rain',
    musicStyle: 'synthwave',
    characters: [
      { value: 1, label: '1', notation: '2⁰ = 1', sublabel: 'One', cols: 1, rows: 1, depth: 1, scale: 0.28, naturalChaos: 0.10, color: '#E52521', faceStyle: 'one', danceStyle: 'hop' },
      { value: 2, label: '2', notation: '2¹ = 2', sublabel: 'Two', cols: 1, rows: 2, depth: 1, scale: 0.36, naturalChaos: 0.18, color: '#FF8C00', danceStyle: 'hop' },
      { value: 4, label: '4', notation: '2² = 4', sublabel: 'Four', cols: 2, rows: 2, depth: 1, scale: 0.44, naturalChaos: 0.28, color: '#22C55E', danceStyle: 'spin' },
      { value: 8, label: '8', notation: '2³ = 8', sublabel: 'Octoblock', cols: 2, rows: 2, depth: 2, scale: 0.52, naturalChaos: 0.38, color: '#EC4899', faceStyle: 'octo', danceStyle: 'spin' },
      { value: 16, label: '16', notation: '2⁴ = 16', sublabel: 'Four × Four', cols: 4, rows: 4, depth: 2, scale: 0.62, naturalChaos: 0.50, color: '#38BDF8', danceStyle: 'wobble' },
      { value: 32, label: '32', notation: '2⁵ = 32', sublabel: 'Doubler', cols: 4, rows: 8, depth: 2, scale: 0.72, naturalChaos: 0.62, color: '#FFD700', accent: '#FF8C00', danceStyle: 'fly' },
      { value: 64, label: '64', notation: '2⁶ = 64', sublabel: 'Super Cube', cols: 4, rows: 4, depth: 3, scale: 0.80, naturalChaos: 0.74, color: '#A855F7', accent: '#22C55E', faceStyle: 'window64', danceStyle: 'spin' },
      { value: 128, label: '128', notation: '2⁷ = 128', sublabel: 'Octo × 16', cols: 8, rows: 8, depth: 3, scale: 0.86, naturalChaos: 0.84, color: '#EC4899', accent: '#38BDF8', faceStyle: 'octo512', danceStyle: 'fly' },
      { value: 512, label: '512', notation: '2⁹ = 512', sublabel: 'Eight Cubed', cols: 8, rows: 8, depth: 4, scale: 0.91, naturalChaos: 0.92, color: '#22D3EE', accent: '#EC4899', faceStyle: 'octo512', danceStyle: 'stomp' },
      { value: 1024, label: '1,024', notation: '2¹⁰ = 1,024', sublabel: 'Kiloblock!', cols: 10, rows: 10, depth: 5, scale: 0.96, naturalChaos: 1.0, color: '#E52521', accent: '#FACC15', faceStyle: 'crimson1000', danceStyle: 'stomp' },
    ],
  },
  {
    id: 'mix',
    title: 'All-Star Band',
    subtitle: '1 to 1,000 · Rainbow Storm',
    badge: 'MIX',
    gradient: ['#F97316', '#7C3AED'],
    stageTheme: 'meadow',
    musicStyle: 'cubes-epic3',
    characters: [
      { value: 1, label: '1', notation: '1', sublabel: 'One', cols: 1, rows: 1, depth: 1, scale: 0.28, naturalChaos: 0.08, color: '#E52521', faceStyle: 'one', danceStyle: 'hop' },
      { value: 3, label: '3', notation: '3', sublabel: 'Three', cols: 1, rows: 3, depth: 1, scale: 0.38, naturalChaos: 0.16, color: '#FFD700', danceStyle: 'hop' },
      { value: 7, label: '7', notation: '7', sublabel: 'Lucky Seven', cols: 1, rows: 7, depth: 1, scale: 0.56, naturalChaos: 0.28, color: '#A855F7', faceStyle: 'rainbow7', danceStyle: 'fly' },
      { value: 10, label: '10', notation: '10', sublabel: 'Ten Rocket', cols: 2, rows: 5, depth: 1, scale: 0.62, naturalChaos: 0.38, color: '#FFFFFF', accent: '#E52521', faceStyle: 'white10', danceStyle: 'fly' },
      { value: 15, label: '15', notation: '15', sublabel: 'Step Squad!', cols: 5, rows: 5, depth: 1, scale: 0.66, naturalChaos: 0.48, color: '#38BDF8', danceStyle: 'march' },
      { value: 24, label: '24', notation: '24', sublabel: 'Super Rectangle', cols: 4, rows: 6, depth: 2, scale: 0.72, naturalChaos: 0.58, color: '#F97316', accent: '#22C55E', danceStyle: 'spin' },
      { value: 64, label: '64', notation: '4³ = 64', sublabel: 'Square & Cube', cols: 4, rows: 4, depth: 3, scale: 0.78, naturalChaos: 0.68, color: '#A855F7', accent: '#22C55E', faceStyle: 'window64', danceStyle: 'spin' },
      { value: 343, label: '343', notation: '7³ = 343', sublabel: 'Rainbow Cube', cols: 7, rows: 7, depth: 4, scale: 0.86, naturalChaos: 0.80, color: '#86EFAC', accent: '#FACC15', faceStyle: 'rainbow343', danceStyle: 'fly' },
      { value: 512, label: '512', notation: '8³ = 512', sublabel: 'Octo Cube', cols: 8, rows: 8, depth: 4, scale: 0.91, naturalChaos: 0.90, color: '#22D3EE', accent: '#EC4899', faceStyle: 'octo512', danceStyle: 'stomp' },
      { value: 1000, label: '1,000', notation: '10³ = 1,000', sublabel: 'Thousand!', cols: 10, rows: 10, depth: 5, scale: 0.96, naturalChaos: 1.0, color: '#991B1B', accent: '#450A0A', faceStyle: 'crimson1000', danceStyle: 'stomp' },
    ],
  },
]

export const RAIN_SERIES_BY_ID: Record<RainSeriesId, RainSeries> = Object.fromEntries(
  RAIN_SERIES.map((s) => [s.id, s]),
) as Record<RainSeriesId, RainSeries>

/** Build a RainCharacter on the fly for any positive integer (e.g. from a passed QT answer!). */
export function characterForNumber(rawValue: number): RainCharacter {
  const n = Math.max(1, Math.round(rawValue))
  // Check exact match across curated series first
  for (const s of RAIN_SERIES) {
    const hit = s.characters.find((c) => c.value === n)
    if (hit) return hit
  }
  const color = colorForNumber(n)
  if (n <= 5) {
    return {
      value: n,
      label: String(n),
      notation: String(n),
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
      label: String(n),
      notation: String(n),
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
    label: n.toLocaleString(),
    notation: n.toLocaleString(),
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

/**
 * Pick an exciting ~30-second reward playlist (5–6 rapid-cut characters) that
 * stars `highlightNumber` first (e.g. the answer Render just solved in a QT!)
 * and ramps dramatically into rain/storm favorites.
 */
export function buildRewardPlaylist(highlightNumber?: number, seed = Date.now()): {
  characters: RainCharacter[]
  stageTheme: StageThemeId
  musicStyle: MusicStyleId
} {
  const presets: { series: RainSeriesId }[] = [
    { series: 'cubes1' },
    { series: 'cubes2' },
    { series: 'squares' },
    { series: 'powers' },
    { series: 'factorials' },
    { series: 'mix' },
  ]
  const pick = RAIN_SERIES_BY_ID[presets[Math.abs(Math.floor(seed)) % presets.length].series]
  const base = pick.characters
  const stride = Math.max(1, Math.floor(base.length / 5))
  const sampled: RainCharacter[] = []
  for (let i = 0; i < base.length && sampled.length < 5; i += stride) {
    sampled.push(base[i])
  }
  // Always end on the biggest finale character!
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
