// A direct jump gets the same sky as arriving in sequence. Never reset at a chapter boundary.
export function weatherFor(n: number) {
  if (n < 5) return (n - 1) * 10
  if (n <= 10) return 40 + (n - 5) * 10
  return Math.min(100, 90 + n - 10)
}

const fract = (v: number) => v - Math.floor(v)
const random = (v: number) => fract(Math.sin(v * 91.17 + 3) * 43879.7)
const clamp = (x: number) => Math.max(0, Math.min(1, x))

// Branches hold their shape through one strike. Only the cloud around the
// bolt lights up. Keep the centre clear in both phone and tablet orientations.
function lightning(c: CanvasRenderingContext2D, w: number, h: number, seconds: number, amount: number) {
  const phase = (seconds + 4.2) / 5.6
  const strike = Math.floor(phase)
  const t = fract(phase) * 5.6
  if (t > 1.1 || amount <= 0) return
  const sign = strike % 2 ? -1 : 1
  const x = w * (0.5 + sign * (0.27 + random(strike) * 0.14))
  const y = h * (0.08 + random(strike + 1) * 0.13)
  const length = h * (0.25 + random(strike + 2) * 0.25)
  const strength = amount * Math.sin(Math.PI * Math.pow(t / 1.1, 0.55)) ** 2
  c.save()
  c.globalAlpha = strength
  c.translate(x, y)
  const r = Math.min(w * 0.38, h * 0.37)
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, r)
  glow.addColorStop(0, '#dceaffb8')
  glow.addColorStop(0.36, '#b396ff65')
  glow.addColorStop(1, '#8d6bff00')
  c.fillStyle = glow
  c.fillRect(-r, -r, 2 * r, 2 * r)
  c.beginPath()
  c.moveTo(0, 0)
  let dx = 0
  const spread = Math.min(w * 0.08, length * 0.23)
  for (let i = 1; i <= 24; i++) {
    const dy = length * i / 24
    const seed = strike * 100 + i
    dx += spread * (random(seed) - 0.5) * 0.55
    c.lineTo(dx, dy)
    if (i % 7 === 3) {
      const branch = spread * (i % 2 ? -1 : 1)
      c.lineTo(dx + branch * 0.4, dy + length * 0.07)
      c.lineTo(dx + branch * 0.6, dy + length * 0.06)
      c.lineTo(dx + branch, dy + length * 0.15)
      c.moveTo(dx, dy)
    }
  }
  c.lineJoin = 'round'
  c.lineWidth = 5
  c.strokeStyle = '#a791ff63'
  c.stroke()
  c.lineWidth = 1.4
  c.strokeStyle = '#e7faff'
  c.stroke()
  c.restore()
}

export function weatherLayer(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  let last = -1
  let level = 0
  let fall = 0
  let drift = 0
  return (seconds: number, target: number, manual: boolean) => {
    const dt = Math.max(0, seconds - last)
    const prior = level
    level = manual || last < 0 ? target : level + (target - level) * (1 - Math.exp(-dt * 3))
    last = seconds
    const rain = clamp((level - 32) / 68)
    if (!rain && prior <= 32) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    c.clearRect(0, 0, w, h)
    if (!rain) return
    lightning(c, w, h, seconds, clamp((level - 63) / 19))
    const wind = rain * (0.28 + 0.14 * Math.sin(seconds * 1.8))
    fall += dt * (0.6 + rain * 0.6)
    drift += dt * wind * h / w
    c.lineCap = 'round'
    c.strokeStyle = '#c3ebff'
    for (let layer = 0; layer < 3; layer++) {
      const speed = 0.65 + layer * 0.34
      const count = Math.min(146, Math.ceil((w * h / 9500 + 19) * rain))
      c.globalAlpha = (0.18 + 0.09 * layer) * Math.min(1, rain * 3)
      c.lineWidth = 0.65 + layer * 0.36
      c.beginPath()
      for (let i = 0; i < count; i++) {
        const seed = i + 169 * layer
        const l = (7 + layer * 5) * (1 + 0.4 * Math.sin(seed))
        const x = fract(seed * 0.75488 - drift * speed) * w
        const y = fract(seed * 0.56984 + fall * speed) * (h + 25) - 25
        c.moveTo(x, y)
        c.lineTo(x - l * wind, y + l)
      }
      c.stroke()
    }
    c.globalAlpha = 1
  }
}
