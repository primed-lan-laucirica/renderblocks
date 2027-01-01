/**
 * Drawing the town on a 2D canvas, in world units (blocks, y up): sky, a
 * far-off skyline, buildings with windows, the street, ramps, awnings and
 * seesaws, and the leaves and streaks that show where the wind blows.
 */
import { hash } from './sky'
import type { Piece } from './course'
import type { riderBounds, Town } from './sim'

type Brush = CanvasRenderingContext2D
type Building = Extract<Piece, { kind: 'building' }>
const WALLS = ['#75b6bc', '#c29b89', '#93a9ce', '#d28a6c', '#8c9fbb', '#77a9bf']

function building(ctx: Brush, p: Building, px: number, x0: number, x1: number, depth: number) {
  const { x, w, h } = p
  const k = Math.floor(hash(x) * WALLS.length)
  ctx.fillStyle = WALLS[k]
  ctx.fillRect(x, 0, w, h)
  ctx.fillStyle = '#25385738'
  ctx.fillRect(x + w - 0.34, 0, 0.34, h)
  ctx.fillRect(x, 0, w, 0.26)
  // Snap details to the building, but only draw the columns the camera can see.
  // With a full lineup the first facade can be thousands of blocks wide.
  const cols = Math.max(2, Math.round(w / 3.6))
  const pitch = w / cols
  const start = Math.max(0, Math.floor((x0 - x) / pitch))
  const end = Math.min(cols, Math.ceil((x1 - x) / pitch))
  const deck = Math.min(depth, h * 0.48)
  if (px >= 3) {
    const rows = Math.max(1, Math.round((h - deck) / 2.5))
    const level = (h - deck) / rows
    const ww = pitch * 0.6, wh = level * 0.68
    for (let row = 0; row < rows; row++) {
      const y = level * (row + 0.16)
      const pane = ctx.createLinearGradient(0, y, 0, y + wh)
      pane.addColorStop(0, '#3882ae')
      pane.addColorStop(1, '#9ce2f7')
      for (let j = start; j < end; j++) {
        const left = x + (j + 0.2) * pitch
        ctx.fillStyle = '#355070'
        ctx.fillRect(left - 0.1, y - 0.1, ww + 0.2, wh + 0.2)
        ctx.fillStyle = hash(j * 1.33 + row * 24 + x) < 0.14 ? '#ffdb91' : pane
        ctx.fillRect(left, y, ww, wh)
        if (px < 6) continue
        ctx.fillStyle = '#ecfbff77'
        ctx.beginPath()
        ctx.moveTo(left, y)
        ctx.lineTo(left + ww * 0.45, y + wh)
        ctx.lineTo(left + ww * 0.68, y + wh)
        ctx.lineTo(left + ww * 0.23, y)
        ctx.fill()
        ctx.fillStyle = '#355070'
        ctx.fillRect(left + ww / 2 - 0.05, y, 0.1, wh)
        ctx.fillStyle = '#ffead3'
        ctx.fillRect(left - 0.18, y - 0.15, ww + 0.36, 0.14)
      }
    }
  }
  // The back edge coincides with the collision surface. The lit strip
  // in front gives the feet and contact shadows somewhere to sit.
  const lip = h - deck
  ctx.fillStyle = '#31406560'
  ctx.fillRect(x, lip - 0.26, w, 0.36)
  ctx.fillStyle = '#334a68'
  ctx.fillRect(x - 0.15, lip, w + 0.3, deck)
  ctx.fillStyle = '#fff4d6'
  ctx.fillRect(x - 0.15, lip + 0.2, w + 0.3, deck - 0.24)
  ctx.fillStyle = '#e9c498'
  ctx.fillRect(x - 0.15, lip + 0.13, w + 0.3, 0.22)
  ctx.fillStyle = '#ccb08c80'
  for (let j = start; j < end; j++) ctx.fillRect(x + j * pitch, lip + 0.14, 0.07, deck - 0.18)
}

function street(ctx: Brush, x0: number, x1: number, depth: number) {
  const road = ctx.createLinearGradient(0, 0, 0, -depth)
  road.addColorStop(0, '#253c5b')
  road.addColorStop(1, '#47617f')
  ctx.fillStyle = road
  ctx.fillRect(x0 - 1, -depth, x1 - x0 + 2, depth + 0.04)
  ctx.fillStyle = '#233a55'
  ctx.fillRect(x0 - 1, -depth * 0.2, x1 - x0 + 2, depth * 0.2)
  ctx.fillStyle = '#abc3d6'
  ctx.fillRect(x0 - 1, -depth * 0.15, x1 - x0 + 2, depth * 0.15)
  ctx.fillStyle = '#e4edf3'
  ctx.fillRect(x0 - 1, -depth * 0.08, x1 - x0 + 2, depth * 0.08)
  // At extreme zooms keep the road markings legible and bounded in count.
  const lane = Math.max(4, depth * 0.6)
  for (let x = Math.floor(x0 / lane) * lane; x < x1; x += lane) {
    ctx.fillStyle = '#6688a9'
    ctx.fillRect(x, -depth * 0.15, lane * 0.012, depth * 0.15)
    ctx.fillStyle = '#ffdc82'
    ctx.fillRect(x, -depth * 0.61, lane * 0.5, depth * 0.047)
  }
}

/** Everything fixed in the town (and the seesaw planks, where physics has them). */
export function drawTown(ctx: CanvasRenderingContext2D, town: Town, x0: number, x1: number, px: number, streetHeight: number, deck = 1.25) {
  street(ctx, x0, x1, streetHeight)
  // Use the same world bounds as physics, including the entire starting roof.
  const first = town.chunkAt(x0 - 1), last = town.chunkAt(x1 + 1)
  for (const [i, b] of town.built) {
    if (i < first || i > last) continue
    for (const p of b.pieces) {
      if (p.kind !== 'seesaw' && (p.x + p.w < x0 - 1 || p.x > x1 + 1)) continue
      if (p.kind === 'building') building(ctx, p, px, x0, x1, deck)
      else if (p.kind === 'ramp') {
        ctx.beginPath()
        ctx.moveTo(p.x, 0)
        ctx.lineTo(p.x + p.w, 0)
        ctx.lineTo(p.x + p.w, p.h)
        ctx.closePath()
        ctx.fillStyle = '#f99a42'
        ctx.fill()
        ctx.fillStyle = '#ad5337'
        ctx.fillRect(p.x, 0, p.w, 0.14)
        ctx.beginPath()
        ctx.moveTo(p.x, 0)
        ctx.lineTo(p.x + p.w, p.h)
        ctx.strokeStyle = '#ffe6ad'
        ctx.lineWidth = 0.2
        ctx.stroke()
      } else if (p.kind === 'pad') {
        // A striped awning: bouncy.
        ctx.fillStyle = '#b73b46'
        ctx.fillRect(p.x, p.y - 0.1, p.w, 0.32)
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = k % 2 ? '#FFFFFF' : '#EF4444'
          ctx.fillRect(p.x + (p.w * k) / 6, p.y, p.w / 6 + 0.01, 0.3)
        }
      } else if (p.kind === 'seesaw') {
        ctx.beginPath()
        ctx.moveTo(p.x - 0.9, 0)
        ctx.lineTo(p.x + 0.9, 0)
        ctx.lineTo(p.x, p.y)
        ctx.closePath()
        ctx.fillStyle = '#64748B'
        ctx.fill()
      }
    }
    for (const s of b.seesaws) {
      const t = s.plank.translation()
      ctx.save()
      ctx.translate(t.x, t.y)
      ctx.rotate(s.plank.rotation())
      ctx.fillStyle = '#b65429'
      ctx.fillRect(-s.piece.len / 2, -0.2, s.piece.len, 0.4)
      ctx.fillStyle = '#ffa13f'
      ctx.fillRect(-s.piece.len / 2, 0, s.piece.len, 0.2)
      ctx.fillStyle = '#435570'
      ctx.beginPath()
      ctx.arc(0, 0, 0.25, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }
}

/** Find the actual local surface under a character. A shadow must leave
 * a roof when the character flies over its edge, just as the collider does. */
export function supportAt(town: Town, x: number, bottom: number) {
  const section = town.built.get(town.chunkAt(x))
  let y = 0, slope = 0, half = Infinity
  if (!section) return { y, slope, half }
  for (const p of section.pieces) {
    if (p.kind === 'seesaw' || x < p.x || x > p.x + p.w) continue
    const h = p.kind === 'building' ? p.h : p.kind === 'pad' ? p.y + 0.3 : p.h * (x - p.x) / p.w
    if (h <= y || h > bottom + 0.12) continue
    y = h
    half = Math.min(x - p.x, p.x + p.w - x)
    slope = p.kind === 'ramp' ? Math.atan2(p.h, p.w) : 0
  }
  for (const { plank, piece } of section.seesaws) {
    const pos = plank.translation(), angle = plank.rotation()
    const dx = x - pos.x
    const margin = piece.len * 0.5 * Math.abs(Math.cos(angle)) - Math.abs(dx)
    if (margin <= 0) continue
    const h = pos.y + dx * Math.tan(angle) + 0.2 / Math.abs(Math.cos(angle))
    if (h <= y || h > bottom + 0.12) continue
    y = h
    slope = angle
    half = margin
  }
  return { y, slope, half }
}

/** A soft, close shadow with a darker core, fading as the block lifts off. */
export function shadow(ctx: Brush, town: Town, b: ReturnType<typeof riderBounds>, foot: number) {
  const x = (b.left + b.right) / 2
  const support = supportAt(town, x, b.lo)
  const lift = Math.max(0, b.lo - support.y)
  if (lift > 9) return
  const fade = (1 - lift / 9) ** 2
  const rx = Math.min(support.half, (b.right - b.left) * 0.52 + 0.12 + lift * 0.06)
  const ry = Math.min(0.28, rx * 0.17) + lift * 0.04
  ctx.save()
  ctx.translate(x, support.y - foot)
  ctx.rotate(support.slope)
  ctx.fillStyle = '#2a2547'
  for (const size of [1, 0.75, 0.48]) {
    ctx.globalAlpha = fade * 0.14
    ctx.beginPath()
    ctx.ellipse(0, 0, rx * size, ry * size, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.restore()
}
