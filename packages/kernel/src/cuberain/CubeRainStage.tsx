import { useEffect, useMemo, useRef, useState } from 'react'
import { numberToClips, speakNumber, stopSpeech } from '../numberSpeech'
import { drawDancingCharacter, drawRainBackdrop, drawRainOverlay, readDesignerColors } from './draw'
import { CubeBandSynth } from './music'
import type { MusicStyleId, RainCharacter, StageThemeId } from './series'

const SPEAK_PREF_KEY = 'rb:cuberain:speakLabels'

function readSpeakPref(): boolean {
  try {
    if (typeof localStorage === 'undefined') return true
    return localStorage.getItem(SPEAK_PREF_KEY) !== 'off'
  } catch {
    return true
  }
}

interface CubeRainStageProps {
  title: string
  characters: RainCharacter[]
  stageTheme?: StageThemeId
  musicStyle?: MusicStyleId
  /** When set (e.g. 30 for QT reward clips), runs a timed celebration clip and calls onBack at 0. */
  rewardDurationSec?: number
  /** Optional "Next Check" action when inside manual Quick Check mode. */
  onNextCheck?: () => void
  onBack: () => void
}

type CurveMode = 'auto' | 'manual'

const PRESETS: { label: string; mode: CurveMode; chaos?: number }[] = [
  { label: '☀️ Chill', mode: 'manual', chaos: 0.08 },
  { label: '🌧️ Rain', mode: 'manual', chaos: 0.55 },
  { label: '⛈️ Storm', mode: 'manual', chaos: 0.96 },
  { label: '⚡ Auto Curve', mode: 'auto' },
]

/**
 * Full-screen Cube Raining Watch Stage (60 fps 2.5D Canvas + procedural Cubes Band synth)
 * with:
 *  - Sneeze-style bottom Chaos / Rain curve slider
 *  - Toggleable spoken number labels that ALWAYS complete before cutting to the next shape
 *  - Screen wake lock while watching
 */
export function CubeRainStage({
  title,
  characters,
  stageTheme = 'meadow',
  musicStyle = 'cubes-classic',
  rewardDurationSec,
  onNextCheck,
  onBack,
}: CubeRainStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const synthRef = useRef<CubeBandSynth | null>(null)
  const designerColors = useMemo(() => readDesignerColors(), [])

  const [charIdx, setCharIdx] = useState(0)
  const [curveMode, setCurveMode] = useState<CurveMode>('auto')
  const [manualChaos, setManualChaos] = useState(0.55)
  const [muted, setMuted] = useState(false)
  const [speakLabels, setSpeakLabels] = useState<boolean>(readSpeakPref)
  const [rewardLeft, setRewardLeft] = useState<number>(rewardDurationSec ?? 0)

  const stateRef = useRef({
    charIdx: 0,
    characters,
    stageTheme,
  })
  useEffect(() => {
    stateRef.current = { charIdx, characters, stageTheme }
  }, [charIdx, characters, stageTheme])

  const currentChar = characters[charIdx] ?? characters[0]

  const effectiveChaos = useMemo(() => {
    if (curveMode === 'manual') return manualChaos
    if (currentChar) return currentChar.naturalChaos
    if (characters.length <= 1) return 0.72
    const prog = charIdx / (characters.length - 1)
    return Number((0.08 + prog * 0.9).toFixed(2))
  }, [curveMode, manualChaos, currentChar, charIdx, characters.length])

  const chaosRef = useRef(effectiveChaos)
  useEffect(() => {
    chaosRef.current = effectiveChaos
    synthRef.current?.setChaos(effectiveChaos)
    synthRef.current?.setCharacterIndex(charIdx)
  }, [effectiveChaos, charIdx])

  const toggleSpeakLabels = () => {
    setSpeakLabels((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SPEAK_PREF_KEY, next ? 'on' : 'off')
      } catch {
        // ignore
      }
      if (!next) stopSpeech()
      return next
    })
  }

  // Keep screen awake on web/PWA/WebView while watching
  useEffect(() => {
    let disposed = false
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> }
    }
    nav.wakeLock
      ?.request('screen')
      .then((l) => {
        if (disposed) void l.release()
        else lock = l
      })
      .catch(() => {})
    return () => {
      disposed = true
      void lock?.release()
    }
  }, [])

  // Start procedural Cubes Band music engine matching the series style
  useEffect(() => {
    const synth = new CubeBandSynth()
    synthRef.current = synth
    synth.start(chaosRef.current, musicStyle)
    return () => {
      synth.stop()
      synthRef.current = null
      stopSpeech()
    }
  }, [musicStyle])

  useEffect(() => {
    synthRef.current?.setMuted(muted)
    if (muted) stopSpeech()
  }, [muted])

  // Speak the full number AND hold auto-advance until BOTH cut pacing AND speech complete,
  // so spoken numbers are NEVER truncated into a different number!
  useEffect(() => {
    if (!currentChar || characters.length <= 1) return
    let cancelled = false
    const cutMs = Math.round(3700 - effectiveChaos * 1450)
    const shouldSpeak = speakLabels && !muted
    const places = currentChar.decimalPlaces ?? 4
    const clipCount = shouldSpeak ? numberToClips(currentChar.value, places).length : 0

    let timerDone = false
    let speechDone = !shouldSpeak || clipCount === 0
    let postSpeechTimer: number | null = null

    const tryAdvance = () => {
      if (cancelled || !timerDone || !speechDone) return
      setCharIdx((i) => (i + 1) % Math.max(1, characters.length))
    }

    const cutTimer = window.setTimeout(() => {
      timerDone = true
      tryAdvance()
    }, cutMs)

    // Upper safety cap in case a WebView audio clip stalls without firing onended
    const maxSpeechGuard = shouldSpeak
      ? window.setTimeout(() => {
          speechDone = true
          tryAdvance()
        }, Math.max(cutMs + 1500, clipCount * 1100 + 1800))
      : null

    if (shouldSpeak && clipCount > 0) {
      speakNumber(currentChar.value, 0.9, places, () => {
        if (cancelled) return
        // Brief 260ms breathing gap after the last word finishes
        postSpeechTimer = window.setTimeout(() => {
          speechDone = true
          tryAdvance()
        }, 260)
      })
    } else {
      stopSpeech()
    }

    return () => {
      cancelled = true
      window.clearTimeout(cutTimer)
      if (maxSpeechGuard !== null) window.clearTimeout(maxSpeechGuard)
      if (postSpeechTimer !== null) window.clearTimeout(postSpeechTimer)
    }
  }, [charIdx, currentChar, characters.length, effectiveChaos, speakLabels, muted])

  // Optional 30-second reward countdown when launched from a QT pass
  useEffect(() => {
    if (!rewardDurationSec) return
    const started = Date.now()
    const id = window.setInterval(() => {
      const rem = Math.max(0, rewardDurationSec - (Date.now() - started) / 1000)
      setRewardLeft(rem)
      if (rem <= 0) {
        window.clearInterval(id)
        onBack()
      }
    }, 200)
    return () => window.clearInterval(id)
  }, [rewardDurationSec, onBack])

  // 60 fps Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let lightning = 0
    let nextLightningAt = performance.now() / 1000 + 2.5
    const t0 = performance.now() / 1000

    const frame = () => {
      const now = performance.now() / 1000
      const t = now - t0
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (w > 0 && h > 0) {
        const pw = Math.round(w * dpr)
        const ph = Math.round(h * dpr)
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw
          canvas.height = ph
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        const chaos = chaosRef.current
        const synth = synthRef.current
        const beat = synth ? synth.getBeatState() : { pulse: 0.4, step: 0, bpm: 144 }
        const cur = stateRef.current.characters[stateRef.current.charIdx] ?? stateRef.current.characters[0]
        const theme = stateRef.current.stageTheme

        if (chaos > 0.66 && theme !== 'studio-squares' && now >= nextLightningAt) {
          lightning = 1.0
          synth?.triggerThunder()
          nextLightningAt = now + (4.5 - chaos * 2.7) + Math.random() * 2.0
        }
        lightning = Math.max(0, lightning - 0.055)

        const badgeText = cur
          ? cur.notation !== cur.label
            ? `${cur.notation} = ${cur.label}`
            : cur.label
          : undefined

        drawRainBackdrop(ctx, {
          width: w,
          height: h,
          time: t,
          chaos,
          beatPulse: beat.pulse,
          lightningFlash: lightning,
          theme,
          notationBadge: badgeText && badgeText.length <= 16 ? badgeText : cur?.notation,
        })

        if (cur) {
          const maxBox = Math.min(w * 0.68, h * 0.54)
          const centerY = h * 0.56
          drawDancingCharacter(ctx, cur, w * 0.5, centerY, maxBox, t, chaos, beat.pulse, designerColors)
        }

        drawRainOverlay(ctx, w, h, t, chaos, lightning, theme)
      }
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [designerColors])

  const hudNumberLabel = currentChar
    ? currentChar.notation !== currentChar.label
      ? `${currentChar.notation} = ${currentChar.label}`
      : currentChar.label
    : '1'

  return (
    <div
      className="fixed inset-0 z-50 h-dvh w-full overflow-hidden select-none bg-slate-950"
      onPointerDown={() => synthRef.current?.resumeIfSuspended()}
      data-cuberain-stage
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />

      {/* Top HUD */}
      <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="shrink-0 h-12 px-4 rounded-full bg-white/90 hover:bg-white shadow-lg text-lg font-black text-slate-800 active:scale-95 transition-transform"
          >
            {rewardDurationSec ? '✓ Done' : '←'}
          </button>
          <div className="truncate rounded-full bg-slate-900/75 backdrop-blur-xs border border-white/15 px-3.5 py-2 text-white shadow">
            <span className="text-sm sm:text-base font-black">{title}</span>
            <span className="ml-2 text-xs font-bold text-sky-300 tabular-nums">
              {charIdx + 1}/{characters.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          {rewardDurationSec && onNextCheck && (
            <button
              type="button"
              onClick={onNextCheck}
              className="h-11 px-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-lg text-xs sm:text-sm font-black active:scale-95 transition-transform"
            >
              Next Check →
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              stopSpeech()
              setCharIdx((i) => (i - 1 + characters.length) % characters.length)
            }}
            aria-label="Previous block"
            className="h-11 w-11 rounded-full bg-white/90 hover:bg-white shadow-lg text-lg font-black text-slate-800 active:scale-95"
          >
            ⏮
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech()
              setCharIdx((i) => (i + 1) % characters.length)
            }}
            aria-label="Next block"
            className="h-11 w-11 rounded-full bg-white/90 hover:bg-white shadow-lg text-lg font-black text-slate-800 active:scale-95"
          >
            ⏭
          </button>
          <button
            type="button"
            onClick={toggleSpeakLabels}
            aria-label={speakLabels ? 'Turn spoken numbers off' : 'Turn spoken numbers on'}
            title={speakLabels ? 'Voice labels: ON' : 'Voice labels: OFF'}
            data-cuberain-voice-toggle
            className={`h-11 px-3 rounded-full shadow-lg text-xs sm:text-sm font-black active:scale-95 flex items-center gap-1 ${
              speakLabels && !muted
                ? 'bg-amber-300 text-slate-950 ring-2 ring-white'
                : 'bg-slate-800/90 text-slate-300'
            }`}
          >
            <span>{speakLabels && !muted ? '🗣️' : '🤫'}</span>
            <span className="hidden sm:inline">{speakLabels ? 'Voice' : 'Silent'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute music' : 'Mute music'}
            className={`h-11 w-11 rounded-full shadow-lg text-lg font-black active:scale-95 ${
              muted ? 'bg-slate-800 text-slate-400' : 'bg-white/90 text-slate-800'
            }`}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {/* Reward countdown bar when launched from a QT pass */}
      {rewardDurationSec && (
        <div className="absolute top-[4.2rem] left-1/2 -translate-x-1/2 w-56 sm:w-72 pointer-events-none">
          <div className="flex justify-between text-[11px] font-black text-white drop-shadow mb-1 tabular-nums">
            <span>🎉 GREAT JOB!</span>
            <span>{Math.ceil(rewardLeft)}s</span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/40 overflow-hidden border border-white/25">
            <div
              className="h-full bg-emerald-400 transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, (rewardLeft / rewardDurationSec) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Bottom Sneeze-style Chaos / Rain Curve Slider */}
      <ChaosSlider
        value={effectiveChaos}
        mode={curveMode}
        currentLabel={hudNumberLabel}
        onChange={(v) => {
          setCurveMode('manual')
          setManualChaos(v)
        }}
        onPreset={(mode, chaos) => {
          setCurveMode(mode)
          if (chaos !== undefined) setManualChaos(chaos)
        }}
      />
    </div>
  )
}

function ChaosSlider({
  value,
  mode,
  currentLabel,
  onChange,
  onPreset,
}: {
  value: number
  mode: CurveMode
  currentLabel: string
  onChange: (v: number) => void
  onPreset: (mode: CurveMode, chaos?: number) => void
}) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const draggingRef = useRef(false)

  const pickFromEvent = (e: React.PointerEvent) => {
    const el = trackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
    onChange(Number(pct.toFixed(2)))
  }

  const moodLabel =
    value < 0.25 ? '☀️ Sunny' : value < 0.58 ? '🌧️ Raining' : value < 0.82 ? '⛈️ Storm' : '⚡ MEGA STORM'

  return (
    <div
      className="absolute inset-x-3 bottom-3 flex flex-col gap-2"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {PRESETS.map((p) => {
          const active =
            p.mode === 'auto'
              ? mode === 'auto'
              : mode === 'manual' && p.chaos !== undefined && Math.abs(value - p.chaos) < 0.16
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onPreset(p.mode, p.chaos)}
              className={`h-8 px-3 rounded-full text-xs font-black shadow transition-transform active:scale-95 ${
                active
                  ? 'bg-sky-400 text-slate-950 ring-2 ring-white'
                  : 'bg-white/90 text-slate-700 hover:bg-white'
              }`}
            >
              {p.label}
            </button>
          )
        })}
        <span className="hidden sm:inline-flex items-center h-8 px-3 rounded-full bg-slate-900/75 text-xs font-extrabold text-amber-300 tabular-nums">
          {currentLabel} · {moodLabel}
        </span>
      </div>

      <div className="flex items-center gap-2.5 max-w-2xl w-full mx-auto">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, Number((value - 0.15).toFixed(2))))}
          aria-label="Less rain and chaos"
          className="shrink-0 w-12 h-12 rounded-full bg-white/90 hover:bg-white shadow-lg text-2xl font-black text-slate-700 active:scale-95"
        >
          −
        </button>

        <div
          ref={trackRef}
          role="slider"
          aria-label="Rain and chaos curve"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(value * 100)}
          tabIndex={0}
          onPointerDown={(e) => {
            draggingRef.current = true
            ;(e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId)
            pickFromEvent(e)
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) pickFromEvent(e)
          }}
          onPointerUp={() => {
            draggingRef.current = false
          }}
          onPointerCancel={() => {
            draggingRef.current = false
          }}
          className="relative flex-1 h-12 flex items-center cursor-pointer touch-none"
        >
          <div className="w-full h-4 rounded-full shadow-inner border-2 border-white/70 bg-gradient-to-r from-amber-300 via-sky-400 to-indigo-700" />
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-11 w-11 rounded-full bg-white border-4 border-sky-500 shadow-xl flex items-center justify-center text-lg pointer-events-none"
            style={{ left: `${value * 100}%` }}
          >
            {value < 0.25 ? '☀️' : value < 0.65 ? '🌧️' : '⚡'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChange(Math.min(1, Number((value + 0.15).toFixed(2))))}
          aria-label="More rain and chaos"
          className="shrink-0 w-12 h-12 rounded-full bg-white/90 hover:bg-white shadow-lg text-2xl font-black text-slate-700 active:scale-95"
        >
          +
        </button>
      </div>
    </div>
  )
}
