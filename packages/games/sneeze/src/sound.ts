import { NumberReader, playClips, stopSpeech } from '@renderblocks/kernel'

declare const __CUBE_BAND__: boolean
const band = typeof __CUBE_BAND__ !== 'undefined' && __CUBE_BAND__
let bus: GainNode | null = null
let score: HTMLAudioElement | null = null
let level: GainNode | null = null
let narrator: NumberReader | null = null
let cue = 0
let enabled = true

let ctx: AudioContext | null = null
const buffers = new Map<string, AudioBuffer>()
const loading = new Map<string, Promise<void>>()
let windupNode: AudioBufferSourceNode | null = null

const FILES = {
  flight: '/games/shared/sfx/whoosh.mp3',
  lock: '/games/magcubes/sfx/click2.mp3',
  land: '/games/magcubes/sfx/click3.mp3',
  windup1: '/games/sneeze/sfx/windup1.mp3',
  windup2: '/games/sneeze/sfx/windup2.mp3',
  choo1: '/games/sneeze/sfx/choo1.mp3',
  choo2: '/games/sneeze/sfx/choo2.mp3',
  choo3: '/games/sneeze/sfx/choo3.mp3',
  sniff1: '/games/sneeze/sfx/sniff1.mp3',
  sniff2: '/games/sneeze/sfx/sniff2.mp3',
  correct: '/games/shared/sfx/correct.mp3',
  wrong: '/games/shared/sfx/wrong.mp3',
  squarepower: '/games/sneeze/voice/squarepower.mp3',
} as const
type Name = keyof typeof FILES

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      bus = ctx.createGain()
      bus.gain.value = enabled ? 1 : 0
      bus.connect(ctx.destination)
      level = ctx.createGain()
      level.connect(bus)
      score = new Audio()
      ctx.createMediaElementSource(score).connect(level)
    }
    if (ctx.state === 'suspended' && !document.hidden) void ctx.resume().catch(() => {})
    return ctx
  } catch {
    return null
  }
}

/** Load every clip (on the first touch, when sound is allowed). */
export function wake() {
  if (!enabled) return
  const a = audio()
  if (!a) return
  for (const [name, url] of Object.entries(FILES)) {
    if (loading.has(name)) continue
    loading.set(
      name,
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => a.decodeAudioData(b))
        .then((buf) => void buffers.set(name, buf))
        .catch(() => {}),
    )
  }
}

export function setEffects(on: boolean) {
  enabled = on
  if (bus) bus.gain.value = on ? 1 : 0
  if (!on) score?.pause()
}

export function silence() {
  narrator?.close()
  narrator = null
  stopSpeech()
  score?.pause()
  windupNode = null
  for (const src of sources) src.stop()
  sources.clear()
  cue = 0
}

const sources = new Set<AudioBufferSourceNode>()

function mix() {
  if (!ctx || !level) return
  const now = ctx.currentTime
  const gain = level.gain
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(narrator && narrator.until > now ? .06 : .24, now, .05)
  gain.setTargetAtTime(0, now + 2.4, .38)
}

export function say(words: string[]) {
  const a = audio()
  if (!a) return playClips(words)
  narrator ??= new NumberReader(a)
  narrator.speak(words, 0, mix)
  mix()
}

// Start the musical cue with the inhale. Only the private build loads the local recordings.
function soundtrack() {
  if (!score || !enabled || document.hidden) return
  if (band) score.src = '/games/cuberain/band/' + (1 + cue % 30) + '.mp3'
  else {
    if (!score.src) score.src = '/games/cuberain/music/sky-parade.mp3'
    score.currentTime = (cue % 30) * 2
  }
  cue++
  mix()
  void score.play().catch(() => {})
}

export function burst() {
  play('flight', 1.22, .34)
  mix()
}

/** Deeper for bigger numbers: 4 sneezes high, ten billion low. */
export const pitchFor = (n: bigint) => Math.max(0.72, Math.min(1.3, 1.3 - 0.06 * Math.log10(Number(n))))

function play(name: Name, rate = 1, volume = 1): AudioBufferSourceNode | null {
  if (!enabled || document.hidden) return null
  const a = audio()
  const buf = buffers.get(name)
  if (!a || !buf) return null
  const src = a.createBufferSource()
  src.buffer = buf
  src.playbackRate.value = rate
  const gain = a.createGain()
  gain.gain.value = volume
  src.connect(gain).connect(bus!)
  sources.add(src)
  src.onended = () => sources.delete(src)
  src.start()
  return src
}

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]

/** "Ah… ah…": the build-up (cut short by the sneeze). */
export function windup(n: bigint) {
  soundtrack()
  windupNode?.stop()
  windupNode = play(pick(['windup1', 'windup2'] as const), pitchFor(n), 0.9)
}

/** When each AH-CHOO's CHOO comes (s into the clip), measured from the clips: the moment the square flies. */
const BURST = { choo1: 0.45, choo2: 0.4, choo3: 0.22 } as const

/** AH-CHOO! Returns how long until the CHOO (s), for the sneeze to land on it. */
export function choo(n: bigint): number {
  try {
    windupNode?.stop()
  } catch {
    /* already ended */
  }
  windupNode = null
  const name = pick(['choo1', 'choo2', 'choo3'] as const)
  const rate = pitchFor(n)
  return play(name, rate) ? BURST[name] / rate : 0.3
}

/** An unsneeze: the square is sniffed back in. */
export function sniff(n: bigint) {
  play('flight', .84, .28)
  play(pick(['sniff1', 'sniff2'] as const), pitchFor(n), 0.9)
}

/** The ring closing up round it: a soft pop, lower the bigger (0–1). */
export function pop(big: number) {
  play('lock', 1.45 - .47 * big, .67)
  mix()
}

/** "Square power!" (the chorus voice), now and then. */
export function squarePower() {
  if (!ctx || !narrator || narrator.until < ctx.currentTime) play('squarepower', 1, .74)
}

export function correct() {
  play('correct', 1, 0.7)
}

/** A wrong guess: the suite's "not that one". */
export function wrong() {
  play('wrong', 1, 0.7)
}

// One impact for a simultaneous landing, even when a large shape breaks into many pieces.
let lastHit = -1
export function thud(strength: number, big: number) {
  if (!ctx || ctx.currentTime - lastHit < .075) return
  lastHit = ctx.currentTime
  play('land', 1.14 - big * .43, .16 + .44 * strength)
}
