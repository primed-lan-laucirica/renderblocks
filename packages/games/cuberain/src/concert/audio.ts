import { numberToClips } from '@renderblocks/kernel'
import { bandCue, beat, reveal } from './sequence'

declare const __CUBE_BAND__: boolean
const band = typeof __CUBE_BAND__ !== 'undefined' && __CUBE_BAND__

const music = '/games/cuberain/music/'
const cues = [[0, 0.58], [0.58, 0.65], [1.23, 1.58]] as const
const prefs = { music: true, voice: true }
export type SoundPrefs = typeof prefs

/** One audio clock per visit. The long score streams, only the small shared word clips
 * and three Foley cues stay decoded. Nothing in the concert interrupts kernel speech. */
export class ConcertAudio {
  private ctx = new AudioContext()
  private song = new Audio()
  private songDeadline = 0
  private level = this.ctx.createGain()
  private sounds = new Map<string, Promise<AudioBuffer>>()
  private turn = this.ctx.createGain()
  private voice = this.ctx.createGain()
  private speakingFrom = 0
  private speakingUntil = 0
  private request = 0
  private options = prefs
  private stopped = false
  private abort = new AbortController()

  constructor() {
    this.ctx.createMediaElementSource(this.song).connect(this.level).connect(this.ctx.destination)
    if (!band) {
      this.song.src = music + 'sky-parade.mp3'
      this.song.loop = true
    }
    this.level.gain.value = 0
    this.turn.connect(this.ctx.destination)
    this.voice.connect(this.ctx.destination)
    void this.load(music + 'sky-cues.mp3').catch(() => {})
  }

  private load(url: string) {
    let task = this.sounds.get(url)
    if (!task) {
      task = fetch(url, { signal: this.abort.signal })
        .then(r => r.arrayBuffer()).then(data => this.ctx.decodeAudioData(data))
      this.sounds.set(url, task)
    }
    return task
  }

  /** Each numbered edit starts its own dance clock. */
  pulse(seconds: number) {
    return (this.song.paused ? seconds : this.song.currentTime) / (band ? 60 / 140 : beat)
  }

  startNumber(n: number) {
    if (!band) return
    this.song.src = '/games/cuberain/band/' + bandCue(n) + '.mp3'
    this.song.load()
    this.songDeadline = this.ctx.currentTime + 14
    this.resume()
  }

  get playingCue() {
    return band && this.options.music && !this.song.paused && !this.song.ended &&
      !this.song.error && this.ctx.currentTime < this.songDeadline
  }

  resume() {
    if (this.stopped || document.hidden) return
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
    if (this.song.src && this.song.paused && !this.song.ended && this.options.music) void this.song.play().catch(() => {})
  }

  suspend() {
    this.song.pause()
    void this.ctx.suspend().catch(() => {})
  }

  configure(options: SoundPrefs) {
    this.options = options
    if (!options.voice) this.cancelVoice()
    if (!options.music) this.song.pause()
    this.turn.gain.value = options.music ? 1 : 0
    this.mix()
  }

  private mix() {
    const now = this.ctx.currentTime
    const gain = this.level.gain
    gain.cancelScheduledValues(now)
    const normal = band ? 0.78 : 0.42
    gain.setTargetAtTime(this.options.music ? normal : 0, now, 0.05)
    if (this.options.music && this.speakingUntil > now) {
      gain.setTargetAtTime(band ? 0.36 : 0.13, Math.max(now, this.speakingFrom - 0.12), 0.04)
      gain.setTargetAtTime(normal, this.speakingUntil, 0.14)
    }
  }

  private cancelVoice() {
    this.request++
    this.voice.disconnect()
    this.voice = this.ctx.createGain()
    this.voice.connect(this.ctx.destination)
    this.speakingUntil = 0
    this.mix()
  }

  get busy() {
    return this.options.voice && this.ctx.state === 'running' && this.speakingUntil > this.ctx.currentTime
  }

  say(value: number, delay = 0, places = 0) {
    this.cancelVoice()
    if (!this.options.voice) return
    const request = this.request
    const due = this.ctx.currentTime + delay
    // Failed or stalled assets can't hold playback indefinitely.
    this.speakingUntil = due + 3
    const words = numberToClips(value, places)
    void Promise.all(words.map(name => this.load('/games/shared/number/' + name + '.mp3')))
      .then(buffers => {
        if (request !== this.request || this.stopped || this.ctx.currentTime > this.speakingUntil) return
        let time = Math.max(this.ctx.currentTime, due)
        this.speakingFrom = time
        for (const buffer of buffers) {
          const word = this.ctx.createBufferSource()
          word.buffer = buffer
          word.connect(this.voice)
          word.start(time)
          time += buffer.duration
        }
        this.speakingUntil = time + 0.22
        this.mix()
      }).catch(() => {
        if (request === this.request) this.cancelVoice()
      })
  }

  /** Schedule all impacts from one origin. A jump disconnects even future cues. */
  playCues(n: number, growing: boolean, shrinking: boolean) {
    this.turn.disconnect()
    this.turn = this.ctx.createGain()
    this.turn.connect(this.ctx.destination)
    this.turn.gain.value = this.options.music ? 1 : 0
    const output = this.turn
    const start = this.ctx.currentTime
    void this.load(music + 'sky-cues.mp3').then(buffer => {
      if (this.stopped || output !== this.turn) return
      const play = (which: number, at: number, volume: number, rate: number) => {
        if (start + at < this.ctx.currentTime - 0.15) return
        const source = this.ctx.createBufferSource()
        source.buffer = buffer
        const amp = this.ctx.createGain()
        amp.gain.value = band ? volume * 0.36 : volume
        source.connect(amp).connect(output)
        source.playbackRate.value = rate
        source.start(start + at, ...cues[which])
      }
      const weight = 1.12 - (n % 10) * 0.034
      play(0, 0, 0.36, weight)
      if (growing || shrinking) {
        play(0, 0.5, 0.38, shrinking ? 1.3 : 0.95)
        play(0, 1, 0.34, shrinking ? 1 : 1.2)
      }
      play(1, reveal - 0.22, 0.52, 1)
      if (n % 10 === 0 || n === 1) play(2, reveal - 0.17, 0.72, 1)
    }).catch(() => {})
  }

  close() {
    this.stopped = true
    this.abort.abort()
    this.request++
    this.song.pause()
    this.song.removeAttribute('src')
    this.song.load()
    void this.ctx.close().catch(() => {})
  }
}
