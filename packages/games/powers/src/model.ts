import { chunkOf, facesOf, features, type LookFor, type Chunk, type Faces } from './draw'
import { dimsOf, type Phase, type State } from './rules'

type Pen = CanvasRenderingContext2D
type Vec = [number, number]
type Face = keyof Faces
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const mix = (a: number, b: number, t: number) => a + t * (b - a)
const textures = new WeakMap<State, Map<string, HTMLCanvasElement>>()

// Bake the three exposed surfaces once per pose. Large bases use the Designer's
// run-length patches. A 100³ cube never allocates a million tiny meshes.
function texture(s: State, c: Chunk, face: Face, fine: number) {
  let cache = textures.get(s)
  if (!cache) textures.set(s, cache = new Map())
  const key = face + fine
  const ready = cache.get(key)
  if (ready) return ready
  const surface = document.createElement('canvas')
  const across = face === 'side' ? c.deep : c.cols
  const up = face === 'top' ? c.deep : c.rows
  const cols = across * fine, rows = up * fine
  const unit = Math.min(220, Math.ceil(540 / Math.max(rows, cols)))
  surface.width = cols * unit
  surface.height = rows * unit
  const g = surface.getContext('2d')!
  const q = c.fine
  if (cols * rows > 2100 && fine === 1) {
    for (const patch of facesOf(c)[face]) {
      g.fillStyle = patch.fill
      g.fillRect(patch.a * unit, patch.line * unit, (patch.b - patch.a) * unit, patch.span * unit)
    }
  } else {
    const bevel = Math.max(1, unit * .064)
    const gloss = g.createLinearGradient(0, 0, unit * .18, unit)
    gloss.addColorStop(0, '#10083445')
    gloss.addColorStop(.16, '#38195b18')
    gloss.addColorStop(.45, '#ffffff03')
    gloss.addColorStop(.92, '#ffffff36')
    gloss.addColorStop(1, '#ffffffa6')
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const u = i * q / fine, v = j * q / fine
      const p = face === 'front' ? c.paint(u, v, 0) :
        face === 'top' ? c.paint(u, c.rows * q - 1, v) : c.paint(c.cols * q - 1, v, u)
      g.save()
      g.translate(i * unit, j * unit)
      g.fillStyle = p.fill
      g.fillRect(0, 0, unit, unit)
      if (unit > 9) {
        g.fillStyle = '#10082d50'
        g.fillRect(0, 0, unit, unit)
        g.beginPath()
        g.roundRect(bevel * .4, bevel * .36, unit - bevel * .8, unit - bevel * .72, bevel * 1.75)
        g.fillStyle = p.fill
        g.fill()
        g.fillStyle = gloss
        g.fill()
        g.strokeStyle = p.edge ?? '#25134577'
        g.lineWidth = p.edge ? bevel : bevel * .45
        g.stroke()
        g.beginPath()
        g.moveTo(.13 * unit, .72 * unit)
        g.quadraticCurveTo(.09 * unit, .9 * unit, .21 * unit, .9 * unit)
        g.lineTo(.51 * unit, .9 * unit)
        g.lineCap = 'round'
        g.strokeStyle = '#ffffff6e'
        g.lineWidth = bevel * .55
        g.stroke()
      }
      g.restore()
    }
  }
  for (const per of [1, fine]) {
    if (per === 1 && fine === 1 && unit > 9) break
    g.strokeStyle = per === 1 ? '#130d47a6' : '#17113342'
    g.lineWidth = per === 1 ? Math.min(4, unit * fine * .12) : .8
    g.beginPath()
    for (let j = 0; j <= up * per; j++) {
      const y = j * unit * fine / per
      g.moveTo(0, y)
      g.lineTo(surface.width, y)
    }
    for (let i = 0; i <= across * per; i++) {
      const x = i * unit * fine / per
      g.moveTo(x, 0)
      g.lineTo(x, surface.height)
    }
    g.stroke()
    if (fine === 1) break
  }
  cache.set(key, surface)
  return surface
}

// Continuous camera framing, even at high bases where a single unit would
// otherwise be only a pixel. Growth and division share the identical path.
export function composition(s: State, phase: Phase | undefined, t: number) {
  const growing = phase?.kind === 'grow'
  const zoom = phase?.kind === 'zoom'
  const one = !phase ? s : zoom ? (phase.dir === 'out' ? phase.from : phase.to) : growing ? phase.from : phase.to
  const block = zoom ? (phase.dir === 'out' ? phase.to : phase.from) : one
  const u = zoom ? (phase.dir === 'out' ? t : 1 - t) : 0
  const axis = phase && !zoom ? phase.axis : undefined
  const travel = axis ? (growing ? t : 1 - t) * (s.n - 1) : 0
  const whole = Math.floor(travel)
  const p = travel - whole
  const flight = p * p * (3 - 2 * p)
  const stride = whole + flight
  const d = dimsOf(one)
  const width = d.cols + (axis === 'cols' ? stride : 0)
  const height = d.rows + (axis === 'rows' ? stride : 0)
  const depth = d.deep + (axis === 'deep' ? stride : 0)
  return { one, block, u, axis, d, width, height, depth, stride, flight }
}

export function model(g: Pen, s: State, lookFor: LookFor, phase: Phase | undefined, t: number,
  w: number, h: number, foot: number, landing: number) {
  const { one, block, u, axis, d, width, height, depth, stride, flight } = composition(s, phase, t)
  const arc = Math.sin(t * Math.PI)
  const yaw = .36 + (axis === 'deep' ? .39 : phase?.kind === 'zoom' ? .54 : .07) * arc
  const pitch = .27 + arc * (axis === 'deep' ? .15 : .07)
  const x: Vec = [Math.cos(yaw), Math.sin(yaw) * Math.sin(pitch)]
  const y: Vec = [0, -Math.cos(pitch)]
  const z: Vec = [Math.sin(yaw), -Math.cos(yaw) * Math.sin(pitch)]
  const size = (a: number, b: number, c: number) => {
    const limb = Math.max(1, Math.min(a, b) * .22)
    const vertical = b + c * .31 + a * .11 + .87 * limb
    return Math.min(h / Math.max(3.35, vertical), w / (a + c * .44 + 2.38 * limb))
  }
  const expand = phase?.kind === 'zoom'
  const scale = expand ? size(s.n, s.n, s.n) * (size(1, 1, 1) / (s.n * size(s.n, s.n, s.n))) ** u : size(width, height, depth)
  const limb = Math.max(1, Math.min(width, height) * .22)
  const bounce = Math.sin(Math.PI * landing) * landing
  const base = foot - (.58 * mix(limb, s.n, u) + x[1] * width) * scale - bounce * h * .065
  const left = w / 2 - (width * x[0] + depth * z[0]) * scale / 2
  const point = (a: number, b: number, c: number): Vec =>
    [left + scale * (x[0] * a + z[0] * c), base + scale * (x[1] * a + y[1] * b + z[1] * c)]
  function surface(origin: Vec, right: Vec, up: Vec, a: number, b: number, face: Face, pose: State, glow: number) {
    const chunk = chunkOf(pose)
    const span = Math.max(chunk.cols, chunk.rows, chunk.deep)
    const detail = span * chunk.fine <= 100 && (span === 1 || scale / chunk.fine >= 2) ? chunk.fine : 1
    const image = texture(pose, chunk, face, detail)
    const aw = a * scale, bh = b * scale
    g.save()
    g.transform(...right, ...up, ...origin)
    g.drawImage(image, 0, 0, aw, bh)
    if (face !== 'front') {
      g.fillStyle = face === 'side' ? '#20104954' : '#fff9cd38'
      g.fillRect(0, 0, aw, bh)
    }
    const r = Math.min(aw * .1, bh * .1, 5)
    g.lineJoin = 'round'
    g.lineWidth = Math.min(2.3, scale * .065)
    g.strokeStyle = '#1d144b9e'
    g.strokeRect(0, 0, aw, bh)
    if (glow > 0) {
      g.globalAlpha *= glow
      g.strokeStyle = '#fffed6'
      g.lineWidth = Math.min(5, scale * .15)
      g.beginPath()
      g.roundRect(0, 0, aw, bh, r)
      g.stroke()
    }
    g.restore()
  }
  function box(i: number) {
    const active = i > stride
    const offset = active ? stride : i
    const lift = active ? Math.sin(flight * Math.PI) * Math.min(d.rows * .18, .5) : 0
    const a = axis === 'cols' ? offset : axis === 'rows' ? lift : 0
    const b = axis === 'rows' ? offset : lift
    const c = axis === 'deep' ? offset : 0
    const shine = active ? Math.sin(Math.PI * flight) : landing
    // Interior faces cannot be seen from the positive camera octant.
    if (axis !== 'rows' || i >= Math.floor(stride)) surface(point(a, b + d.rows, c), x, z, d.cols, d.deep, 'top', one, shine)
    if (axis !== 'cols' || i >= Math.floor(stride)) surface(point(a + d.cols, b, c), z, y, d.deep, d.rows, 'side', one, shine)
    if (axis !== 'deep' || i === 0 || active) surface(point(a, b, c), x, y, d.cols, d.rows, 'front', one, shine)
  }
  const last = Math.ceil(stride)
  if (axis === 'deep') for (let i = last; i >= 0; i--) box(i)
  else for (let i = 0; i <= last; i++) box(i)
  // Blend back to the coarser unit on a zoom. Its markings are the
  // outgoing cube's own cells, so the handoff cannot change the count.
  if (expand && u > .55) {
    g.save()
    g.globalAlpha = clamp((u - .55) / .45)
    const n = s.n
    surface(point(0, n, 0), x, z, n, n, 'top', block, 0)
    surface(point(n, 0, 0), z, y, n, n, 'side', block, 0)
    surface(point(0, 0, 0), x, y, n, n, 'front', block, 0)
    g.restore()
  }
  g.save()
  g.transform(...x, ...y, left, base)
  g.scale(scale, scale)
  features(g, one, lookFor, clamp(1 - u * 2), bounce)
  if (expand) {
    g.scale(s.n, s.n)
    features(g, block, lookFor, clamp(2 * u - 1), 0)
  }
  g.restore()

  // At 100×1 the column can be only two pixels wide. A second view of the
  // same top three blocks keeps the face and individual seams legible.
  if (!phase && width === 1 && height >= 14 && scale < 23) {
    const radius = Math.min(w * .15, h * .25, 96)
    const [tx, ty] = point(1, height - 1.5, 0)
    const cx = w / 2 + Math.min(w * .28, radius * 1.87)
    const cy = ty + radius * .96
    g.save()
    g.beginPath()
    g.moveTo(tx, ty)
    g.lineTo(cx, cy)
    g.strokeStyle = '#fff'
    g.lineWidth = 2
    g.stroke()
    g.beginPath()
    g.arc(cx, cy, radius, 0, 2 * Math.PI)
    g.fillStyle = '#191941ee'
    g.fill()
    g.lineWidth = 4
    g.strokeStyle = '#9effff'
    g.stroke()
    g.clip()
    const magnify = radius * .53
    g.translate(cx, cy)
    g.scale(magnify / scale, magnify / scale)
    const origin: Vec = [-(x[0] + z[0]) * scale / 2, (height - 1.36) * scale * -y[1]]
    const top: Vec = [origin[0], origin[1] + height * scale * y[1]]
    const side: Vec = [origin[0] + x[0] * scale, origin[1] + x[1] * scale]
    surface(top, x, z, 1, 1, 'top', s, 0)
    surface(side, z, y, 1, height, 'side', s, 0)
    surface(origin, x, y, 1, height, 'front', s, 0)
    g.transform(...x, ...y, ...origin)
    g.scale(scale, scale)
    features(g, s, lookFor)
    g.restore()
  }
  return point(0, height, depth)[1]
}
