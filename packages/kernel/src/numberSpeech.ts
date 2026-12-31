/**
 * Speaks a number by stitching pre-generated word clips
 * (`/games/shared/number/*.mp3`, produced by tools/audio/generate.mjs).
 *
 * No API calls at runtime — the app only ever plays local files.
 */

const BASE = '/games/shared/number'

// A game can mix its own offline vocabulary with the selected number voice.
export function speechUrl(name: string, bank = BASE) {
  return (name.startsWith('/games/') ? name : bank + '/' + name) + '.mp3'
}

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen', 'twenty',
]
const TENS: Record<number, string> = {
  2: 'twenty', 3: 'thirty', 4: 'forty', 5: 'fifty',
  6: 'sixty', 7: 'seventy', 8: 'eighty', 9: 'ninety',
}
const SCALES = [
  '', 'thousand', 'million', 'billion', 'trillion',
  'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion',
]

/** Under 1000 -> clip names, e.g. 342 -> three hundred forty two */
function underThousand(n: number): string[] {
  const out: string[] = []
  const h = Math.floor(n / 100)
  const rest = n % 100
  if (h > 0) out.push(ONES[h], 'hundred')
  if (rest > 0) {
    if (rest <= 20) out.push(ONES[rest])
    else {
      out.push(TENS[Math.floor(rest / 10)])
      if (rest % 10) out.push(ONES[rest % 10])
    }
  }
  return out
}

/** 3-digit groups (most significant first) -> clip names; [] beyond the decillions. */
function groupClips(groups: number[]): string[] {
  if (groups.length > SCALES.length) return []
  const out: string[] = []
  groups.forEach((g, i) => {
    if (g === 0) return
    out.push(...underThousand(g))
    const scale = SCALES[groups.length - 1 - i]
    if (scale) out.push(scale)
  })
  return out
}

/**
 * Clip names that read `value` aloud. Returns [] if it can't be spoken.
 * A bigint is read exactly, however long (Base 10's mats pass a quadrillion,
 * where a number starts dropping digits); a number may have decimals, read
 * digit by digit to `places` decimal places (Sneeze² goes down to 0.0001).
 */
export function numberToClips(value: number | bigint, places = 2): string[] {
  if (typeof value === 'bigint') {
    const out = value < 0n ? ['negative'] : []
    let rest = value < 0n ? -value : value
    if (rest === 0n) return ['zero']
    const groups: number[] = []
    while (rest > 0n) {
      groups.unshift(Number(rest % 1000n))
      rest /= 1000n
    }
    const words = groupClips(groups)
    return words.length ? [...out, ...words] : []
  }
  if (!Number.isFinite(value)) return []
  const out: string[] = []
  let n = value
  if (n < 0) {
    out.push('negative')
    n = -n
  }
  const whole = Math.floor(n)
  const frac = n - whole

  if (whole === 0) out.push('zero')
  else {
    // Split into 3-digit groups, most significant first.
    const groups: number[] = []
    let rest = whole
    while (rest > 0) {
      groups.unshift(rest % 1000)
      rest = Math.floor(rest / 1000)
    }
    const words = groupClips(groups)
    if (!words.length) return []
    out.push(...words)
  }

  if (frac > 0) {
    out.push('point')
    // Up to `places` decimal places, digit by digit, without trailing zeros.
    const digits = Math.round(frac * 10 ** places).toString().padStart(places, '0').replace(/0+$/, '')
    for (const d of digits) out.push(ONES[Number(d)])
  }
  return out
}

export const OPERATOR_CLIP: Record<string, string> = {
  '+': 'plus',
  '−': 'minus',
  '-': 'minus',
  '×': 'times',
  '*': 'times',
  '÷': 'dividedBy',
  '/': 'dividedBy',
  '=': 'equals',
}

const cache = new Map<string, HTMLAudioElement>()
function clip(name: string): HTMLAudioElement {
  let a = cache.get(name)
  if (!a) {
    a = new Audio(speechUrl(name))
    a.preload = 'auto'
    cache.set(name, a)
  }
  return a
}

let token = 0

/** Play clips back to back. A new call cancels whatever is still speaking. */
export function playClips(names: string[], volume = 1, onDone?: () => void): void {
  const mine = ++token
  let i = 0
  const next = () => {
    if (mine !== token) return
    if (i >= names.length) {
      onDone?.()
      return
    }
    const a = clip(names[i++])
    a.volume = volume
    a.currentTime = 0
    a.onended = next
    a.onerror = next
    void a.play().catch(() => {
      // Autoplay restrictions before first interaction — skip ahead.
      next()
    })
  }
  next()
}

export function speakNumber(value: number | bigint, volume = 1, places = 4, onDone?: () => void): void {
  playClips(numberToClips(value, places), volume, onDone)
}

const OP_SLUG: Record<string, string> = {
  '+': 'plus',
  '−': 'minus',
  '-': 'minus',
  '×': 'times',
  '*': 'times',
  '÷': 'dividedby',
  '/': 'dividedby',
}

const equationCache = new Map<string, HTMLAudioElement>()
const clipUrlCache = new Map<string, HTMLAudioElement>()
/** The prompt currently reading, so answering can cut it off mid-sentence. */
let speakingEquation: HTMLAudioElement | null = null

/**
 * Play a single pre-generated speech clip by URL (e.g. `/games/shared/vq/how-many-dots.mp3`),
 * canceling any in-flight speech first.
 */
export function speakClip(url: string, volume = 1): void {
  let audio = clipUrlCache.get(url)
  if (!audio) {
    audio = new Audio(url)
    audio.preload = 'auto'
    clipUrlCache.set(url, audio)
  }
  stopSpeech()
  audio.volume = volume
  audio.currentTime = 0
  speakingEquation = audio
  void audio.play().catch(() => {})
}

/**
 * Speak the PROBLEM as one pre-generated utterance ending on "equals" —
 * the cue to solve. Stitched word clips sound robotic for a whole phrase,
 * so these are generated per equation (tools/audio/generate.mjs).
 * The answer is spoken separately, and only as the number.
 */
export function speakEquationPrompt(a: number, op: string, b: number, volume = 1): boolean {
  const slug = OP_SLUG[op]
  if (!slug) return false
  const name = `${a}_${slug}_${b}`
  let audio = equationCache.get(name)
  if (!audio) {
    audio = new Audio(`/games/shared/equations/${name}.mp3`)
    audio.preload = 'auto'
    equationCache.set(name, audio)
  }
  stopSpeech() // cut off anything still reading
  audio.volume = volume
  audio.currentTime = 0
  speakingEquation = audio
  void audio.play().catch(() => {})
  return true
}

/**
 * Speak any arithmetic question ("seven plus five equals", "three times four equals").
 * Uses pre-generated single-utterance equation files for × / ÷ (1..12) and seamlessly
 * stitches number/operator clips for + / − or out-of-range operands.
 */
export function speakMathQuestion(a: number, op: string, b: number, volume = 1): void {
  const isPrebakedMul = (op === '×' || op === '*') && a >= 1 && a <= 12 && b >= 1 && b <= 12
  const isPrebakedDiv =
    (op === '÷' || op === '/') && b >= 1 && b <= 12 && a % b === 0 && a / b >= 1 && a / b <= 12
  if (isPrebakedMul || isPrebakedDiv) {
    speakEquationPrompt(a, op, b, volume)
    return
  }
  const opClip = OPERATOR_CLIP[op]
  if (!opClip) return
  stopSpeech()
  playClips([...numberToClips(a), opClip, ...numberToClips(b), 'equals'], volume)
}

/** e.g. speakEquation(3, '×', 4, 12) -> "three times four equals twelve" */
export function speakEquation(a: number, op: string, b: number, answer: number, volume = 1): void {
  const opClip = OPERATOR_CLIP[op]
  if (!opClip) return speakNumber(answer, volume)
  playClips(
    [...numberToClips(a), opClip, ...numberToClips(b), 'equals', ...numberToClips(answer)],
    volume,
  )
}

/** Stop any in-flight speech — stitched clips and equation prompts alike. */
export function stopSpeech(): void {
  token++
  if (speakingEquation) {
    speakingEquation.pause()
    speakingEquation.currentTime = 0
    speakingEquation = null
  }
}
