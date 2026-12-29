/** Surface detail only. The underlying cell count, outline and physics stay in block coordinates. */
type G = CanvasRenderingContext2D
let tile: HTMLCanvasElement | undefined

function bevel() {
  if (tile) return tile
  tile = document.createElement('canvas')
  tile.width = tile.height = 64
  const b = tile.getContext('2d')!
  const shine = b.createLinearGradient(0, 0, 0, 64)
  shine.addColorStop(0, '#13074477')
  shine.addColorStop(.12, '#16084128')
  shine.addColorStop(.55, '#ffffff00')
  shine.addColorStop(.9, '#ffffff28')
  shine.addColorStop(1, '#ffffffb0')
  b.fillStyle = shine
  b.fillRect(0, 0, 64, 64)
  b.beginPath()
  b.roundRect(2, 2, 60, 60, 7)
  b.lineWidth = 4
  b.strokeStyle = '#25163450'
  b.stroke()
  b.strokeStyle = '#ffffff88'
  b.lineWidth = 2.5
  b.lineCap = 'round'
  b.beginPath()
  b.moveTo(6, 43)
  b.arcTo(6, 58, 21, 58, 6)
  b.lineTo(48, 58)
  b.stroke()
  return tile
}

/** Paint the current path, including cutouts. Pattern cost stays bounded for the largest squares. */
export function glaze(g: G, px: number) {
  if (px < 7) return
  const surface = g.createPattern(bevel(), 'repeat')
  if (!surface) return
  surface.setTransform(new DOMMatrix().scale(1 / 64))
  g.save()
  g.globalAlpha = Math.min(1, (px - 7) / 12)
  g.fillStyle = surface
  g.fill('evenodd')
  g.restore()
}

/** Orthographic edge strips for a square, including the two walls inside the hole. */
export function edges(g: G, side: number, hole: number, px: number, color: string) {
  if (side * px < 20) return
  const depth = Math.min(.34, side * .09, 17 / px, hole ? hole * .18 : Infinity)
  const strip = (x: number, y: number, n: number, vertical: boolean) => {
    const dx = vertical ? 0 : n
    const dy = vertical ? n : 0
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + depth, y + depth)
    g.lineTo(x + dx + depth, y + dy + depth)
    g.lineTo(x + dx, y + dy)
    g.closePath()
    g.fillStyle = color
    g.fill()
    g.fillStyle = vertical ? '#1d0c4d62' : '#ffffff59'
    g.fill()
    g.lineJoin = 'round'
    g.lineWidth = 1.3 / px
    g.strokeStyle = '#271c535e'
    g.stroke()
    if (px < 6 || n > 180) return
    g.beginPath()
    for (let i = 1; i < n; i++) {
      const a = x + (vertical ? 0 : i), b = y + (vertical ? i : 0)
      g.moveTo(a, b)
      g.lineTo(a + depth, b + depth)
    }
    g.stroke()
  }
  g.save()
  strip(0, side, side, false)
  strip(side, 0, side, true)
  if (hole) {
    const edge = (side - hole) / 2
    strip(edge, edge, hole, false)
    strip(edge, edge, hole, true)
  }
  g.restore()
}

export function motion() {
  const landings = new WeakMap<object, number>()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return (piece: object, settled: boolean, t: number, squash: number, since: number) => {
    if (reduced) return 0
    if (!settled) landings.set(piece, Infinity)
    else if (landings.get(piece) === Infinity) landings.set(piece, t)
    const age = t - (landings.get(piece) ?? -1)
    if (squash > 0) return squash + .42 * Math.sin(Math.min(1, since / .75) * Math.PI * 4)
    return age >= 0 && age < .48 ? Math.sin(age * 26) * Math.exp(-age * 8) * .86 : 0
  }
}

/** The outline of the actual departing group, independent of the camera scale. */
export function traceCut(g: G, px: number, t: number) {
  g.save()
  g.fillStyle = '#ffef8644'
  g.fill()
  g.lineJoin = 'round'
  g.lineWidth = 5 / px
  g.strokeStyle = '#4c204dbb'
  g.stroke()
  g.lineWidth = 3 / px
  g.strokeStyle = '#ffe551'
  g.stroke()
  g.strokeStyle = '#fff'
  g.setLineDash([14 / px, 19 / px])
  g.lineDashOffset = -t * 70 / px
  g.stroke()
  g.restore()
}

/** When a block subdivides, sweep the new grid across before its centre comes free. */
export function subdivision(g: G, side: number, divisions: number, px: number, elapsed: number) {
  if (divisions <= 1 || divisions > 100 || px * side / divisions < 2) return
  const reach = side * Math.min(1, Math.max(0, elapsed * 2.6))
  g.save()
  g.beginPath()
  for (let i = 1; i < divisions; i++) {
    const u = side * i / divisions
    g.moveTo(0, u)
    g.lineTo(reach, u)
    g.moveTo(u, side)
    g.lineTo(u, side - reach)
  }
  g.strokeStyle = '#412c7166'
  g.lineWidth = 2.5 / px
  g.stroke()
  g.strokeStyle = '#ffffffbf'
  g.lineWidth = 1 / px
  g.stroke()
  g.restore()
}
