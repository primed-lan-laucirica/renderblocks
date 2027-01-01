import { bounds, depthOf, drawBody, drawFeatures, featureUnit, PER_BLOCK } from '@renderblocks/designer/draw'
import { bandColour, bands, colourOf } from '@renderblocks/designer/shapes'
import type { Character, Rect } from './characters'
import { body } from './characters'
import { faceTransform } from './projection'

type Brush = CanvasRenderingContext2D
type Geo = ReturnType<typeof body>
type Edge = { x: number; y: number; across: boolean; fill: string }
const rims = new WeakMap<Character, Edge[]>()

/** A tower, a staircase or a custom layout is one block deep. Keep the
 * Designer front intact and add a lit top and a shaded end to its cells.
 * Adjacent cells cover internal edges when the front is painted. */
function edges(c: Character, rects: Rect[]) {
  const previous = rims.get(c)
  if (previous) return previous
  const palette = bands(c.n)
  const out: Edge[] = []
  const { cols, left, kind, rows } = c.shape
  rects.forEach((r, i) => {
    const index = (x: number, y: number) => {
      if (kind === 'steps') return BigInt(x * (x + 1) / 2 + y)
      if (i && c.leftovers.length) return c.n - left + BigInt(i - 1)
      return BigInt(y) * cols + BigInt(x)
    }
    for (let x = r.x; x < r.x + r.w; x++) {
      const y = r.y + r.h
      out.push({ x, y, across: true, fill: colourOf(c.n, index(x, y - 1), palette).fill })
    }
    for (let y = r.y; y < r.y + r.h; y++) {
      const x = r.x + r.w
      if (kind === 'steps' && x < Number(rows)) continue
      out.push({ x, y, across: false, fill: colourOf(c.n, index(x - 1, y), palette).fill })
    }
  })
  rims.set(c, out)
  return out
}

const rim = 0.28
function slab(g: Brush, c: Character, geo: Geo, px: number) {
  if (px < 2 || geo.x1 - geo.x0 > 512 || geo.y1 - geo.y0 > 512) return
  g.lineWidth = Math.min(0.045, 0.85 / px)
  g.strokeStyle = 'rgba(32,49,89,.42)'
  for (const { x, y, across, fill } of edges(c, geo.rects)) {
    const u = across ? 1 : 0, v = across ? 0 : 1
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + u, y + v)
    g.lineTo(x + u + rim, y + v + rim)
    g.lineTo(x + rim, y + rim)
    g.closePath()
    g.fillStyle = fill
    g.fill()
    g.fillStyle = across ? 'rgba(255,255,255,.32)' : 'rgba(10,27,77,.31)'
    g.fill()
    g.stroke()
  }
}

/** Give even pale, subpixel-grid cubes a distinct silhouette. Keep the
 * original cell colours and vary the light as a rider rolls in the wind. */
function facets(g: Brush, c: Character, px: number, angle: number) {
  const k = Number(c.shape.cols), d = depthOf(c.shape)
  const light = Math.cos(angle)
  const accent = bandColour(bands(c.n)[0], 0).edge
  const ink = accent ?? '#152b56'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(0, k)
  g.lineTo(k, k)
  g.lineTo(k + d, k + d)
  g.lineTo(d, k + d)
  g.closePath()
  g.fillStyle = light > 0 ? `rgba(255,255,255,${0.11 * light})` : `rgba(16,45,89,${-0.13 * light})`
  g.fill()
  g.beginPath()
  g.moveTo(k, 0)
  g.lineTo(k + d, d)
  g.lineTo(k + d, k + d)
  g.lineTo(k, k)
  g.closePath()
  g.fillStyle = 'rgba(17,40,84,' + (0.13 + light * 0.045) + ')'
  g.fill()
  g.save()
  // At medium sizes Designer fades its fine grid. Retain the visible
  // divisions at phone scale, without iterating over giant hidden layers.
  if (px >= 2.1 && k <= 128) {
    const fine = c.n <= BigInt(PER_BLOCK) && px >= 3
    g.strokeStyle = '#172649'
    g.globalAlpha *= fine ? 0.23 : 0.34
    g.lineWidth = (fine ? 0.86 : 0.7) / px
    g.beginPath()
    for (let i = 1; i < k; i++) {
      const z = i * d / k
      g.moveTo(i, 0); g.lineTo(i, k)
      if (!fine) g.lineTo(i + d, k + d)
      g.moveTo(0, i); g.lineTo(k, i)
      if (!fine) g.lineTo(k + d, i + d)
      if (!fine && px >= 4) {
        g.moveTo(z, k + z); g.lineTo(k + z, k + z); g.lineTo(k + z, z)
      }
    }
    g.stroke()
  }
  g.restore()
  g.save()
  g.strokeStyle = ink
  g.globalAlpha *= accent ? 0.84 : 0.63
  g.lineWidth = Math.min(k * 0.045, 1.35 / px)
  g.beginPath()
  g.moveTo(0, 0); g.lineTo(k, 0); g.lineTo(k + d, d)
  g.lineTo(k + d, k + d); g.lineTo(d, k + d); g.lineTo(0, k); g.closePath()
  g.moveTo(0, k); g.lineTo(k, k); g.lineTo(k, 0)
  g.moveTo(k, k); g.lineTo(k + d, k + d)
  g.stroke()
  g.restore()
}

/** Both the chooser and the town use the same shape, look and projection. */
export function drawCharacter(g: Brush, c: Character, geo: Geo, px: number, angle = 0, wave = 0) {
  g.save()
  if (geo.hull) faceTransform(g, c.shape)
  else slab(g, c, geo, px)
  drawBody(g, c.n, c.shape, c.leftovers, px)
  if (geo.hull) facets(g, c, px, angle)
  drawFeatures(g, c.n, c.shape, c.leftovers, c.look, wave)
  g.restore()
}

export function drawPortrait(g: Brush, c: Character, w: number, h: number, dpr: number) {
  const geo = body(c)
  const b = bounds(c.shape)
  const u = featureUnit(c.shape)
  const arms = (c.look.arms === 'none' ? 0.09 : c.look.arms === 'long' ? 1.35 : 0.93) * u
  const extra = c.look.hat === 'party' ? 2.65 * u : c.look.hat === 'none' ? 0.36 * u : 1.48 * u
  const hat = c.look.hat === 'none' ? 0 : 0.56 * u
  const x0 = Math.min(geo.x0 - arms, -hat)
  const x1 = Math.max(geo.x1 + arms, Number(c.shape.cols) + hat + rim)
  const y0 = c.look.legs === 'long' ? b.y0 : c.look.legs === 'none' ? -0.08 * u : -0.65 * u
  const y1 = geo.y1 + extra + (geo.hull ? 0 : rim)
  const scale = Math.min(w / (x1 - x0), h / (y1 - y0)) * 0.95
  g.setTransform(scale * dpr, 0, 0, -scale * dpr, (w - (x0 + x1) * scale) * dpr / 2, (h + (y0 + y1) * scale) * dpr / 2)
  drawCharacter(g, c, geo, scale)
}
