/** The concert uses a side length as its cursor. No sampling, decks or array of a trillion blocks. */
export const LIMIT = 10_000
export const beat = 0.5
export const reveal = 1.5
export const bandCue = (side: number) => (side - 1) % 30 + 1
export const label = (value: number) => value.toLocaleString('en-US')
export const sideOf = (value: number) => Number.isFinite(value) ? Math.min(LIMIT, Math.max(1, Math.round(value))) : 1

export function chapter(side: number) {
  const start = Math.floor((side - 1) / 10) * 10 + 1
  return { start, end: start + 9, world: Math.floor((start - 1) / 10) % 4 }
}

export function duration(n: number) {
  // 3, 4, 5 or 6 bars of 4/4. Give the milestones their own curtain call.
  return n % 1000 === 0 ? 12 : n % 100 === 0 ? 10 : n % 10 === 0 ? 8 : 6
}

// Let the answer land before accepting a queued tap. Direct arrow buttons
// always respond immediately, including during the spoken number.
export function advance(t: Turn, seconds: number, speaking: boolean) {
  if (speaking || seconds < reveal + beat) return null
  if (t.queued) return 'ready'
  if (t.auto && seconds >= duration(t.n)) return 'elapsed'
  return null
}

/** Seven disjoint pieces around the small cube. Bits 0, 1, 2 select x, y, z.
 * The intersection pieces land last, so the viewer sees three faces, three edges, one corner. */
export const shell = [1, 2, 4, 3, 5, 6, 7].map(mask => ({
  x: mask & 1, y: (mask >> 1) & 1, z: (mask >> 2) & 1,
}))

export interface Turn {
  from: number
  n: number
  auto: boolean
  queued: boolean
  ended: boolean
  announce: boolean
  serial: number
}
export function start(n: number, auto = true): Turn {
  return { from: sideOf(n), n: sideOf(n), auto, queued: false, ended: false, announce: true, serial: 0 }
}

export type Action =
  | { type: 'jump'; n: number }
  | { type: 'toggle' | 'back' | 'next' | 'queue' | 'rebuild' | 'replay' | 'ready' | 'elapsed' }

export function reduce(t: Turn, action: Action): Turn {
  const land = (n: number, from: number) => ({ ...start(n, t.auto), from, serial: t.serial + 1 })
  switch (action.type) {
    case 'jump': return land(action.n, sideOf(action.n))
    case 'rebuild':
    case 'replay':
      return { ...land(t.n, Math.max(1, t.n - 1)), announce: action.type === 'replay' }
    case 'toggle':
      if (!t.auto && t.n === LIMIT) return { ...land(1, 1), auto: true }
      return { ...t, auto: !t.auto, queued: false }
    case 'queue': return t.queued ? t : { ...t, queued: true }
    case 'back': return t.n > 1 ? land(t.n - 1, t.n) : t
    case 'ready': if (!t.queued) return t; break
    case 'elapsed': if (!t.auto) return t; break
    case 'next': break
  }
  if (t.n === LIMIT) return action.type === 'elapsed' ? { ...t, auto: false, queued: false, ended: true } : land(1, 1)
  return land(t.n + 1, t.n)
}
