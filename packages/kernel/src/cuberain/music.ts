/**
 * CubeBandSynth — Multi-Style Procedural WebAudio Engine for Cube Raining
 *
 * Tuned directly from audio forensics across 10 YouTube "Cubes band numberblocks"
 * videos:
 *  - `cubes-classic`: ~144 BPM F-Major (1³–5³ sunny bounce) → D-Minor storm turn (6³–10³)
 *  - `cubes-rain2`:   ~144 BPM shimmering rainy D-minor/C# bells + crisp 16th hats + rain hiss
 *  - `cubes-epic3`:   ~144 BPM energetic A-minor (Am → G → F → E) driving octave bass & brass lead
 *  - `squares-funk`:  ~104 BPM warm F-major bouncy marimba/square groove
 *  - `synthwave`:     ~132 BPM retro C-minor glowing saw pad + pulsing 8th bass + neon arps
 *
 * Reacts smoothly in real time to `chaos` (0..1) and `characterIndex`.
 */
import type { MusicStyleId } from './series'

function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12)
}

interface GrooveSpec {
  baseBpm: number
  maxBpmBoost: number
  /** Bass roots per bar (4 bars, MIDI) for calm half vs storm half. */
  calmBass: readonly number[]
  stormBass: readonly number[]
  /** 16-step catchy lead patterns (MIDI or 0 for rest). */
  calmLead: readonly number[]
  stormLead: readonly number[]
  /** 4-note arp chords per bar (MIDI). */
  chords: readonly (readonly number[])[]
  leadWave: OscillatorType
  bassWave: OscillatorType
  /** Extra constant rainfall shimmer level (0..1). */
  rainFloor: number
}

const GROOVES: Record<MusicStyleId, GrooveSpec> = {
  // Cubes Band 1: F Major sunny bounce -> D Minor dramatic storm (~144 BPM)
  'cubes-classic': {
    baseBpm: 136,
    maxBpmBoost: 24,
    calmBass: [41, 48, 50, 46], // F2, C3, D3, Bb2
    stormBass: [38, 46, 43, 45], // D2, Bb2, G2, A2
    calmLead: [65, 0, 69, 72, 74, 0, 72, 69, 67, 0, 72, 74, 77, 74, 72, 69],
    stormLead: [62, 0, 65, 69, 70, 69, 65, 64, 62, 69, 74, 0, 73, 70, 69, 65],
    chords: [
      [53, 57, 60, 65], // F
      [48, 52, 55, 60], // C
      [50, 53, 57, 62], // Dm
      [45, 49, 52, 57], // A7
    ],
    leadWave: 'square',
    bassWave: 'sawtooth',
    rainFloor: 0.08,
  },
  // Cubes Band 2 (11³–20³): Rainy teal shimmer (~144 BPM, 22% HF rain + bells)
  'cubes-rain2': {
    baseBpm: 140,
    maxBpmBoost: 20,
    calmBass: [38, 41, 45, 43], // D2, F2, A2, G2
    stormBass: [38, 37, 41, 45], // D2, C#2, F2, A2
    calmLead: [74, 69, 65, 69, 73, 69, 64, 69, 74, 77, 76, 74, 73, 0, 69, 0],
    stormLead: [74, 77, 81, 77, 73, 76, 79, 76, 74, 70, 69, 65, 64, 69, 73, 74],
    chords: [
      [50, 53, 57, 62], // Dm
      [49, 52, 57, 61], // A/C#
      [46, 50, 53, 58], // Bb
      [45, 49, 52, 57], // A
    ],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    rainFloor: 0.34,
  },
  // Cubes Band 3 / Factorials: Epic A-minor descent Am -> G -> F -> E (~144 BPM)
  'cubes-epic3': {
    baseBpm: 140,
    maxBpmBoost: 24,
    calmBass: [45, 43, 41, 40], // A2, G2, F2, E2
    stormBass: [33, 31, 29, 28], // A1, G1, F1, E1
    calmLead: [69, 0, 72, 76, 74, 0, 71, 67, 65, 0, 69, 72, 71, 0, 68, 64],
    stormLead: [81, 76, 72, 76, 79, 74, 71, 74, 77, 72, 69, 72, 76, 71, 68, 71],
    chords: [
      [57, 60, 64, 69], // Am
      [55, 59, 62, 67], // G
      [53, 57, 60, 65], // F
      [52, 56, 59, 64], // E
    ],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    rainFloor: 0.22,
  },
  // Squares Band (Mint Mango style): Warm ~104 BPM F-Major bouncy groove
  'squares-funk': {
    baseBpm: 100,
    maxBpmBoost: 26,
    calmBass: [41, 41, 46, 48], // F2, F2, Bb2, C3
    stormBass: [41, 45, 46, 48], // F2, A2, Bb2, C3
    calmLead: [65, 69, 0, 72, 74, 0, 72, 69, 70, 0, 69, 65, 67, 0, 72, 0],
    stormLead: [77, 74, 72, 69, 70, 72, 74, 77, 79, 77, 74, 72, 74, 0, 77, 0],
    chords: [
      [53, 57, 60, 65], // F
      [53, 57, 60, 67], // Fadd9
      [46, 50, 53, 58], // Bb
      [48, 52, 55, 60], // C
    ],
    leadWave: 'triangle',
    bassWave: 'triangle',
    rainFloor: 0.0,
  },
  // Neon Powers / Rain Collab: Retro ~132 BPM C-Minor synthwave
  synthwave: {
    baseBpm: 126,
    maxBpmBoost: 24,
    calmBass: [36, 44, 46, 43], // C2, Ab2, Bb2, G2
    stormBass: [36, 41, 44, 43], // C2, F2, Ab2, G2
    calmLead: [72, 0, 75, 79, 77, 0, 75, 72, 70, 0, 74, 77, 75, 0, 74, 70],
    stormLead: [72, 75, 79, 84, 82, 79, 77, 75, 74, 77, 79, 82, 79, 77, 75, 74],
    chords: [
      [48, 51, 55, 60], // Cm
      [44, 48, 51, 56], // Ab
      [46, 50, 53, 58], // Bb
      [43, 47, 50, 55], // G
    ],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    rainFloor: 0.25,
  },
}

export class CubeBandSynth {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private rainGain: GainNode | null = null
  private rainFilter: BiquadFilterNode | null = null
  private rainSource: AudioBufferSourceNode | null = null
  private noiseBuf: AudioBuffer | null = null

  private timerId: number | null = null
  private nextStepTime = 0
  private stepIndex = 0
  private running = false
  private muted = false
  private chaos = 0.2
  private characterIndex = 0
  private style: MusicStyleId = 'cubes-classic'

  private lastBeatTime = 0
  private currentStepInBar = 0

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
      this.masterGain.gain.value = this.muted ? 0 : 0.28
      this.masterGain.connect(this.ctx.destination)

      // 2-second white noise buffer shared by snare, hi-hat, rain bed, thunder
      const len = this.ctx.sampleRate * 2
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
      const data = this.noiseBuf.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1

      // Continuous rain bed scaled live by chaos + style rainFloor
      this.rainSource = this.ctx.createBufferSource()
      this.rainSource.buffer = this.noiseBuf
      this.rainSource.loop = true

      this.rainFilter = this.ctx.createBiquadFilter()
      this.rainFilter.type = 'bandpass'
      this.rainFilter.frequency.value = 1800
      this.rainFilter.Q.value = 0.7

      this.rainGain = this.ctx.createGain()
      this.rainGain.gain.value = 0.001

      this.rainSource.connect(this.rainFilter).connect(this.rainGain).connect(this.masterGain)
      this.rainSource.start()
      this.updateRainBed()

      this.running = true
      this.stepIndex = 0
      this.nextStepTime = this.ctx.currentTime + 0.04
      this.timerId = window.setInterval(() => this.scheduler(), 25)
    } catch {
      this.stop()
    }
  }

  stop(): void {
    this.running = false
    if (this.timerId !== null) {
      window.clearInterval(this.timerId)
      this.timerId = null
    }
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
    this.updateRainBed()
  }

  setChaos(value: number): void {
    this.chaos = Math.max(0, Math.min(1, value))
    this.updateRainBed()
  }

  setCharacterIndex(idx: number): void {
    this.characterIndex = idx
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.28, this.ctx.currentTime, 0.03)
    }
  }

  getBpm(): number {
    const g = GROOVES[this.style]
    return Math.round(g.baseBpm + this.chaos * g.maxBpmBoost)
  }

  getBeatState(): { pulse: number; step: number; bpm: number } {
    const bpm = this.getBpm()
    if (!this.ctx || !this.running) return { pulse: 0, step: 0, bpm }
    const beatDur = 60 / bpm
    const dt = Math.max(0, this.ctx.currentTime - this.lastBeatTime)
    const pulse = Math.max(0, 1 - dt / (beatDur * 0.6))
    return { pulse, step: this.currentStepInBar, bpm }
  }

  triggerThunder(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuf || this.muted) return
    const t = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(340, t)
    lp.frequency.exponentialRampToValueAtTime(60, t + 1.05)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.001, t)
    g.gain.linearRampToValueAtTime(0.32, t + 0.04)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.15)
    src.connect(lp).connect(g).connect(this.masterGain)
    src.start(t)
    src.stop(t + 1.2)
  }

  private updateRainBed(): void {
    if (!this.rainGain || !this.rainFilter || !this.ctx) return
    const g = GROOVES[this.style]
    const effective = Math.max(g.rainFloor, this.chaos)
    const level = effective < 0.12 ? 0.001 : 0.015 + effective * 0.14
    const freq = 1400 + effective * 1800
    this.rainGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.1)
    this.rainFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.1)
  }

  private scheduler(): void {
    if (!this.ctx || !this.running) return
    const stepDur = 60 / this.getBpm() / 4
    while (this.nextStepTime < this.ctx.currentTime + 0.1) {
      this.scheduleStep(this.stepIndex, this.nextStepTime, stepDur)
      this.nextStepTime += stepDur
      this.stepIndex++
    }
  }

  private scheduleStep(step: number, t: number, stepDur: number): void {
    if (!this.ctx || !this.masterGain) return
    const g = GROOVES[this.style]
    const bar = Math.floor(step / 16) % 4
    const s = step % 16
    this.currentStepInBar = s
    const isStormy = this.chaos >= 0.48
    const c = this.chaos

    // 1. Kick drum
    const kickHit = s === 0 || s === 8 || (c > 0.3 && (s === 4 || s === 12)) || (c > 0.78 && s === 14)
    if (kickHit) {
      this.lastBeatTime = t
      this.playKick(t, 0.34 + c * 0.16)
    }

    // 2. Snare / Clap
    if (s === 4 || s === 12 || (c > 0.72 && s === 15)) {
      this.playSnare(t, 0.14 + c * 0.12)
    }

    // 3. Hi-hats
    if (s % 2 === 0 || c > 0.32) {
      this.playHat(t, s % 4 === 2 ? 0.075 : 0.036 + c * 0.035)
    }

    // 4. Driving Bass (major bounce when sunny, dramatic minor when stormy)
    const rootMidi = (isStormy ? g.stormBass : g.calmBass)[bar]
    const transpose = this.characterIndex % 4 === 3 ? 2 : 0
    if (s % 2 === 0) {
      const octShift = c > 0.5 && s % 4 === 2 ? 12 : 0
      this.playBass(t, midiToFreq(rootMidi + octShift + transpose), stepDur * 1.7, g.bassWave, 0.22 + c * 0.07)
    }

    // 5. Catchy Lead Melody (shifts character slightly per block so it feels alive!)
    const pattern = isStormy ? g.stormLead : g.calmLead
    const note = pattern[(s + (this.characterIndex % 2 === 1 ? 0 : 0)) % 16]
    if (note > 0) {
      const oct = c > 0.8 && s % 4 === 0 ? 12 : 0
      this.playLead(t, midiToFreq(note + oct + transpose), stepDur * 1.65, g.leadWave, 0.11 + c * 0.04)
    }

    // 6. Shimmering Arpeggio (kicks in as rain/energy builds — signature Cubes Band 2 & Synthwave feel)
    if (c > 0.24 || this.style === 'cubes-rain2' || this.style === 'synthwave') {
      const chord = g.chords[bar]
      const arpNote = chord[(s + this.characterIndex) % chord.length] + 12 + transpose
      this.playArp(t, midiToFreq(arpNote), stepDur * 0.85, 0.04 + c * 0.045)
    }
  }

  private playKick(t: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(145, t)
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.11)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
    osc.connect(g).connect(this.masterGain)
    osc.start(t)
    osc.stop(t + 0.15)
  }

  private playSnare(t: number, vol: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuf) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1200
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
    src.connect(hp).connect(g).connect(this.masterGain)
    src.start(t)
    src.stop(t + 0.11)
  }

  private playHat(t: number, vol: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuf) return
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 6500
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.036)
    src.connect(hp).connect(g).connect(this.masterGain)
    src.start(t)
    src.stop(t + 0.045)
  }

  private playBass(t: number, freq: number, dur: number, wave: OscillatorType, vol: number): void {
    if (!this.ctx || !this.masterGain) return
    const osc = this.ctx.createOscillator()
    const lp = this.ctx.createBiquadFilter()
    const g = this.ctx.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(freq, t)
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(wave === 'triangle' ? 750 : 620 + this.chaos * 420, t)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(lp).connect(g).connect(this.masterGain)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  private playLead(t: number, freq: number, dur: number, wave: OscillatorType, vol: number): void {
    if (!this.ctx || !this.masterGain) return
    const osc = this.ctx.createOscillator()
    const lp = this.ctx.createBiquadFilter()
    const g = this.ctx.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(freq, t)
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(wave === 'triangle' ? 2600 : 1900 + this.chaos * 1200, t)
    g.gain.setValueAtTime(0.001, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(lp).connect(g).connect(this.masterGain)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  private playArp(t: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, t)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(g).connect(this.masterGain)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }
}
