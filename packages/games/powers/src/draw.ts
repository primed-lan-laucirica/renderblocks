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
  /** A big one drawn without edges of its own: a thin layer in a pile of them, where each one's edges would hide the top and side of the one behind. */
  plain?: boolean
}

type Pt = [number, number]
/** Where a point shows: each layer back is a little to the right and up. */
const at = (x: number, y: number, z: number): Pt => [x + z * LAYER, y + z * LAYER]

/** A colour lighter (k over 1) or darker. Remembered: the same few are asked for on every frame. */
const shades = new Map<string, string>()
function shade(hex: string, k: number): string {
  const key = `${hex}|${k}`
  let out = shades.get(key)
  if (out === undefined) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex)
    if (!m) out = hex
    else {
      const v = parseInt(m[1], 16)
      const ch = (x: number) => Math.max(0, Math.min(255, Math.round(k > 1 ? x + (255 - x) * (k - 1) : x * k)))
      out = `#${((ch((v >> 16) & 255) << 16) | (ch((v >> 8) & 255) << 8) | ch(v & 255)).toString(16).padStart(6, '0')}`
    }
    shades.set(key, out)
  }
  return out
}
const TOP = 1.22
const SIDE = 0.78

function quad(ctx: CanvasRenderingContext2D, p: Pt[]) {
  ctx.beginPath()
  p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

/** A face with more blocks than this is painted in bands of colour, ruled into its blocks. */
const BLOCK_BY_BLOCK = 450

/** Part of a face that is one colour: `span` lines of blocks from `line`, each from block `a` up to (not including) `b`. */
export interface Patch {
  line: number
  span: number
  a: number
  b: number
  fill: string
}

/**
 * The colours of a face of `lines` lines of `count` blocks, as patches of one
 * colour. A number's colours come in bands along the way its blocks are
 * counted, so a stretch of a line whose two ends are one colour is taken as
 * all that colour, and the changes are found by halving. Lines that come out
 * the same are one patch.
 */
function patches(lines: number, count: number, fillAt: (line: number, i: number) => string): Patch[] {
  const out: Patch[] = []
  let open: Patch[] = []
  let key = ''
  for (let line = 0; line < lines; line++) {
    const row: Patch[] = []
    const add = (a: number, b: number, fill: string) => {
      const last = row[row.length - 1]
      if (last && last.fill === fill) last.b = b
      else row.push({ line, span: 1, a, b, fill })
    }
    // (Both ends are counted in: the middle block is added by both halves, and joins up.)
    const split = (a: number, b: number, fa: string, fb: string) => {
      if (fa === fb) return add(a, b + 1, fa)
      if (b - a === 1) {
        add(a, b, fa)
        return add(b, b + 1, fb)
      }
      const m = (a + b) >> 1
      const fm = fillAt(line, m)
      split(a, m, fa, fm)
      split(m, b, fm, fb)
    }
    split(0, count - 1, fillAt(line, 0), fillAt(line, count - 1))
    const k = row.map((r) => `${r.a}:${r.b}:${r.fill}`).join(' ')
    if (k === key) for (const r of open) r.span++
    else {
      out.push(...row)
      open = row
      key = k
    }
  }
  return out
}

/** A big chunk's three faces in patches of colour. The front is lines of rows, across; the side, rows, going back; the top, layers, across. */
export interface Faces {
  front: Patch[]
  side: Patch[]
  top: Patch[]
}
const faces = new WeakMap<Painter, Map<string, Faces>>()
export function facesOf(c: Pick<Chunk, 'cols' | 'rows' | 'deep' | 'paint' | 'fine'>): Faces {
  const { cols, rows, deep, paint, fine: q } = c
  let mine = faces.get(paint)
  if (!mine) faces.set(paint, (mine = new Map()))
  const key = `${cols} ${rows} ${deep} ${q}`
  let f = mine.get(key)
  if (!f) {
    f = {
      front: patches(rows, cols, (row, col) => paint(col * q, row * q, 0).fill),
      side: patches(rows, deep, (row, layer) => paint(cols * q - 1, row * q, layer * q).fill),
      top: patches(deep, cols, (layer, col) => paint(col * q, rows * q - 1, layer * q).fill),
    }
    mine.set(key, f)
  }
  return f
}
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
    // A big one: each face in its bands of colour (as the Designer paints a big number), ruled into blocks while they are big enough to see.
    const p = c.paint(0, 0, 0)
    const [fx, fy] = at(x, y, z)
    const f = facesOf(c)
    for (const t of f.top) {
      quad(ctx, top(t.a, t.line, t.b - t.a, t.span))
      ctx.fillStyle = shade(t.fill, TOP)
      ctx.fill()
    }
    for (const t of f.side) {
      quad(ctx, side(t.line, t.a, t.span, t.b - t.a))
      ctx.fillStyle = shade(t.fill, SIDE)
      ctx.fill()
    }
    for (const t of f.front) {
      ctx.fillStyle = t.fill
      ctx.fillRect(fx + t.a, fy + t.line, t.b - t.a, t.span)
    }
    if (px >= 4 && cols + rows + deep <= MOST_LINES) {
      rule(ctx, c, 1)
      ctx.lineWidth = 1.2 / px
      ctx.strokeStyle = `rgba(0,0,0,${Math.min(0.25, (px - 4) / 40)})`
      ctx.stroke()
    }
    // Its own edges, so the three faces read apart at any size (and a pale one, a thousand's white, still shows).
    if (!c.plain) {
      ctx.beginPath()
      for (const q of [top(0, 0, cols, deep), side(0, 0, rows, deep), [at(x, y, z), at(x + cols, y, z), at(x + cols, y + rows, z), at(x, y + rows, z)] as Pt[]]) {
        q.forEach(([qx, qy], i) => (i ? ctx.lineTo(qx, qy) : ctx.moveTo(qx, qy)))
        ctx.closePath()
      }
      ctx.lineWidth = 1.5 / px
      ctx.strokeStyle = p.edge ?? 'rgba(0,0,0,0.35)'
      ctx.stroke()
    }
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

export function features(ctx: CanvasRenderingContext2D, s: State, lookFor: LookFor, alpha = 1, wave = 0) {
  if (alpha <= 0) return
  const value = power(s.n, s.e)
  ctx.save()
  ctx.globalAlpha *= alpha
  drawFeatures(ctx, value.den === 1n ? value.num : 1n, bodyOf(s), [], lookFor(value), wave)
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
  // (Layers too thin to take an edge each: only the front one has its edges.)
  const thin = phase.axis === 'deep' && d.deep * LAYER * px < 4
  for (let i = 0; i <= count; i++) {
    const off = Math.min(i, s)
    chunks.push({ x: phase.axis === 'cols' ? off * d.cols : 0, y: phase.axis === 'rows' ? off * d.rows : 0, z: phase.axis === 'deep' ? off * d.deep : 0, ...d, ...paint, sub: one.n, subShow: sub, plain: thin && i > 0 })
  }
  // Back to front: the layers from the back, and the rest in the order they stand.
  if (phase.axis === 'deep') chunks.reverse()
  for (const c of chunks) drawChunk(ctx, c, px)
  features(ctx, one, lookFor)
}

const WHITE: Paint = { fill: '#ffffff', edge: '#ffffff' }
const whitewash: Painter = () => WHITE

/** A flash of white over a shape (it has just become its new number), `a` strong. */
export function drawFlash(ctx: CanvasRenderingContext2D, s: State, px: number, a: number) {
  if (a <= 0) return
  ctx.save()
  ctx.globalAlpha *= a
  drawChunk(ctx, { ...chunkOf(s, 0), paint: whitewash, fine: 1 }, px)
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

/**
 * Where blocks are drawn in a w × h box (in CSS pixels): how big a block is,
 * and where block 0, 0 is. The frame sits in the middle of the box, below
 * `top` pixels kept clear above it (for the label over the shape).
 */
export function place(n: number, w: number, h: number, top = 0): { px: number; ox: number; oy: number } {
  const f = frameOf(n)
  const px = Math.min(w / (f.x1 - f.x0), (h - top) / (f.y1 - f.y0))
  return { px, ox: w / 2 - ((f.x0 + f.x1) / 2) * px, oy: top + (h - top) / 2 + ((f.y0 + f.y1) / 2) * px }
}

/** Set the canvas so that blocks are drawn there, y up. Returns how big a block is. */
export function fit(ctx: CanvasRenderingContext2D, n: number, w: number, h: number, dpr: number, top = 0): number {
  const { px, ox, oy } = place(n, w, h, top)
  ctx.setTransform(px * dpr, 0, 0, -px * dpr, ox * dpr, oy * dpr)
  return px
}

// --- The label on the shape ---------------------------------------------------------------------------

export interface Spot {
  x: number
  y: number
}

/**
 * Where a shape wears its label (its power and its number, as a Numberblock
 * wears its number): over the middle of its top, clear of its back edge and
 * of a hat. In blocks.
 */
export function crownOf(s: State, hat: boolean): Spot {
  const d = dimsOf(s)
  const back = d.deep * LAYER
  const u = Math.max(1, 0.22 * Math.min(d.cols, d.rows))
  return { x: d.cols / 2 + back / 2, y: d.rows + Math.max(back, hat ? back / 2 + 0.8 * u : 0) }
}

/**
 * Where the label is `t` (0 to 1) of the way through part of a step. It
 * stays on the shape through a zoom, which does not change the number; while
 * copies come or go the number is changing, and there is no label (null).
 */
export function crownIn(phase: Phase, t: number, hat: boolean): Spot | null {
  if (phase.kind !== 'zoom') return null
  const n = phase.from.n
  const [cube, block] = phase.dir === 'out' ? [phase.from, phase.to] : [phase.to, phase.from]
  const u = phase.dir === 'out' ? t : 1 - t
  const size = n ** -u
  // The cube's place and the block's are the same but for how big a hat is on each: from the one to the other as the faces change.
  const [a, b, k] = [crownOf(cube, hat), crownOf(block, hat), smooth(0.45, 0.95, u)]
  return { x: (a.x + (b.x * n - a.x) * k) * size, y: (a.y + (b.y * n - a.y) * k) * size }
}
