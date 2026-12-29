/** One-based playback position, independent of the mathematical index. */
export const LIMIT = 10_000
export const beat = 0.5
export const reveal = 1.5
export const bandCue = (side: number) => (side - 1) % 30 + 1
export const label = (value: number) => value.toLocaleString('en-US')
export const sideOf = (value: number, limit = LIMIT, first = 1) => Number.isFinite(value) ? Math.min(limit, Math.max(first, Math.round(value))) : first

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
  first: number
  limit: number
  from: number
  n: number
  auto: boolean
  queued: boolean
  ended: boolean
  announce: boolean
  serial: number
}
export function start(n: number, auto = true, limit = LIMIT, first = 1): Turn {
  const at = sideOf(n, limit, first)
  return { first, limit, from: at, n: at, auto, queued: false, ended: false, announce: true, serial: 0 }
}

export type Action =
  | { type: 'jump'; n: number; limit?: number; first?: number }
  | { type: 'toggle' | 'back' | 'next' | 'queue' | 'rebuild' | 'replay' | 'ready' | 'elapsed' }

export function reduce(t: Turn, action: Action): Turn {
  const land = (n: number, from: number) => ({ ...start(n, t.auto, t.limit, t.first), from, serial: t.serial + 1 })
  switch (action.type) {
    case 'jump': return action.limit === undefined ? land(action.n, sideOf(action.n, t.limit, t.first)) :
      { ...start(action.n, t.auto, action.limit, action.first ?? 1), serial: t.serial + 1 }
    case 'rebuild':
    case 'replay':
      return { ...land(t.n, Math.max(1, t.n - 1)), announce: action.type === 'replay' }
    case 'toggle':
      if (!t.auto && t.n === t.limit) return { ...land(t.first, t.first), auto: true }
      return { ...t, auto: !t.auto, queued: false }
    case 'queue': return t.queued ? t : { ...t, queued: true }
    case 'back': return t.n > t.first ? land(t.n - 1, t.n) : t
    case 'ready': if (!t.queued) return t; break
    case 'elapsed': if (!t.auto) return t; break
    case 'next': break
  }
  if (t.n === t.limit) return action.type === 'elapsed' ? { ...t, auto: false, queued: false, ended: true } : land(t.first, t.first)
  return land(t.n + 1, t.n)
}
