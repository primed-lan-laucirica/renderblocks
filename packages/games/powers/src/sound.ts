import { NumberReader } from '@renderblocks/kernel'
import { formOf, type Phase, type State } from './rules'

declare const __CUBE_BAND__: boolean
const band = typeof __CUBE_BAND__ !== 'undefined' && __CUBE_BAND__
const clips = {
  click: '/games/magcubes/sfx/click1.mp3',
  lock: '/games/magcubes/sfx/click2.mp3',
  snap: '/games/magcubes/sfx/click3.mp3',
  split: '/games/magcubes/sfx/tear1.mp3',
  sky: '/games/cuberain/music/sky-cues.mp3',
  zoom: '/games/shared/sfx/whoosh.mp3',
}

export class PowersSound {
  private ctx = new AudioContext()
  private reader = new NumberReader(this.ctx)
  private bus = this.ctx.createGain()
  private music = new Audio()
  private songGain = this.ctx.createGain()
  private buffers = new Map<string, AudioBuffer>()
  private abort = new AbortController()
  private enabled = true

  constructor() {
    this.bus.connect(this.ctx.destination)
    this.ctx.createMediaElementSource(this.music).connect(this.songGain).connect(this.bus)
    for (const [key, src] of Object.entries(clips)) {
      void fetch(src, { signal: this.abort.signal })
        .then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b))
        .then(b => this.buffers.set(key, b)).catch(() => {})
    }
  }

  setEnabled(on: boolean) {
    this.enabled = on
    this.bus.gain.value = on ? 1 : 0
    if (!on) this.music.pause()
    else if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
  }

  private hit(key: keyof typeof clips, rate: number, level: number, offset = 0, length?: number) {
    const buffer = this.buffers.get(key)
    if (!buffer || !this.enabled || this.ctx.state !== 'running') return
    const node = this.ctx.createBufferSource()
    node.buffer = buffer
    node.playbackRate.value = rate
    const gain = this.ctx.createGain()
    gain.gain.value = level
    node.connect(gain).connect(this.bus)
    node.start(0, offset, length ?? buffer.duration)
  }

  get voice() {
    return this.reader.voice
  }

  speak(names: string[]) {
    this.duck()
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    this.reader.speak(names)
  }

  begin(p: Phase) {
    if (!this.enabled) return
    this.setEnabled(true)
    if (p.kind === 'zoom') this.hit('zoom', p.dir === 'out' ? .82 : 1.23, .48)
    if (p.kind === 'zoom' || (p.from.e === 0 && p.kind === 'grow') || this.music.paused || !this.music.src) {
      const cue = 1 + ((p.from.e % 30) + 30) % 30
      this.music.src = band ? '/games/cuberain/band/' + cue + '.mp3' : '/games/cuberain/music/sky-parade.mp3'
      if (!band) this.music.currentTime = (cue - 1) * 2
      void this.music.play().catch(() => {})
    }
    this.songGain.gain.cancelScheduledValues(this.ctx.currentTime)
    this.songGain.gain.setTargetAtTime(.34, this.ctx.currentTime, .08)
  }

  copy(p: Exclude<Phase, { kind: 'zoom' }>, stood: number) {
    const pitch = .88 + .4 * (stood - 1) / (p.from.n - 1)
    this.hit(p.kind === 'shrink' ? 'split' : p.axis === 'rows' ? 'click' : p.axis === 'cols' ? 'lock' : 'snap', pitch, .4)
  }

  duck() {
    this.songGain.gain.cancelScheduledValues(this.ctx.currentTime)
    this.songGain.gain.setTargetAtTime(.115, this.ctx.currentTime, .04)
    this.songGain.gain.setTargetAtTime(0, this.ctx.currentTime + 3, .48)
  }

  finish(s: State) {
    this.duck()
    const form = formOf(s)
    if (form === 'cube') this.hit('sky', .91, .32, 1.23, 1.58)
    else if (form === 'square') this.hit('sky', 1.1, .29, .58, .65)
    else this.hit('sky', 1.19, .3, 0, .58)
  }

  reset() {
    this.reader.stop()
    this.music.pause()
    this.music.removeAttribute('src')
    this.music.load()
  }

  hide() {
    this.reader.stop()
    this.music.pause()
    void this.ctx.suspend().catch(() => {})
  }

  close() {
    this.reader.close()
    this.abort.abort()
    this.reset()
    void this.ctx.close().catch(() => {})
  }
}
