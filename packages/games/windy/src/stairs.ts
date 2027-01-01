import { bandParts, drawFeatures } from '@renderblocks/designer/draw'
import { bands, colourOf, type Shape } from '@renderblocks/designer/shapes'
import type { Character } from './characters'

type Brush = CanvasRenderingContext2D
const rim = 0.28
const unit: Shape = { kind: 'square', cols: 1n, rows: 1n, left: 0n }
const columns = new Map<number, ReturnType<typeof bandParts>>()

/** Like LavaBlocks, T(k) has a One beside a Two beside a Three, and so on.
 * Cache the colour runs of each column, including Seven's rainbow. */
export function columnColours(height: number) {
  let parts = columns.get(height)
  if (!parts) {
    parts = bands(BigInt(height)).flatMap(bandParts)
    columns.set(height, parts)
  }
  return parts
}

/** At subpixel sizes the silhouette is still all k steps. Reuse only a
 * few recent paths, so scrolling over 10,000 riders has bounded cost. */
const paths = new Map<number, Path2D>()
function outline(k: number) {
  let path = paths.get(k)
  if (path) return path
  path = new Path2D()
  path.moveTo(0, 0)
  for (let i = 1; i <= k; i++) {
    path.lineTo(i - 1, i)
    path.lineTo(i, i)
  }
  path.lineTo(k, 0)
  path.closePath()
  if (paths.size >= 16) paths.delete(paths.keys().next().value!)
  paths.set(k, path)
  return path
}

function columnsOf(g: Brush, k: number, px: number) {
  // Top treads and the exposed end of the last column, one block deep.
  for (let h = 1; h <= k; h++) {
    g.beginPath()
    g.moveTo(h - 1, h)
    g.lineTo(h, h)
    g.lineTo(h + rim, h + rim)
    g.lineTo(h - 1 + rim, h + rim)
    g.closePath()
    g.fillStyle = columnColours(h).at(-1)!.fill
    g.fill()
    g.fillStyle = '#ffffff55'
    g.fill()
    g.stroke()
  }
  g.save()
  g.transform(rim, rim, 0, 1, k, 0)
  for (const part of columnColours(k)) {
    g.fillStyle = part.fill
    g.fillRect(0, Number(part.start), 1, Number(part.count))
  }
  g.fillStyle = '#10295750'
  g.fillRect(0, 0, 1, k)
  g.restore()

  for (let h = 1; h <= k; h++) {
    for (const part of columnColours(h)) {
      g.fillStyle = part.fill
      g.fillRect(h - 1, Number(part.start), 1, Number(part.count))
    }
  }
  // One continuous grid. No cell-sized objects or hidden interior faces.
  g.beginPath()
  for (let i = 1; i < k; i++) {
    g.moveTo(i, 0)
    g.lineTo(i, i)
    g.lineTo(k, i)
    g.lineTo(k + rim, i + rim)
  }
  g.moveTo(k, 0)
  g.lineTo(k + rim, rim)
  g.lineTo(k + rim, k + rim)
  g.stroke()
  g.strokeStyle = '#142645a0'
  g.lineWidth = Math.min(0.065, 1.35 / px)
  g.stroke(outline(k))
}

export function drawStairs(g: Brush, c: Character, px: number) {
  const k = Number(c.shape.cols)
  g.lineJoin = 'round'
  g.strokeStyle = '#15284a65'
  g.lineWidth = Math.min(0.06, 1 / px)
  if (px >= 1 && k <= 512) columnsOf(g, k, px)
  else {
    const paint = colourOf(c.n, 0n)
    g.fillStyle = paint.fill
    g.fill(outline(k))
    g.strokeStyle = paint.edge ?? '#1e3558'
    g.lineWidth = 1.3 / px
    g.stroke(outline(k))
  }
  // A face on the final unit becomes invisible on tall staircases.
  // Keep it inside the lower-right triangle as the number grows.
  if (k <= 4) return drawFeatures(g, c.n, c.shape, [], c.look)
  const size = k * 0.32
  g.save()
  g.translate(k * 0.71 - size / 2, k * 0.36 - size / 2)
  g.scale(size, size)
  drawFeatures(g, 1n, unit, [], c.look)
  g.restore()
}
