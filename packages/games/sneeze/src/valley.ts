type G = CanvasRenderingContext2D
const tau = Math.PI * 2
const clamp = (x: number) => Math.min(1, Math.max(0, x))
function oval(g: G, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, tau)
  g.fillStyle = fill
  g.fill()
}

function sparkle(g: G, x: number, y: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.moveTo(x, y - r)
  g.quadraticCurveTo(x, y, x + r * .74, y)
  g.quadraticCurveTo(x, y, x, y + r)
  g.quadraticCurveTo(x, y, x - r * .74, y)
  g.quadraticCurveTo(x, y, x, y - r)
  g.fill()
}

export function shadow(g: G, x: number, y: number, width: number, air: number) {
  if (width < 6 || y > g.canvas.height) return
  const r = Math.min(width, 600) * .62
  g.save()
  g.globalAlpha = .9 - .63 * clamp(air / width)
  oval(g, x, y + 2, r, r * .11, '#6d387633')
  oval(g, x, y + 1, r * .74, r * .08, '#7b374633')
  g.restore()
}

/** Local particle motion follows the split point in world space while the camera tracks the flight. */
export function gust(g: G, x: number, y: number, size: number, age: number, inhale: boolean, join: boolean) {
  if (!inhale && (age < 0 || age > .81)) return
  const r = Math.min(320, Math.max(44, size))
  const u = clamp(age / .81)
  g.save()
  g.translate(x, y)
  g.lineCap = 'round'
  if (!inhale) {
    g.globalAlpha = (1 - u) ** 2
    g.lineWidth = 2 + 7 * (1 - u)
    g.strokeStyle = join ? '#fff77e' : '#fff'
    g.beginPath()
    g.arc(0, 0, r * (.34 + Math.sqrt(u)), 0, tau)
    g.stroke()
  }
  for (let i = 0; i < (inhale ? 14 : 32); i++) {
    const a = i * 2.4 + (inhale ? age * 1.9 : u * .22)
    const f = inhale ? 1 - (age * 1.65 + i * .374) % 1 : 1 - (1 - u) ** 3
    const dist = r * (.39 + f * (.48 + (i % 5) * .126))
    const dx = Math.cos(a) * dist
    const dy = Math.sin(a) * dist + (inhale ? 0 : u * u * r * .46)
    const color = ['#fff','#ffdf46','#fff','#75ffff','#ff90ae'][i % 5]
    g.globalAlpha = inhale ? Math.sin(f * Math.PI) : 1 - u * u
    if (i % 3 === 0 || inhale) {
      g.strokeStyle = inhale ? '#ffffff' : color
      g.lineWidth = 1.7 + r * .009
      g.beginPath()
      g.moveTo(dx, dy)
      g.quadraticCurveTo(dx + dy * .09, dy - dx * .09, dx * 1.19 + dy * .13, dy * 1.19 - dx * .13)
      g.stroke()
    } else sparkle(g, dx, dy, (4 + r * .027) * (1 - u), color)
  }
  g.restore()
}
