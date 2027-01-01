/** Distant scenery is in screen space. Only the foreground can be landed on. */
type Brush = CanvasRenderingContext2D

/** Keep the same skyline and windows when the camera returns to a street. */
export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function cloud(g: Brush, x: number, y: number, size: number, alpha: number) {
  g.save()
  g.translate(x, y)
  g.scale(size, size)
  g.globalAlpha = alpha
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(-106, 0)
  g.quadraticCurveTo(-104, -12, -81, -12)
  g.bezierCurveTo(-77, -32, -58, -38, -42, -32)
  g.bezierCurveTo(-33, -78, 29, -76, 37, -29)
  g.bezierCurveTo(50, -40, 73, -29, 76, -14)
  g.quadraticCurveTo(103, -14, 110, 0)
  g.bezierCurveTo(63, 6, -45, 8, -106, 0)
  g.fill()
  g.fillStyle = '#daf6ff'
  g.beginPath()
  g.moveTo(-79, 1)
  g.quadraticCurveTo(-38, -2, -26, -15)
  g.quadraticCurveTo(2, -33, 27, -10)
  g.quadraticCurveTo(43, -20, 72, 0)
  g.quadraticCurveTo(22, 7, -79, 1)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,.8)'
  g.beginPath()
  g.ellipse(87, 10, 48, 2, 0, 0, Math.PI * 2)
  g.ellipse(-98, 5, 28, 1.6, 0, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

/** A distant row of silhouettes, then a nearer row with glass and roof details. */
function towers(g: Brush, width: number, h: number, pan: number, near: boolean) {
  const block = near ? 68 : 45
  for (let i = Math.floor(pan / block) - 1; i <= (pan + width) / block; i++) {
    const s = i + (near ? 50.1 : 16.3)
    const x = i * block - pan
    const w = block * (0.68 + hash(s) * 0.48)
    const y = h * (near ? 0.83 - hash(s + 4) * 0.23 : 0.7 - hash(s + 3) * 0.23)
    const style = hash(s + 7)
    g.fillStyle = near ? (style > 0.5 ? '#84c2de' : '#95cce1') : '#b9e2ed'
    g.fillRect(x, y, w, h - y)
    if (style > 0.62) {
      g.fillRect(x + w * 0.14, y - 9, w * 0.72, 10)
      g.fillRect(x + w * 0.3, y - 15, w * 0.4, 8)
      g.fillRect(x + w * 0.46, y - 36, 2, 25)
    } else if (style < 0.33) {
      g.fillRect(x + w * 0.58, y - 8, w * 0.26, 9)
    }
    g.fillStyle = near ? '#448cba3d' : '#8dcadd56'
    g.fillRect(x + w * 0.76, y, w * 0.24, h - y)
    if (!near) continue
    g.fillStyle = '#edffff80'
    g.fillRect(x, y, w, 2)
    if (style > 0.45) {
      for (let j = 7; j < w * 0.72; j += 9) g.fillRect(x + j, y + 7, 3, h - y - 7)
    } else {
      for (let j = 8; j < h - y - 3; j += 13) g.fillRect(x + 5, y + j, w * 0.74 - 9, 4)
    }
  }
}

export function drawSky(g: Brush, w: number, h: number, cameraX: number, drift: number) {
  const unit = Math.max(h / 700, Math.min(w / 800, h / 420))
  const width = w / unit, height = h / unit
  g.save()
  g.scale(unit, unit)
  const sky = g.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#39acf1')
  sky.addColorStop(0.48, '#94e3ff')
  sky.addColorStop(0.82, '#e3f8fa')
  sky.addColorStop(1, '#ffefbb')
  g.fillStyle = sky
  g.fillRect(0, 0, width, height + 1)
  const sx = width * 0.21, sy = Math.max(82, height * 0.225)
  const halo = g.createRadialGradient(sx, sy, 26, sx, sy, 148)
  halo.addColorStop(0, '#fff9bfad')
  halo.addColorStop(1, '#fffbcc00')
  g.fillStyle = halo
  g.fillRect(sx - 149, sy - 149, 298, 298)
  for (const radius of [45, 35, 28]) {
    g.fillStyle = radius === 28 ? '#fff9cf' : '#fffffd45'
    g.beginPath()
    g.arc(sx, sy, radius, 0, Math.PI * 2)
    g.fill()
  }
  for (let row = 0; row < 2; row++) {
    const travel = cameraX * (0.35 + row * 0.36) - drift * (0.34 + row * 0.46)
    const spacing = row ? 375 : 285
    for (let i = Math.floor(travel / spacing) - 1; i < (travel + width) / spacing + 1; i++) {
      const seed = i + row * 31.2
      const x = (i + 0.12 + hash(seed + 1) * 0.5) * spacing - travel
      const y = height * (0.27 + row * 0.25 + hash(seed + 3) * 0.18)
      cloud(g, x, y, (row ? 0.85 : 0.38) + hash(seed + 2) * 0.35, row ? 0.83 : 0.64)
    }
  }
  towers(g, width, height, cameraX * 1.3, false)
  towers(g, width, height, cameraX * 3.1, true)
  const mist = g.createLinearGradient(0, height * 0.58, 0, height)
  mist.addColorStop(0, '#ecffff00')
  mist.addColorStop(1, '#eafaff9c')
  g.fillStyle = mist
  g.fillRect(0, height * 0.58, width, height * 0.42)
  // The treetops move faster than the distant buildings.
  const pan = cameraX * 4.6
  for (let i = Math.floor(pan / 34) - 1; i < (pan + width) / 34 + 1; i++) {
    const x = i * 34 - pan
    g.fillStyle = i % 2 ? '#69b8ad' : '#82c6ae'
    g.beginPath()
    g.ellipse(x, height, 30, 22 + hash(i + 7) * 34, 0, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}
