type G = CanvasRenderingContext2D
const tau = Math.PI * 2
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const worlds = [
  ['#318ee4', '#8ae5ff', '#fff7bd', '#73b9db', '#3fc7ae', '#91da65', '#43ae70'],
  ['#685bc8', '#ffacc1', '#ffec95', '#be7dbc', '#7d7cd4', '#68c5bb', '#44899e'],
  ['#191755', '#544099', '#a5ddff', '#635dac', '#3f529f', '#428cb7', '#305384'],
]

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

function cloud(g: G, x: number, y: number, r: number) {
  for (const dy of [.14, 0]) {
    const c = dy ? '#c1e7ff' : '#fff'
    oval(g, x, y + dy * r, r * 1.85, r * .48, c)
    oval(g, x - .52 * r, y + (dy - .43) * r, r * .85, r * .8, c)
    oval(g, x + .52 * r, y + (dy - .25) * r, r * .72, r * .64, c)
  }
}

function mill(g: G, x: number, y: number, r: number, turn: number) {
  g.save()
  g.translate(x, y)
  g.scale(r, r)
  g.fillStyle = '#fff7da'
  g.beginPath()
  g.moveTo(-.22, 0)
  g.lineTo(.22, 0)
  g.lineTo(.37, 1.13)
  g.lineTo(-.37, 1.13)
  g.fill()
  g.fillStyle = '#ff725c'
  g.beginPath()
  g.moveTo(-.37, .03)
  g.lineTo(0, -.45)
  g.lineTo(.37, .03)
  g.fill()
  g.fillStyle = '#4a599c'
  g.fillRect(-.07, .52, .14, .19)
  g.rotate(turn)
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2)
    g.fillStyle = '#aa5462'
    g.fillRect(-.026, -.93, .052, .94)
    g.fillStyle = '#fff5d6'
    g.fillRect(.023, -.93, .18, .65)
    g.fillStyle = '#fd8c72'
    g.fillRect(.023, -.86, .18, .1)
  }
  oval(g, 0, 0, .12, .12, '#913e64')
  oval(g, 0, 0, .067, .067, '#ffdb68')
  g.restore()
}

/** Fade between day, sunset and moonlight as the unit is subdivided. */
export function valley() {
  let level = 0, last = 0, turn = 0
  const skies: HTMLCanvasElement[] = []
  function scenery(index: number, aspect: number) {
    const width = Math.ceil(Math.min(1600, aspect * 960))
    if (skies[index]?.width === width && skies[index].height === Math.round(width / aspect)) return skies[index]
    const c = document.createElement('canvas')
    c.width = width
    c.height = Math.round(width / aspect)
    const g = c.getContext('2d')!
    const w = c.width, h = c.height, r = Math.min(w, h)
    const palette = worlds[index]
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, palette[0])
    sky.addColorStop(.58, palette[1])
    sky.addColorStop(.95, palette[2])
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    const x = .82 * w, y = .32 * h
    const glow = g.createRadialGradient(x, y, 0, x, y, .4 * r)
    glow.addColorStop(0, '#fffadcb0')
    glow.addColorStop(1, '#fffadc00')
    oval(g, x, y, .4 * r, .4 * r, glow)
    for (let i = 3; i >= 1; i--) oval(g, x, y, r * i * .065, r * i * .065, '#fff9ce30')
    oval(g, x, y, r * .076, r * .076, index === 2 ? '#eaffff' : '#fff4a2')
    oval(g, x, y, r * .063, r * .063, '#fffde9')
    for (let i = 0; i < (index === 2 ? 98 : 24); i++) {
      sparkle(g, (i * .61273 % 1) * w, (i * .3417 % .78) * h, (i % 5 + 2) * r * .0018, '#ffffffa0')
    }
    if (index < 2) {
      g.globalAlpha = .45
      for (let i = 0; i < 7; i++) cloud(g, (i * .37 % 1) * w, (.3 + i * .187 % .44) * h, (.04 + .02 * (i % 3)) * r)
      g.globalAlpha = 1
    }
    for (let i = 0; i < 4; i++) {
      const y0 = h * (.77 + .064 * i)
      const hill = g.createLinearGradient(0, y0 - .09 * h, 0, y0 + .1 * h)
      hill.addColorStop(0, palette[3 + i])
      hill.addColorStop(1, palette[4 + (i % 3)])
      g.fillStyle = hill
      g.beginPath()
      g.moveTo(0, h)
      for (let j = 0; j <= 150; j++) {
        const u = j / 150
        const v = Math.cos((u * 2.4 + i * .67) * Math.PI) * .059 + Math.cos(u * 17 + i) * .023
        g.lineTo(u * w, y0 - v * h)
      }
      g.lineTo(w, h)
      g.fill()
    }
    for (let i = 0; i < 115; i++) {
      const x = i * .623712 % 1 * w, y = h * (.96 + .04 * Math.sin(43 * x))
      const a = .0035 * r * (1 + i % 3)
      oval(g, x, y, a, a, ['#ffe95b','#fffdee','#ff8b74'][i % 3])
    }
    skies[index] = c
    return c
  }
  return (g: G, w: number, h: number, floor: number, t: number, depth: number, gust: number) => {
    if (w <= 0 || h <= 0) return
    const dt = Math.min(.08, Math.max(0, t - last))
    last = t
    depth = Math.min(2, Math.max(0, depth))
    level += Math.sign(depth - level) * Math.min(Math.abs(depth - level), dt * 1.55)
    turn += dt * (.39 + 2.8 * gust)
    const y = Math.max(1, Math.min(h, floor)), r = Math.min(w, y)
    const i = Math.floor(level)
    const aspect = w / h
    g.drawImage(scenery(i, aspect), 0, 0, w, y)
    if (level > i) {
      g.globalAlpha = level - i
      g.drawImage(scenery(i + 1, aspect), 0, 0, w, y)
      g.globalAlpha = 1
    }
    g.globalAlpha = .86
    mill(g, .098 * w, y - .185 * r, .14 * r, turn)
    g.globalAlpha = 1
    for (let j = 0; j < 12; j++) {
      const x = ((j * .618 + .016 * t + .023 * turn) % 1) * w
      sparkle(g, x, y * (.23 + .65 * (j * .72 % 1)) + Math.sin(t + j) * 9, (3 + Math.sin(3 * t + j) * 2), '#ffffd8cc')
    }
    const ground = g.createLinearGradient(0, y, 0, h)
    ground.addColorStop(0, '#ffde8c')
    ground.addColorStop(.22, '#ffeca9')
    ground.addColorStop(1, '#fff7dd')
    g.fillStyle = ground
    g.fillRect(0, y, w, h - y)
    g.fillStyle = '#fcd083'
    for (let x = -w; x < w * 2; x += 76) {
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 3, y)
      g.lineTo(x + 3 + (x - w / 2) * .45, h)
      g.lineTo(x + (x - w / 2) * .45, h)
      g.fill()
    }
    g.fillStyle = '#fff8cc'
    g.fillRect(0, y, w, 5)
  }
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
