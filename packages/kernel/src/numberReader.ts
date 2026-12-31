import { numberToClips, speechUrl } from './numberSpeech'
import { createNamespacedStorage } from './services/storage'

export type NumberVoice = 'classic' | 'quick'
const shared = createNamespacedStorage('shared')
let sessionVoice: NumberVoice | undefined

export function numberVoice(): NumberVoice {
  if (sessionVoice) return sessionVoice
  try {
    return shared.get('numberVoice') === 'classic' ? 'classic' : 'quick'
  } catch {
    return 'quick'
  }
}

export function setNumberVoice(voice: NumberVoice) {
  try {
    shared.set('numberVoice', voice)
    sessionVoice = undefined
  } catch {
    sessionVoice = voice
  }
}

// Whole takes share a key by value. For instance, 64 is both 8² and 4³.
const recorded = new Set<bigint>()
for (let n = 1n; n <= 100n; n++) {
  recorded.add(n * n)
  recorded.add(n * n * n)
}
for (let e = 10n; e <= 36n; e++) recorded.add(2n ** e)

// Keys are decimal digits, including every zero after the point. Never
// infer one of these from a rounded, repeating or truncated display.
const decimals = new Set(['5', '25', '125', '0625', '03125', '015625', '0078125', '00390625', '001953125',
  '1', '01', '001', '0001'])

export function decimalReading(text: string, voice: NumberVoice = 'quick') {
  const [whole, digits] = text.split('.')
  if (voice === 'quick' && whole === '0' && decimals.has(digits)) return ['d' + digits]
  return [...numberToClips(BigInt(whole.replace(/,/g, ''))), 'point',
    ...[...digits.replace('…', '')].flatMap(d => numberToClips(BigInt(d)))]
}

export function reading(value: number | bigint, places = 0, voice: NumberVoice = 'quick'): string[] {
  if (voice === 'quick' && (typeof value === 'bigint' || Number.isSafeInteger(value))) {
    if (recorded.has(BigInt(value))) return ['n' + value]
  }
  if (typeof value === 'number' && value > 0 && value < 1 && places > 0) {
    return decimalReading(value.toFixed(places).replace(/0+$/, ''), voice)
  }
  return numberToClips(value, places)
}

const pause = new Set(['thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion',
  'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion', 'plus', 'minus', 'times', 'dividedBy', 'equals'])

/** A single offline utterance at a time, independent of the music/effects bus.
 * Loading an old phrase must never interrupt a newer answer or queue stale words. */
export class NumberReader {
  readonly voice: NumberVoice
  private ctx: AudioContext
  private cache = new Map<string, Promise<AudioBuffer>>()
  private active = new Set<AudioBufferSourceNode>()
  private generation = 0
  private abort = new AbortController()
  from = 0
  until = 0

  constructor(ctx: AudioContext, voice = numberVoice()) {
    this.voice = voice
    this.ctx = ctx
  }

  private load(name: string) {
    const found = this.cache.get(name)
    if (found) return found
    const bank = this.voice === 'classic' ? 'number' : 'quick'
    const task = fetch(speechUrl(name, '/games/shared/' + bank), { signal: this.abort.signal })
      .then(response => {
        if (!response.ok) throw new Error('Missing spoken clip ' + name)
        return response.arrayBuffer()
      })
      .then(bytes => this.ctx.decodeAudioData(bytes))
    // A long concert should not retain every decoded square and cube.
    if (this.cache.size >= 28) this.cache.delete(this.cache.keys().next().value!)
    this.cache.set(name, task)
    return task
  }

  stop() {
    this.generation++
    for (const node of this.active) {
      node.stop()
      node.disconnect()
    }
    this.active.clear()
    this.until = 0
  }

  speak(words: string[], delay = 0, changed?: () => void) {
    this.stop()
    if (this.abort.signal.aborted || !words.length) return
    const request = this.generation
    const due = this.ctx.currentTime + delay
    this.from = due
    this.until = due + 3
    void Promise.all(words.map(name => this.load(name))).then(buffers => {
      if (request !== this.generation || this.ctx.currentTime > this.until) return
      let t = Math.max(this.ctx.currentTime, due)
      this.from = t
      for (const [i, buffer] of buffers.entries()) {
        const node = this.ctx.createBufferSource()
        node.buffer = buffer
        node.connect(this.ctx.destination)
        this.active.add(node)
        node.onended = () => this.active.delete(node)
        node.start(t)
        t += buffer.duration
        if (pause.has(words[i])) t += .055
      }
      this.until = t + .12
      changed?.()
    }).catch(() => {
      if (request !== this.generation) return
      this.stop()
      this.cache.clear()
      changed?.()
    })
  }

  close() {
    this.stop()
    this.abort.abort()
    this.cache.clear()
  }
}
