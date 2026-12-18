/**
 * Drawing the powers: the Designer's Numberblock for the number (its
 * colours, block by block, and the face and limbs of the look he made for
 * it), as Sneeze² draws its pieces. In block units, the bottom-left front
 * corner at 0, 0, y up.
 *
 * Every block is drawn as a cube, seen from the front and a little above and
 * to the right (the Designer's cube, with its `LAYER`), because a cube of
 * blocks has to look exactly like one block when the view has zoomed back
 * from it: n blocks across with n layers going back is, n times smaller,
 * one block across with one layer going back.
 */
import { drawFeatures, LAYER } from '@renderblocks/designer/draw'
import { bands, colourOf, type Shape as Body } from '@renderblocks/designer/shapes'
import { DEFAULT_LOOK, type Look } from '@renderblocks/designer/look'
import { dimsOf, formOf, levelOf, power, type Dims, type Phase, type State, type Value } from './rules'

export interface Paint {
  fill: string
  edge: string | null
}
/** The colour of the block at a column, row and layer of a shape. */
export type Painter = (col: number, row: number, layer: number) => Paint

/**
 * A shape's colours: its number's, block by block, counted as the Designer
 * counts a cube's (slab by slab from the bottom, each slab front to back).
 * A block that is itself a cube of blocks is painted by the blocks it is
 * made of, `fine` of them along each side, counted the same way inside it
 * (so Sixteen, two Eights high, is still a white ten under six of indigo,
 * and a cube that has just become one block keeps every colour it had).
 * The painter is asked by those finer columns, rows and layers. Below one,
 * every piece is a piece of One, and One's red.
 */
const painters = new WeakMap<State, { paint: Painter; fine: number }>()
export function painterOf(s: State): { paint: Painter; fine: number } {
  let made = painters.get(s)
  if (!made) painters.set(s, (made = makePainter(s)))
  return made
}
function makePainter(s: State): { paint: Painter; fine: number } {
  const value = power(s.n, s.e)
  const level = levelOf(s)
  if (value.den > 1n || level < 0) {
    const one = colourOf(1n, 0n)
    return { paint: () => one, fine: 1 }
  }
  const d = dimsOf(s)
  const q = level >= 1 ? s.n : 1
  // How many ones a block is, and how many each of the blocks inside it is.
  const per = BigInt(s.n) ** BigInt(3 * level)
  const each = per / BigInt(q) ** 3n
  const bs = bands(value.num)
  const seen = new Map<number, Paint>()
  const paint: Painter = (col, row, layer) => {
    const unit = Math.floor(row / q) * d.cols * d.deep + Math.floor(layer / q) * d.cols + Math.floor(col / q)
    const inside = (row % q) * q * q + (layer % q) * q + (col % q)
    const key = unit * q * q * q + inside
    let c = seen.get(key)
    if (!c) seen.set(key, (c = colourOf(value.num, BigInt(unit) * per + BigInt(inside) * each, bs)))
    return c
  }
  return { paint, fine: q }
}

/** A box of blocks: where its bottom-left front corner is, and how many across, up and back. */
export interface Chunk extends Dims {
  x: number
  y: number
  z: number
  paint: Painter
  /** How many of the painter's columns, rows and layers there are to a block (1: it paints whole blocks). */
  fine: number
  /** Each block is a cube of this many smaller ones along a side, ruled on it faintly (0: plain blocks). */
  sub: number
  /** How strongly those are ruled, 0 to 1 (they also fade as they get too small to see). */
  subShow: number
}

type Pt = [number, number]
/** Where a point shows: each layer back is a little to the right and up. */
const at = (x: number, y: number, z: number): Pt => [x + z * LAYER, y + z * LAYER]

function shade(hex: string, k: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const v = parseInt(m[1], 16)
  const ch = (x: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? x + (255 - x) * (k - 1) : x * k)))
  return `#${((ch((v >> 16) & 255) << 16) | (ch((v >> 8) & 255) << 8) | ch(v & 255)).toString(16).padStart(6, '0')}`
}
const TOP = 1.22
const SIDE = 0.78

function quad(ctx: CanvasRenderingContext2D, p: Pt[]) {
  ctx.beginPath()
  p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

/** A face with more blocks than this is one colour, ruled into its blocks. */
const BLOCK_BY_BLOCK = 450
/** No more ruled lines than this across a face. */
const MOST_LINES = 420

/** A chunk's three faces that show: the top, the right side and the front. `px`: how big a block is drawn. */
export function drawChunk(ctx: CanvasRenderingContext2D, c: Chunk, px: number) {
  const { x, y, z, cols, rows, deep } = c
  const top = (col: number, layer: number, w = 1, d = 1): Pt[] => [at(x + col, y + rows, z + layer), at(x + col + w, y + rows, z + layer), at(x + col + w, y + rows, z + layer + d), at(x + col, y + rows, z + layer + d)]
  const side = (row: number, layer: number, h = 1, d = 1): Pt[] => [at(x + cols, y + row, z + layer), at(x + cols, y + row, z + layer + d), at(x + cols, y + row + h, z + layer + d), at(x + cols, y + row + h, z + layer)]
  ctx.lineJoin = 'round'
  const most = Math.max(cols * rows, cols * deep, rows * deep)
  // The blocks inside each block are painted one by one while there are few enough and they are big enough to see.
  const q = c.fine
  const f = q > 1 && px / q >= 3 && most * q * q <= BLOCK_BY_BLOCK ? q : 1
  const coarse = q / f
  if (px >= 3 && most * f * f <= BLOCK_BY_BLOCK) {
    // Block by block, as the Designer draws a cube.
    const thin = Math.min(0.08 / f, 1.5 / px)
    const u = 1 / f
    for (let layer = deep * f - 1; layer >= 0; layer--) {
      for (let col = 0; col < cols * f; col++) {
        quad(ctx, top(col * u, layer * u, u, u))
        ctx.fillStyle = shade(c.paint(col * coarse, rows * q - 1, layer * coarse).fill, TOP)
        ctx.fill()
        ctx.lineWidth = thin
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'
        ctx.stroke()
      }
      for (let row = 0; row < rows * f; row++) {
        quad(ctx, side(row * u, layer * u, u, u))
        ctx.fillStyle = shade(c.paint(cols * q - 1, row * coarse, layer * coarse).fill, SIDE)
        ctx.fill()
        ctx.lineWidth = thin
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'
        ctx.stroke()
      }
    }
    const [fx, fy] = at(x, y, z)
    for (let row = 0; row < rows * f; row++)
      for (let col = 0; col < cols * f; col++) {
        const p = c.paint(col * coarse, row * coarse, 0)
        ctx.fillStyle = p.fill
        ctx.fillRect(fx + col * u, fy + row * u, u, u)
        ctx.lineWidth = Math.min(0.12 * u, 2 / px)
        ctx.strokeStyle = p.edge ?? 'rgba(0,0,0,0.25)'
        ctx.strokeRect(fx + (col + 0.05) * u, fy + (row + 0.05) * u, 0.9 * u, 0.9 * u)
      }
    if (f > 1) {
      // The blocks themselves, drawn over the ones inside them, so each still reads as one block.
      rule(ctx, c, 1)
      outline(ctx, c)
      ctx.lineWidth = Math.min(0.05, 2.4 / px)
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'
      ctx.stroke()
    }
  } else {
    // A big one: each face in its colour, ruled into blocks while they are big enough to see.
    const p = c.paint(0, 0, 0)
    const [fx, fy] = at(x, y, z)
    quad(ctx, top(0, 0, cols, deep))
    ctx.fillStyle = shade(p.fill, TOP)
    ctx.fill()
    quad(ctx, side(0, 0, rows, deep))
    ctx.fillStyle = shade(p.fill, SIDE)
    ctx.fill()
    ctx.fillStyle = p.fill
    ctx.fillRect(fx, fy, cols, rows)
    if (px >= 4 && cols + rows + deep <= MOST_LINES) {
      rule(ctx, c, 1)
      ctx.lineWidth = 1.2 / px
      ctx.strokeStyle = `rgba(0,0,0,${Math.min(0.25, (px - 4) / 40)})`
      ctx.stroke()
    }
    // Its own edges, so the three faces read apart at any size (and a pale one, a thousand's white, still shows).
    ctx.beginPath()
    for (const q of [top(0, 0, cols, deep), side(0, 0, rows, deep), [at(x, y, z), at(x + cols, y, z), at(x + cols, y + rows, z), at(x, y + rows, z)] as Pt[]]) {
      q.forEach(([qx, qy], i) => (i ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy)))
      ctx.closePath()
    }
    ctx.lineWidth = 1.5 / px
    ctx.strokeStyle = p.edge ?? 'rgba(0,0,0,0.35)'
    ctx.stroke()
  }
  // The smaller blocks each block is a cube of.
  const small = px / (c.sub || 1)
  if (f === 1 && c.sub > 1 && c.subShow > 0 && small >= 2.5 && (cols + rows + deep) * c.sub <= MOST_LINES) {
    rule(ctx, c, c.sub)
    ctx.lineWidth = 1 / px
    ctx.strokeStyle = `rgba(0,0,0,${Math.min(0.28, (small - 2.5) / 22) * c.subShow})`
    ctx.stroke()
  }
}

/** The lines between a chunk's blocks on its three faces, `per` to a block (1: the blocks themselves), as one path. */
function rule(ctx: CanvasRenderingContext2D, c: Chunk, per: number) {
  const { x, y, z, cols, rows, deep } = c
  const line = (a: Pt, b: Pt, more?: Pt) => {
    ctx.moveTo(...a)
    ctx.lineTo(...b)
    if (more) ctx.lineTo(...more)
  }
  ctx.beginPath()
  // (With `per` > 1 the blocks' own lines are there already.)
  const each = (n: number, f: (v: number) => void) => {
    for (let i = 1; i < n * per; i++) if (per === 1 || i % per) f(i / per)
  }
  // Up the front and on over the top; across the front and on along the side; across the top and down the side.
  each(cols, (v) => line(at(x + v, y, z), at(x + v, y + rows, z), at(x + v, y + rows, z + deep)))
  each(rows, (v) => line(at(x, y + v, z), at(x + cols, y + v, z), at(x + cols, y + v, z + deep)))
  each(deep, (v) => line(at(x, y + rows, z + v), at(x + cols, y + rows, z + v), at(x + cols, y, z + v)))
}

/** Adds a chunk's own edges to the path: round its front, and its top and side going back. */
function outline(ctx: CanvasRenderingContext2D, c: Chunk) {
  const { x, y, z, cols, rows, deep } = c
  const [a, b, d, e] = [at(x, y, z), at(x + cols, y, z), at(x + cols, y + rows, z), at(x, y + rows, z)]
  const [B, D, E] = [at(x + cols, y, z + deep), at(x + cols, y + rows, z + deep), at(x, y + rows, z + deep)]
  for (const run of [[a, b, d, e, a], [e, E, D, d], [D, B, b]]) run.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
}

// --- The character ------------------------------------------------------------------------------------

/** His look for a number: the one he made in the Designer, else the plain one (One, and every piece of One, has one eye). */
export type LookFor = (v: Value) => Look
export function lookFrom(designs: Map<string, Look>): LookFor {
  return (v) => (v.den === 1n ? designs.get(v.num.toString()) : designs.get('1')) ?? (v.den > 1n || v.num === 1n ? { ...DEFAULT_LOOK, eyes: 'one' } : DEFAULT_LOOK)
}

const bodyOf = (s: State): Body => {
  const d = dimsOf(s)
  const [cols, rows] = [BigInt(d.cols), BigInt(d.rows)]
  if (formOf(s) === 'cube') return { kind: 'cube', cols, rows, left: 0n, deep: BigInt(d.deep) }
  return { kind: d.cols === 1 && d.rows > 1 ? 'tower' : 'square', cols, rows, left: 0n }
}

function features(ctx: CanvasRenderingContext2D, s: State, lookFor: LookFor, alpha = 1) {
  if (alpha <= 0) return
  const value = power(s.n, s.e)
  ctx.save()
  ctx.globalAlpha *= alpha
  drawFeatures(ctx, value.den === 1n ? value.num : 1n, bodyOf(s), [], lookFor(value), 0)
  ctx.restore()
}

/** A shape standing still, as one chunk. */
export function chunkOf(s: State, subShow?: number): Chunk {
  const level = levelOf(s)
  return { x: 0, y: 0, z: 0, ...dimsOf(s), ...painterOf(s), sub: s.n, subShow: subShow ?? (level >= 1 ? 1 : 0) }
}

/** A shape standing still, with its face. */
export function drawState(ctx: CanvasRenderingContext2D, s: State, px: number, lookFor: LookFor) {
  drawChunk(ctx, chunkOf(s), px)
  features(ctx, s, lookFor)
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const smooth = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}

/** How many copies stand, `t` (0 to 1) of the way through a grow or a shrink: n − 1 more come or go, one after another. */
export function standing(phase: Phase, t: number): number {
  const n = phase.from.n
  const s = (phase.kind === 'grow' ? t : 1 - t) * (n - 1)
  return Math.min(n, Math.floor(s + 1e-6) + 1)
}

/**
 * Part of a step, `t` (0 to 1) of the way through.
 *
 * Growing: the copies come out of the one that is there, one after another,
 * as if drawn out of it: up for a column, across for a square, back for a
 * cube. Each is the one it came from, in its colours; the new number's come
 * when it is whole. Shrinking is that backwards, into the one that stays.
 *
 * The zoom: the cube gets smaller (or the block bigger) about its bottom-left
 * front corner, n times in all, and as it does the cube's blocks fade into
 * the one block it is. Nothing else moves: it is the same shape all the way.
 */
export function drawPhase(ctx: CanvasRenderingContext2D, phase: Phase, t: number, px: number, lookFor: LookFor) {
  if (phase.kind === 'zoom') {
    const n = phase.from.n
    const [cube, block] = phase.dir === 'out' ? [phase.from, phase.to] : [phase.to, phase.from]
    // How far zoomed back: 0, the cube fills the view; 1, it is a block. The same share of the way each moment (so it is n^-u).
    const u = phase.dir === 'out' ? t : 1 - t
    const size = n ** -u
    const asCube = 1 - smooth(0.45, 0.95, u)
    ctx.save()
    ctx.scale(size * n, size * n)
    // (A first block and the pieces of One show no smaller blocks of their own until the view is going in.)
    drawChunk(ctx, chunkOf(block, levelOf(block) >= 1 ? 1 : 1 - u), px * size * n)
    ctx.restore()
    if (asCube > 0) {
      ctx.save()
      ctx.scale(size, size)
      ctx.globalAlpha *= asCube
      drawChunk(ctx, chunkOf(cube), px * size)
      ctx.restore()
    }
    // One face at a time: the cube's goes before the block's comes (the block's is bigger on it, as One's is on One).
    ctx.save()
    ctx.scale(size, size)
    features(ctx, cube, lookFor, 1 - smooth(0.2, 0.55, u))
    ctx.restore()
    ctx.save()
    ctx.scale(size * n, size * n)
    features(ctx, block, lookFor, smooth(0.6, 0.95, u))
    ctx.restore()
    return
  }
  const [one, n] = [phase.kind === 'grow' ? phase.from : phase.to, phase.from.n]
  const s = (phase.kind === 'grow' ? t : 1 - t) * (n - 1)
  const d = dimsOf(one)
  const paint = painterOf(one)
  const sub = levelOf(one) >= 1 ? 1 : 0
  // The ones that have landed, and the one on its way (those still to come are inside it).
  const count = Math.min(n - 1, Math.ceil(s - 1e-6))
  const chunks: Chunk[] = []
  for (let i = 0; i <= count; i++) {
    const off = Math.min(i, s)
    chunks.push({ x: phase.axis === 'cols' ? off * d.cols : 0, y: phase.axis === 'rows' ? off * d.rows : 0, z: phase.axis === 'deep' ? off * d.deep : 0, ...d, ...paint, sub: one.n, subShow: sub })
  }
  // Back to front: the layers from the back, and the rest in the order they stand.
  if (phase.axis === 'deep') chunks.reverse()
  for (const c of chunks) drawChunk(ctx, c, px)
  features(ctx, one, lookFor)
}

/** A flash of white over a shape (it has just become its new number), `a` strong. */
export function drawFlash(ctx: CanvasRenderingContext2D, s: State, px: number, a: number) {
  if (a <= 0) return
  const white: Paint = { fill: '#ffffff', edge: '#ffffff' }
  ctx.save()
  ctx.globalAlpha *= a
  drawChunk(ctx, { ...chunkOf(s, 0), paint: () => white, fine: 1 }, px)
  ctx.restore()
}

// --- The view -----------------------------------------------------------------------------------------

/**
 * What the view shows, in blocks: room for the whole cube of n, with its
 * arms, legs and hat. It is the same for every power of n, so the view never
 * moves while a column, a square and a cube are built: only the zoom moves.
 */
export function frameOf(n: number): { x0: number; y0: number; x1: number; y1: number } {
  const u = Math.max(1, 0.22 * n)
  const far = n * (1 + LAYER)
  return { x0: -1.3 * u - 0.2, y0: -1.1 * u - 0.1, x1: far + 1.3 * u + 0.2, y1: far + 0.7 * u + 0.1 }
}

/** Set the canvas so that blocks are drawn in the middle of a w × h box (in CSS pixels), y up. Returns how big a block is. */
export function fit(ctx: CanvasRenderingContext2D, n: number, w: number, h: number, dpr: number): number {
  const f = frameOf(n)
  const px = Math.min(w / (f.x1 - f.x0), h / (f.y1 - f.y0))
  ctx.setTransform(px * dpr, 0, 0, -px * dpr, (w / 2 - ((f.x0 + f.x1) / 2) * px) * dpr, (h / 2 + ((f.y0 + f.y1) / 2) * px) * dpr)
  return px
}
