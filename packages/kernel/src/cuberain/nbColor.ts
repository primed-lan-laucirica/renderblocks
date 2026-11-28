/**
 * Canonical Numberblocks place-value colour progression, matching RenderBlocks
 * Designer (`packages/games/designer/src/shapes.ts`), Blocks (`cubeLayout.ts`),
 * and Sneeze² (`packages/games/sneeze/src/draw.ts`).
 *
 * Rules:
 * - Largest place sits at the bottom, units at the top.
 * - Even places (1s, 100s, 10,000s, 1,000,000s, …) are bright.
 * - Odd places  (10s, 1,000s, 100,000s, …) are pale, outlined in their bright digit colour.
 * - Sevens at any place split into 7 equal rainbow bands (bright or pale).
 * - Units Nine uses a 3-shade light-to-dark grey gradient.
 */

export const NB_BRIGHT: Record<number, string> = {
  1: '#FF0000', // Red
  2: '#FF8C00', // Orange
  3: '#FFD700', // Yellow
  4: '#00CC00', // Green
  5: '#00BFFF', // Cyan
  6: '#4B0082', // Indigo
  7: '#8B00FF', // Violet
  8: '#FF00FF', // Magenta
  9: '#808080', // Grey
  10: '#FFFFFF', // White
}

export const NB_PALE: Record<number, string> = {
  1: '#FFFFFF', // White (for 10, 1,000, 100,000, …)
  2: '#FFD4A8', // Pale orange
  3: '#FFF4B8', // Pale yellow
  4: '#B8F0B8', // Pale green
  5: '#B8E8FF', // Pale cyan
  6: '#C4A8D0', // Pale indigo
  7: '#D8B8FF', // Pale violet
  8: '#FFB8FF', // Pale magenta
  9: '#C8C8C8', // Pale grey
}

export const NINE_GRAY_COLORS = [
  '#D0D0D0',
  '#D0D0D0',
  '#D0D0D0',
  '#A0A0A0',
  '#A0A0A0',
  '#A0A0A0',
  '#606060',
  '#606060',
  '#606060',
]

export interface Band {
  start: bigint
  count: bigint
  place: number
  digit: number
}

export interface BandPart {
  start: bigint
  count: bigint
  fill: string
  edge: string | null
}

export function getBrightDigitColor(digit: number): string {
  return NB_BRIGHT[digit] ?? '#FF0000'
}

export function getDigitColor(digit: number, indexWithinDigit: number, isPale: boolean): string {
  if (digit === 7) {
    const color = (indexWithinDigit % 7) + 1
    return isPale ? NB_PALE[color] || '#FFFFFF' : getBrightDigitColor(color)
  }
  if (digit === 9 && !isPale) {
    return NINE_GRAY_COLORS[indexWithinDigit] || '#808080'
  }
  return isPale ? NB_PALE[digit] || '#FFFFFF' : getBrightDigitColor(digit)
}

export function bands(n: bigint): Band[] {
  const safe = n < 1n ? 1n : n
  const digits = safe.toString().split('').map(Number)
  const out: Band[] = []
  let start = 0n
  digits.forEach((d, i) => {
    const place = digits.length - 1 - i
    if (!d) return
    const count = BigInt(d) * 10n ** BigInt(place)
    out.push({ start, count, place, digit: d })
    start += count
  })
  return out.length > 0 ? out : [{ start: 0n, count: 1n, place: 0, digit: 1 }]
}

export function bandColour(b: Band, unit: number, j = 0): { fill: string; edge: string | null } {
  if (b.place === 0) return { fill: getDigitColor(b.digit, j, false), edge: null }
  const hue = b.digit === 7 ? (unit % 7) + 1 : b.digit
  const pale = b.place % 2 === 1
  return {
    fill: pale ? NB_PALE[hue] || '#FFFFFF' : getBrightDigitColor(hue),
    edge: getBrightDigitColor(hue),
  }
}

export function colourOf(n: bigint, i: bigint, bs = bands(n)): { fill: string; edge: string | null } {
  const clamped = i < 0n ? 0n : i >= n ? n - 1n : i
  const b = bs.find((x) => clamped < x.start + x.count) ?? bs[bs.length - 1]
  const j = clamped - b.start
  const unit = b.place === 0 ? 0 : Number(j / 10n ** BigInt(b.place))
  return bandColour(b, unit, Number(j))
}

/** Expand a place-value band into contiguous solid-colour sub-parts (splitting 7s into rainbow & units 9 into 3 grey shades). */
export function bandParts(b: Band): BandPart[] {
  if (b.place === 0) {
    if (b.digit === 7) {
      return Array.from({ length: 7 }, (_, u) => ({
        start: b.start + BigInt(u),
        count: 1n,
        fill: getBrightDigitColor(u + 1),
        edge: null,
      }))
    }
    if (b.digit === 9) {
      return [
        { start: b.start, count: 3n, fill: '#D0D0D0', edge: null },
        { start: b.start + 3n, count: 3n, fill: '#A0A0A0', edge: null },
        { start: b.start + 6n, count: 3n, fill: '#606060', edge: null },
      ]
    }
    return [{ start: b.start, count: b.count, fill: getBrightDigitColor(b.digit), edge: null }]
  }
  if (b.digit === 7) {
    const unit = 10n ** BigInt(b.place)
    return Array.from({ length: 7 }, (_, u) => ({
      start: b.start + BigInt(u) * unit,
      count: unit,
      ...bandColour(b, u),
    }))
  }
  return [{ start: b.start, count: b.count, ...bandColour(b, 0) }]
}

/**
 * Convert a character's numeric value (whole or < 1 decimal) into the BigInt
 * count whose Designer place-value bands it wears.
 * Matches Sneeze²: 0.36 wears 36, 0.008 wears 8, 0.125 wears 125, 512000 wears 512000.
 */
export function wearCountForValue(value: number, decimalPlaces?: number): bigint {
  if (!Number.isFinite(value) || value <= 0) return 1n
  if (value >= 1 && Number.isInteger(value)) {
    return BigInt(Math.round(value))
  }
  if (value < 1) {
    const places = decimalPlaces ?? 4
    const scaled = Math.round(value * 10 ** places)
    // Strip trailing insignificant decimal zeros if not explicitly fixed (e.g. 0.5000 -> 5, 0.2500 -> 25)
    let stripped = scaled
    while (stripped >= 10 && stripped % 10 === 0) {
      stripped = Math.floor(stripped / 10)
    }
    return BigInt(Math.max(1, stripped))
  }
  // Mixed decimal like 1.5 -> wear 15
  const places = decimalPlaces ?? 2
  let scaled = Math.round(value * 10 ** places)
  while (scaled >= 10 && scaled % 10 === 0) scaled = Math.floor(scaled / 10)
  return BigInt(Math.max(1, scaled))
}

/** Primary swatch color for a number (dominant place fill, matching Designer). */
export function primaryColorForValue(value: number, decimalPlaces?: number): string {
  const n = wearCountForValue(value, decimalPlaces)
  const bs = bands(n)
  const first = bs[0]
  return bandColour(first, 0, 0).fill
}

/** Units / accent limb color matching Designer drawFeatures (e.g. Ten's red, 14's green, 512,000's orange). */
export function limbColorForValue(value: number, decimalPlaces?: number): string {
  const n = wearCountForValue(value, decimalPlaces)
  const bs = bands(n)
  const last = bs[bs.length - 1]
  const c = bandColour(last, last.digit === 7 ? 6 : 0, Number(last.count) - 1)
  return last.place === 0 ? c.fill : (c.edge ?? c.fill)
}
