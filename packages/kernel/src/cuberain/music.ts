/**
 * CubeBandSynth — Multi-Stem Crossfading + Live Chaos DSP Audio Engine
 *
 * Crossfades 5 pre-generated, seamlessly looped ElevenLabs musical stems
 * (`/games/cuberain/music/*.mp3`) driven in real time by the Chaos/Rain curve:
 *   0.00–0.32  sunny-bounce.mp3  (quirky bouncy cartoon oom-pah tuba + accordion/xylo)
 *   0.25–0.62  eerie-shift.mp3   (off-kilter dark cartoon circus polka + creeping bass)
 *   0.52–0.85  storm-chaos.mp3   (ominous gothic pipe organ + frantic tritone brass/timpani)
 *              (or synth-chaos.mp3 on synthwave stages)
 *   0.76–1.00  mega-dread.mp3    (apocalyptic cathedral organ + booming war drums + dread)
 *
 * Layered with real-time rain hiss, real thunder cracks (`thunder-crack.mp3`),
 * character-cut contrasting stinger hits, high-chaos pitch-warble/tempo push,
 * and live AnalyserNode transient detection for beat-synced camera punch-ins!
 */
import type { MusicStyleId } from './series'

type StemName = 'sunny-bounce' | 'eerie-shift' | 'storm-chaos' | 'mega-dread' | 'synth-chaos'

const LOOP_STEMS: StemName[] = [
  'sunny-bounce',
  'eerie-shift',
  'storm-chaos',
  'mega-dread',
  'synth-chaos',
]

const bufferCache = new Map<string, AudioBuffer>()
const pendingLoads = new Map<string, Promise<AudioBuffer | null>>()

async function loadAudioBuffer(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  const cached = bufferCache.get(url)
  if (cached) return cached
  const inflight = pendingLoads.get(url)
  if (inflight) return inflight

  const p = fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((ab) => (ab ? ctx.decodeAudioData(ab.slice(0)) : null))
    .then((buf) => {
      if (buf) bufferCache.set(url, buf)
      pendingLoads.delete(url)
      return buf
    })
    .catch(() => {
      pendingLoads.delete(url)
      return null
    })
  pendingLoads.set(url, p)
  return p
}

function triWeight(x: number, center: number, halfWidth: number): number {
  const d = Math.abs(x - center)
  if (d >= halfWidth) return 0
  // Equal-power cosine curve for buttery crossfades
  return Math.cos((d / halfWidth) * (Math.PI / 2))
}

interface ActiveStem {
  source: AudioBufferSourceNode
  gain: GainNode
}

export class CubeBandSynth {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private timeDomainData: Uint8Array<ArrayBuffer> | null = null

  private rainGain: GainNode | null = null
  private rainFilter: BiquadFilterNode | null = null
  private rainSource: AudioBufferSourceNode | null = null
  private noiseBuf: AudioBuffer | null = null

  private stems = new Map<StemName, ActiveStem>()
  private thunderBuf: AudioBuffer | null = null

  private running = false
  private muted = false
  private chaos = 0.2
  private characterIndex = 0
  private style: MusicStyleId = 'cubes-classic'

  private prevEnergy = 0
  private smoothedPulse = 0
  private warpTimer: number | null = null

  start(initialChaos = 0.2, style: MusicStyleId = 'cubes-classic'): void {
    this.chaos = Math.max(0, Math.min(1, initialChaos))
    this.style = style
    if (this.running) return

    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return

    try {
      this.ctx = new Ctx()
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {})
      }

      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : 0.72

      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 256
      this.timeDomainData = new Uint8Array(new ArrayBuffer(this.analyser.fftSize))

      this.masterGain.connect(this.analyser)
      this.analyser.connect(this.ctx.destination)

      // 2-second white noise buffer for continuous storm rain bed & fallback thunder
      const len = this.ctx.sampleRate * 2
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = this.noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1

      this.rainSource = this.ctx.createBufferSource()
      this.rainSource.buffer = this.noiseBuf
      this.rainSource.loop = true

      this.rainFilter = this.ctx.createBiquadFilter()
      this.rainFilter.type = 'bandpass'
      this.rainFilter.frequency.value = 1800
      this.rainFilter.Q.value = 0.65

      this.rainGain = this.ctx.createGain()
      this.rainGain.gain.value = 0.001

      this.rainSource.connect(this.rainFilter).connect(this.rainGain).connect(this.masterGain)
      this.rainSource.start()

      this.running = true
      this.updateRainBed()
      void this.bootStems()

      // Subtle chaotic pitch-wobble & tempo push updater (15 Hz)
      this.warpTimer = window.setInterval(() => this.updatePlaybackWarp(), 65)
    } catch {
      this.stop()
    }
  }

  private async bootStems(): Promise<void> {
    const ctx = this.ctx
    if (!ctx) return

    // Preload thunder crack alongside music stems
    void loadAudioBuffer(ctx, '/games/cuberain/music/thunder-crack.mp3').then((b) => {
      if (this.running && b) this.thunderBuf = b
    })

    const results = await Promise.all(
      LOOP_STEMS.map(async (name) => [name, await loadAudioBuffer(ctx, `/games/cuberain/music/${name}.mp3`)] as const),
    )
    if (!this.running || !this.ctx || !this.masterGain) return

    const t0 = this.ctx.currentTime + 0.04
    for (const [name, buf] of results) {
      if (!buf) continue
      const src = this.ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      const gain = this.ctx.createGain()
      gain.gain.value = 0.0001
      src.connect(gain).connect(this.masterGain)
      src.start(t0)
      this.stems.set(name, { source: src, gain })
    }
    this.updateStemMix()
  }

  stop(): void {
    this.running = false
    if (this.warpTimer !== null) {
      window.clearInterval(this.warpTimer)
      this.warpTimer = null
    }
    for (const { source } of this.stems.values()) {
      try {
        source.stop()
      } catch {
        // ignore
      }
    }
    this.stems.clear()
    try {
      this.rainSource?.stop()
    } catch {
      // ignore
    }
    this.rainSource = null
    if (this.ctx) {
      void this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.masterGain = null
    this.analyser = null
    this.rainGain = null
    this.rainFilter = null
  }

  resumeIfSuspended(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {})
    }
  }

  setStyle(style: MusicStyleId): void {
    this.style = style
    this.updateStemMix()
    this.updateRainBed()
  }

  setChaos(value: number): void {
    this.chaos = Math.max(0, Math.min(1, value))
    this.updateStemMix()
    this.updateRainBed()
  }

  setCharacterIndex(idx: number): void {
    const changed = idx !== this.characterIndex
    this.characterIndex = idx
    if (changed && this.running && !this.muted) {
      this.playCutStinger()
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.04)
    }
  }

  getBpm(): number {
    const base = this.style === 'squares-funk' ? 124 : this.style === 'synthwave' ? 136 : 144
    return Math.round(base * (0.96 + this.chaos * 0.16))
  }

  /**
   * Returns live audio-reactive pulse (0..1) extracted directly from the real
   * crossfading stems via AnalyserNode, so blocks & camera punch-ins bounce on real beats!
   */
  getBeatState(): { pulse: number; step: number; bpm: number } {
    const bpm = this.getBpm()
    if (!this.analyser || !this.timeDomainData || !this.running) {
      return { pulse: 0, step: 0, bpm }
    }
    this.analyser.getByteTimeDomainData(this.timeDomainData)
    let sumSq = 0
    for (let i = 0; i < this.timeDomainData.length; i++) {
      const v = (this.timeDomainData[i] - 128) / 128
      sumSq += v * v
    }
    const rms = Math.sqrt(sumSq / this.timeDomainData.length)
    // Detect upward transient attacks (kick/timpani/brass hits) + baseline bounce energy
    const transient = Math.max(0, rms - this.prevEnergy) * 7.5
    this.prevEnergy = this.prevEnergy * 0.78 + rms * 0.22
    const target = Math.min(1, rms * 2.4 + transient)
    this.smoothedPulse = Math.max(target, this.smoothedPulse * 0.86)
    const step = Math.floor(((this.ctx?.currentTime ?? 0) * bpm) / 15) % 16
    return { pulse: this.smoothedPulse, step, bpm }
  }

  /** Dramatic lightning crack + sub-rumble boom (plays real ElevenLabs thunder-crack.mp3). */
  triggerThunder(): void {
    if (!this.ctx || !this.masterGain || this.muted) return
    const t = this.ctx.currentTime
    if (this.thunderBuf) {
      const src = this.ctx.createBufferSource()
      src.buffer = this.thunderBuf
      src.playbackRate.value = 0.88 + Math.random() * 0.24
      const g = this.ctx.createGain()
      g.gain.setValueAtTime(0.75, t)
      src.connect(g).connect(this.masterGain)
      src.start(t)
      return
    }
    // Synthesized fallback while thunder buffer decodes
    if (!this.noiseBuf) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(420, t)
    lp.frequency.exponentialRampToValueAtTime(55, t + 1.2)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.001, t)
    g.gain.linearRampToValueAtTime(0.45, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.3)
    src.connect(lp).connect(g).connect(this.masterGain)
    src.start(t)
    src.stop(t + 1.35)
  }

  /**
   * Subtle contrasting musical accent on each new block cut:
   *  - Sunny: playful cartoon springy boing-pop
   *  - Eerie / Storm / Dread: ominous low brass/organ tritone impact thud
   */
  private playCutStinger(): void {
    if (!this.ctx || !this.masterGain) return
    const t = this.ctx.currentTime
    const c = this.chaos

    if (c < 0.36) {
      // Playful cartoon bounce pop
      const osc = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(190, t)
      osc.frequency.exponentialRampToValueAtTime(460, t + 0.09)
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.16)
      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(0.14, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
      osc.connect(g).connect(this.masterGain)
      osc.start(t)
      osc.stop(t + 0.19)
    } else {
      // Ominous low sub-impact + dissonant tritone bell hit
      const sub = this.ctx.createOscillator()
      const sg = this.ctx.createGain()
      sub.type = 'sawtooth'
      sub.frequency.setValueAtTime(92, t)
      sub.frequency.exponentialRampToValueAtTime(38, t + 0.34)
      const lp = this.ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 260
      sg.gain.setValueAtTime(0.001, t)
      sg.gain.linearRampToValueAtTime(0.22 + c * 0.16, t + 0.02)
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.38)
      sub.connect(lp).connect(sg).connect(this.masterGain)
      sub.start(t)
      sub.stop(t + 0.4)

      // Eerie tritone chime stab (D4 + Ab4) at storm/dread
      if (c > 0.62) {
        for (const freq of [293.66, 415.3]) {
          const chime = this.ctx.createOscillator()
          const cg = this.ctx.createGain()
          chime.type = 'triangle'
          chime.frequency.setValueAtTime(freq * (1 + (Math.random() - 0.5) * 0.015), t)
          cg.gain.setValueAtTime(0.001, t)
          cg.gain.linearRampToValueAtTime(0.065, t + 0.012)
          cg.gain.exponentialRampToValueAtTime(0.001, t + 0.42)
          chime.connect(cg).connect(this.masterGain)
          chime.start(t)
          chime.stop(t + 0.45)
        }
      }
    }
  }

  /** Smooth 4-stage crossfade between real stems based on `chaos` and `style`. */
  private updateStemMix(): void {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const c = this.chaos
    const isSynth = this.style === 'synthwave'

    const weights: Record<StemName, number> = {
      'sunny-bounce': isSynth ? triWeight(c, 0.0, 0.34) : triWeight(c, 0.0, 0.42),
      'eerie-shift': isSynth ? triWeight(c, 0.28, 0.35) : triWeight(c, 0.38, 0.34),
      'storm-chaos': isSynth ? 0 : triWeight(c, 0.68, 0.32),
      'synth-chaos': isSynth ? Math.max(triWeight(c, 0.58, 0.45), c > 0.45 ? 0.65 : 0) : 0,
      'mega-dread': c <= 0.68 ? 0 : Math.sin(((c - 0.68) / 0.32) * (Math.PI / 2)) * (isSynth ? 0.72 : 1.05),
    }

    // Ensure total energy never dips during transitions
    const sum = Object.values(weights).reduce((a, b) => a + b, 0) || 1
    const norm = sum < 0.85 ? 0.85 / sum : 1

    for (const [name, stem] of this.stems.entries()) {
      const targetGain = Math.max(0.0001, weights[name] * norm * 0.85)
      stem.gain.gain.setTargetAtTime(targetGain, now, 0.14)
    }
  }

  /** Subtle tempo escalation + chaotic eerie pitch wobble at high storm/dread. */
  private updatePlaybackWarp(): void {
    if (!this.ctx || !this.running) return
    const c = this.chaos
    const t = this.ctx.currentTime
    const speedBase = this.style === 'squares-funk' ? 0.94 + c * 0.14 : 0.97 + c * 0.13
    // Unsettling subtle detune warble once storm hits (>0.65)
    const wobble = c > 0.65 ? Math.sin(t * (2.6 + c * 4.5)) * (c - 0.65) * 0.065 : 0
    const rate = Math.max(0.85, Math.min(1.22, speedBase + wobble))
    for (const { source } of this.stems.values()) {
      source.playbackRate.setTargetAtTime(rate, t, 0.08)
    }
  }

  private updateRainBed(): void {
    if (!this.rainGain || !this.rainFilter || !this.ctx) return
    const floor = this.style === 'cubes-rain2' ? 0.3 : this.style === 'synthwave' ? 0.2 : 0.05
    const eff = Math.max(floor, this.chaos)
    const level = eff < 0.15 ? 0.001 : 0.02 + eff * 0.16
    const freq = 1350 + eff * 1900
    this.rainGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.12)
    this.rainFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.12)
  }
}
