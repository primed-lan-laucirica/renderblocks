import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CubeRainStage } from '../cuberain/CubeRainStage'
import { buildRewardPlaylist } from '../cuberain/series'
import { speakClip, speakMathQuestion, stopSpeech } from '../numberSpeech'
import { createProgressLog } from '../services/progress'
import { BAND_BY_ID, CONCEPT_BY_ID, SUBJECT_BY_ID } from './taxonomy'
import {
  recordVqCompletion,
  readVqCadence,
  writeVqCadence,
  type ValidationQuizlet,
  type VqSpeech,
} from './vq'

interface VqPopupProps {
  quizlet: ValidationQuizlet
  /** When true (manual Quick Check), offers "Next Check" after answering; otherwise auto-closes. */
  allowNext?: boolean
  onAnswered?: (result: { quizlet: ValidationQuizlet; okFirstTry: boolean; ms: number }) => void
  onNext?: () => void
  onClose: (skipped: boolean) => void
}

const sfxCache = new Map<string, HTMLAudioElement>()

function playSfxFile(url: string, fallback: () => void, volume = 0.9): void {
  try {
    let audio = sfxCache.get(url)
    if (!audio) {
      audio = new Audio(url)
      audio.preload = 'auto'
      sfxCache.set(url, audio)
    }
    audio.volume = volume
    audio.currentTime = 0
    void audio.play().catch(() => fallback())
  } catch {
    fallback()
  }
}

function playFallbackCelebrate(): void {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    for (const [offset, freq] of [
      [0, 523.25],
      [0.08, 659.25],
      [0.16, 783.99],
      [0.25, 1046.5],
    ] as const) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now + offset)
      gain.gain.setValueAtTime(0.001, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + offset)
      osc.stop(now + offset + 0.3)
    }
  } catch {
    // ignore
  }
}

function playFallbackWrong(): void {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(210, now)
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.22)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.26)
  } catch {
    // ignore
  }
}

function speakPrompt(speech: VqSpeech): void {
  if (speech.kind === 'equation') {
    speakMathQuestion(speech.a, speech.op, speech.b, 0.95)
  } else {
    speakClip(`/games/shared/vq/${speech.slug}.mp3`, 0.95)
  }
}

function currentMs(): number {
  return Date.now()
}

const vqLog = createProgressLog('vq')

/**
 * Spoken, Single-Shot Validation Quizlet (QT) popup with 30-second Cube Raining reward:
 *  - Auto-speaks every prompt aloud (with Replay speaker button)
 *  - Single tap decides pass or fail immediately
 *  - Pass: celebratory chime -> ~30-second Cube Raining reward clip
 *  - Fail: clear gentle negative sound + red highlight -> soft reveal -> closes (no reward)
 */
export function VqPopup(props: VqPopupProps) {
  return <VqPopupBody key={props.quizlet.id} {...props} />
}

function VqPopupBody({ quizlet, allowNext = false, onAnswered, onNext, onClose }: VqPopupProps) {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null)
  const [outcome, setOutcome] = useState<'pending' | 'pass' | 'fail'>('pending')
  const [showReward, setShowReward] = useState(false)
  const shownAtRef = useRef<number>(0)
  const recordedRef = useRef<boolean>(false)
  const timerRef = useRef<number | null>(null)

  const rewardPlaylist = useMemo(
    () => buildRewardPlaylist(quizlet.rewardNumber, quizlet.id.length * 97 + (quizlet.rewardNumber ?? 7)),
    [quizlet.id, quizlet.rewardNumber],
  )

  const handleReplaySpeech = useCallback(() => {
    speakPrompt(quizlet.speech)
  }, [quizlet.speech])

  useEffect(() => {
    shownAtRef.current = currentMs()
    const speakTimer = window.setTimeout(() => {
      speakPrompt(quizlet.speech)
    }, 120)
    return () => {
      window.clearTimeout(speakTimer)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      stopSpeech()
    }
  }, [quizlet.speech])

  const subj = SUBJECT_BY_ID[quizlet.subject]
  const conceptMeta = CONCEPT_BY_ID[quizlet.concept]
  const bandMeta = BAND_BY_ID[quizlet.band]

  const recordOutcome = (ok: boolean, ms: number) => {
    if (recordedRef.current) return
    recordedRef.current = true
    vqLog.record({
      concept: quizlet.concept,
      item: quizlet.id,
      ok,
      how: 'vq',
      ms,
    })
    if (quizlet.ccss && quizlet.progressItem) {
      vqLog.record({
        concept: quizlet.ccss,
        item: quizlet.progressItem,
        ok,
        how: 'vq',
        ms,
      })
    }
    const nextCadence = recordVqCompletion(readVqCadence(), quizlet.id, false)
    writeVqCadence(nextCadence)
    onAnswered?.({ quizlet, okFirstTry: ok, ms })
  }

  const handleChoice = (idx: number) => {
    if (outcome !== 'pending') return
    stopSpeech()
    const elapsed = shownAtRef.current > 0 ? currentMs() - shownAtRef.current : 1000
    const ms = Math.max(0, elapsed)
    const passed = idx === quizlet.correctIndex

    setPickedIndex(idx)
    setOutcome(passed ? 'pass' : 'fail')
    recordOutcome(passed, ms)

    if (passed) {
      playSfxFile('/games/shared/sfx/celebrate.mp3', playFallbackCelebrate, 0.95)
      timerRef.current = window.setTimeout(() => {
        setShowReward(true)
      }, 750)
    } else {
      playSfxFile('/games/shared/sfx/wrong.mp3', playFallbackWrong, 0.9)
      if (!allowNext) {
        timerRef.current = window.setTimeout(() => onClose(false), 1200)
      }
    }
  }

  const handleSkip = () => {
    stopSpeech()
    if (!recordedRef.current) {
      const nextCadence = recordVqCompletion(readVqCadence(), quizlet.id, true)
      writeVqCadence(nextCadence)
    }
    onClose(true)
  }

  if (showReward) {
    return (
      <CubeRainStage
        title="Cube Raining Reward!"
        characters={rewardPlaylist.characters}
        stageTheme={rewardPlaylist.stageTheme}
        musicStyle={rewardPlaylist.musicStyle}
        rewardDurationSec={30}
        onNextCheck={allowNext ? onNext : undefined}
        onBack={() => onClose(false)}
      />
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 select-none"
      data-vq-popup={quizlet.id}
    >
      <div
        className={`w-full max-w-lg rounded-3xl bg-slate-900 border-2 shadow-2xl p-5 sm:p-6 text-white transition-colors ${
          outcome === 'pass'
            ? 'border-emerald-400 shadow-emerald-500/25'
            : outcome === 'fail'
              ? 'border-rose-500 shadow-rose-500/20'
              : 'border-slate-700'
        }`}
      >
        {/* Compact header */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-xs font-extrabold text-emerald-300">
              ⚡ Quick Check
            </span>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
              style={{ backgroundColor: `${subj.color}CC` }}
            >
              {conceptMeta.label}
            </span>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-300">
              {bandMeta.shortLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-full bg-slate-800 hover:bg-slate-700 px-3 py-1 text-xs font-bold text-slate-300"
          >
            {outcome !== 'pending' ? 'Done' : 'Skip'}
          </button>
        </div>

        {/* Visual aid (dots, fraction bar, or color-mix circles) */}
        {quizlet.visual?.kind === 'dots' && (
          <div className="mb-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-slate-950/70 p-4">
            {Array.from({ length: quizlet.visual.count }, (_, i) => (
              <span
                key={i}
                className="h-8 w-8 rounded-full shadow"
                style={{
                  backgroundColor:
                    quizlet.visual?.kind === 'dots' ? quizlet.visual.color ?? '#EF4444' : '#EF4444',
                }}
              />
            ))}
          </div>
        )}
        {quizlet.visual?.kind === 'fraction' && (
          <div className="mb-4 flex items-center justify-center rounded-2xl bg-slate-950/70 p-4">
            <div className="flex w-64 h-12 rounded-xl overflow-hidden border-2 border-slate-400">
              {Array.from({ length: quizlet.visual.denominator }, (_, i) => (
                <div
                  key={i}
                  className="flex-1 border-r last:border-r-0 border-slate-400"
                  style={{
                    backgroundColor:
                      i < (quizlet.visual?.kind === 'fraction' ? quizlet.visual.numerator : 0)
                        ? '#9333EA'
                        : '#1E293B',
                  }}
                />
              ))}
            </div>
          </div>
        )}
        {quizlet.visual?.kind === 'color-mix' && (
          <div className="mb-4 flex items-center justify-center gap-4 rounded-2xl bg-slate-950/70 p-4">
            <span
              className="h-14 w-14 rounded-full border-4 border-white/80 shadow-lg"
              style={{ backgroundColor: quizlet.visual.leftColor }}
            />
            <span className="text-3xl font-black text-slate-300">+</span>
            <span
              className="h-14 w-14 rounded-full border-4 border-white/80 shadow-lg"
              style={{ backgroundColor: quizlet.visual.rightColor }}
            />
          </div>
        )}

        {/* Big crisp prompt + Replay Voice button */}
        <div className="flex items-center justify-center gap-3 mb-5">
          <button
            type="button"
            onClick={handleReplaySpeech}
            aria-label="Read question aloud"
            className="shrink-0 h-12 w-12 rounded-full bg-sky-500/20 hover:bg-sky-500/35 border-2 border-sky-400/60 text-2xl flex items-center justify-center active:scale-95 transition-transform"
          >
            🔊
          </button>
          <div className="text-center">
            <div className="text-2xl sm:text-4xl font-black tracking-tight text-white tabular-nums">
              {quizlet.prompt}
            </div>
            {quizlet.hint && (
              <div className="mt-1 text-sm font-semibold text-slate-400">{quizlet.hint}</div>
            )}
          </div>
        </div>

        {/* Big touch-friendly single-shot answer grid */}
        <div className="grid grid-cols-2 gap-3">
          {quizlet.choices.map((choice, idx) => {
            const isCorrect = idx === quizlet.correctIndex
            const isPicked = pickedIndex === idx

            let cls =
              'bg-slate-800 hover:bg-slate-700 active:scale-[0.98] border-slate-600 text-white'
            if (outcome === 'pass' && isCorrect) {
              cls =
                'bg-emerald-500 border-emerald-300 text-slate-950 scale-[1.03] shadow-lg shadow-emerald-500/40'
            } else if (outcome === 'fail' && isPicked) {
              cls = 'bg-rose-600/90 border-rose-300 text-white shadow-lg shadow-rose-600/30'
            } else if (outcome === 'fail' && isCorrect) {
              cls = 'bg-slate-800/90 border-emerald-400/80 text-emerald-300'
            } else if (outcome !== 'pending') {
              cls = 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-45'
            }

            return (
              <button
                key={choice}
                type="button"
                disabled={outcome !== 'pending'}
                onClick={() => handleChoice(idx)}
                data-vq-choice={idx}
                className={`min-h-16 sm:min-h-20 rounded-2xl border-2 px-3 py-3 text-xl sm:text-2xl font-black tabular-nums transition-all ${cls}`}
              >
                {outcome === 'pass' && isCorrect
                  ? `★ ${choice}`
                  : outcome === 'fail' && isPicked
                    ? `✕ ${choice}`
                    : choice}
              </button>
            )
          })}
        </div>

        {/* Clear feedback banner */}
        {outcome === 'pass' && (
          <div className="mt-4 text-center text-sm font-extrabold text-emerald-300 animate-pulse">
            🎉 Awesome! Starting Cube Raining reward...
          </div>
        )}
        {outcome === 'fail' && (
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-rose-300">
              Nice try! The answer is {quizlet.choices[quizlet.correctIndex]}.
            </span>
            {allowNext && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onClose(false)}
                  className="rounded-full bg-slate-800 hover:bg-slate-700 px-4 py-1.5 text-xs font-bold text-slate-200"
                >
                  Done
                </button>
                {onNext && (
                  <button
                    type="button"
                    onClick={onNext}
                    className="rounded-full bg-sky-500 hover:bg-sky-400 px-4 py-1.5 text-xs font-extrabold text-slate-950"
                  >
                    Next Check →
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
