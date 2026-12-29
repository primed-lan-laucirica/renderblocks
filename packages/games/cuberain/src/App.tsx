import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CubeRainStage,
  RAIN_SETS,
  RAIN_SET_BY_ID,
  buildCustomRange,
  drawDancingCharacter,
  drawRainBackdrop,
  drawRainOverlay,
  readDesignerColors,
  type GameProps,
  type RainCharacter,
  type RainRange,
  type RainSet,
  type RainSetId,
  type StageThemeId,
} from '@renderblocks/kernel'
import { Concert, ConcertCard } from './concert/Concert'
import { sideOf } from './concert/sequence'

/** Live 2.5D animated preview canvas used on both Set cards and Range cards. */
function PreviewCanvas({
  character,
  theme,
  designerColors,
}: {
  character: RainCharacter
  theme: StageThemeId
  designerColors: Record<number, string>
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    const t0 = performance.now() / 1000

    const draw = () => {
      const t = performance.now() / 1000 - t0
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
        const pulse = Math.max(0, Math.sin(t * 7.5))
        drawRainBackdrop(ctx, {
          width: w,
          height: h,
          time: t,
          chaos: 0.45,
          beatPulse: pulse,
          lightningFlash: 0,
          theme,
        })
        drawDancingCharacter(
          ctx,
          character,
          w * 0.5,
          h * 0.54,
          Math.min(w * 0.54, h * 0.62),
          t,
          0.42,
          pulse,
          designerColors,
          { compact: true },
        )
        drawRainOverlay(ctx, w, h, t, 0.48, 0, theme)
      }
      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [character, theme, designerColors])

  return <canvas ref={ref} className="h-full w-full block" />
}

/** Touch-friendly Custom Range Keypad (modeled on Sneeze²'s Keypad). */
function CustomRangeKeypad({
  set,
  onLaunch,
  onClose,
}: {
  set: RainSet
  onLaunch: (range: RainRange) => void
  onClose: () => void
}) {
  const { min, max, unitLabel, bases } = set.customBounds
  const [activeField, setActiveField] = useState<'from' | 'to'>('from')
  const [fromStr, setFromStr] = useState(String(min))
  const [toStr, setToStr] = useState(String(Math.min(max, min + 9)))
  const [base, setBase] = useState<number>(bases?.[0] ?? 2)
  const [replace, setReplace] = useState(true)

  const fromNum = fromStr ? Number(fromStr) : NaN
  const toNum = toStr ? Number(toStr) : NaN
  const preview = useMemo(() => {
    if (!Number.isFinite(fromNum) || !Number.isFinite(toNum)) return null
    return buildCustomRange(set.id, fromNum, toNum, base)
  }, [set.id, fromNum, toNum, base])

  const maxDigits = String(max).length

  const pressKey = (k: string) => {
    const cur = activeField === 'from' ? fromStr : toStr
    const setCur = activeField === 'from' ? setFromStr : setToStr
    if (k === '⌫') {
      setReplace(false)
      setCur(cur.slice(0, -1))
      return
    }
    if (k === '✓') {
      if (preview) onLaunch(preview)
      return
    }
    if (!replace && cur.length >= maxDigits) return
    setCur(replace || cur === '0' ? k : cur + k)
    setReplace(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-slate-900 border-2 border-slate-700 p-4 shadow-2xl text-white flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-black">{set.title} · Any Range</div>
            <div className="text-xs font-semibold text-sky-300">
              Enter {unitLabel} ({min.toLocaleString()}–{max.toLocaleString()})
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full bg-slate-800 hover:bg-slate-700 font-black text-slate-300"
          >
            ✕
          </button>
        </div>

        {/* Optional base picker for Powers */}
        {bases && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400">Base:</span>
            {bases.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBase(b)}
                className={`flex-1 h-9 rounded-xl font-black text-sm ${
                  base === b ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {b}ⁿ
              </button>
            ))}
          </div>
        )}

        {/* From / To selectable boxes */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => { setActiveField('from'); setReplace(true) }}
            className={`rounded-2xl p-2.5 text-center border-2 ${
              activeField === 'from'
                ? 'bg-slate-800 border-sky-400 ring-2 ring-sky-400/40'
                : 'bg-slate-950 border-slate-700'
            }`}
          >
            <div className="text-[11px] font-bold text-slate-400 uppercase">From</div>
            <div className="text-2xl font-black tabular-nums">{fromStr || '—'}</div>
          </button>
          <button
            type="button"
            onClick={() => { setActiveField('to'); setReplace(true) }}
            className={`rounded-2xl p-2.5 text-center border-2 ${
              activeField === 'to'
                ? 'bg-slate-800 border-sky-400 ring-2 ring-sky-400/40'
                : 'bg-slate-950 border-slate-700'
            }`}
          >
            <div className="text-[11px] font-bold text-slate-400 uppercase">To</div>
            <div className="text-2xl font-black tabular-nums">{toStr || '—'}</div>
          </button>
        </div>

        {/* Live range preview */}
        <div className="rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2 text-center min-h-12 flex flex-col justify-center">
          {preview ? (
            <>
              <div className="text-sm font-black text-amber-300 tabular-nums">{preview.badge}</div>
              <div className="text-xs font-semibold text-slate-300 truncate tabular-nums">
                {preview.subtitle} ({preview.characters.length} blocks)
              </div>
            </>
          ) : (
            <div className="text-xs font-semibold text-slate-500">Pick From and To numbers</div>
          )}
        </div>

        {/* Numeric keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => (
            <button
              key={k}
              type="button"
              disabled={k === '✓' && !preview}
              onClick={() => pressKey(k)}
              className={`h-13 rounded-2xl text-2xl font-black active:scale-95 transition-transform disabled:opacity-30 ${
                k === '✓'
                  ? 'bg-emerald-500 text-slate-950'
                  : k === '⌫'
                    ? 'bg-slate-700 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              {k === '✓' ? '▶' : k}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function RangeCard({
  range,
  isLast,
  gradient,
  designerColors,
  onPick,
}: {
  range: RainRange
  isLast: boolean
  gradient: [string, string]
  designerColors: Record<number, string>
  onPick: () => void
}) {
  const showcase =
    range.characters[Math.min(range.characters.length - 1, Math.floor(range.characters.length * 0.65))] ??
    range.characters[0]

  return (
    <button
      type="button"
      onClick={onPick}
      data-cuberain-range={range.id}
      className={`group relative overflow-hidden rounded-3xl border-2 shadow-xl active:scale-[0.98] transition-all text-left flex flex-col bg-slate-900/70 ${
        isLast ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/20 hover:border-white/60'
      }`}
    >
      <div className="relative h-32 sm:h-36 w-full overflow-hidden">
        <PreviewCanvas character={showcase} theme={range.stageTheme} designerColors={designerColors} />
        <span
          className="absolute top-2 right-2 rounded-full px-2.5 py-0.5 text-xs font-black text-white shadow border border-white/30 tabular-nums"
          style={{ background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})` }}
        >
          {range.badge}
        </span>
        <span className="absolute bottom-2 right-2 rounded-full bg-black/55 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-extrabold text-white">
          ▶ Play
        </span>
      </div>
      <div className="px-3.5 py-2.5 bg-slate-900/95 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-base font-black text-white leading-tight truncate">{range.title}</div>
          <div className="text-xs font-semibold text-sky-200/80 mt-0.5 truncate tabular-nums">
            {range.subtitle}
          </div>
        </div>
        <span className="shrink-0 rounded-xl bg-white/10 px-2 py-0.5 text-xs font-black text-sky-200 tabular-nums">
          {range.characters.length}
        </span>
      </div>
    </button>
  )
}

/**
 * Cube Raining — Two-Stage Set → Range Selector + Full-Screen Watch Stage
 *
 * Stage 1: Pick a band Set (Cubes, Squares, Step Triangles, Powers, Factors, Rectangles, Factorials)
 * Stage 2: Pick a Range (Core, Bigger up to Trillions, Tiny Decimals down to 0.0001, or Custom Keypad)
 * Stage 3: Full-screen Watch Mode with Chaos/Rain Curve Slider & toggleable non-truncated voice labels
 */
export default function CubeRainApp({ services }: GameProps) {
  const [concert, setConcert] = useState<number | null>(null)
  const [selectedSetId, setSelectedSetId] = useState<RainSetId | null>(null)
  const [activeRange, setActiveRange] = useState<RainRange | null>(null)
  const [showKeypad, setShowKeypad] = useState(false)
  const [lastSetId, setLastSetId] = useState<string | null>(() => services.storage.get('lastSet'))
  const [lastRangeId, setLastRangeId] = useState<string | null>(() => services.storage.get('lastRange'))
  const designerColors = useMemo(() => readDesignerColors(), [])

  const selectedSet = selectedSetId ? RAIN_SET_BY_ID[selectedSetId] : null

  // Android hardware/gesture Back: Watch Mode -> Range Picker -> Set Picker -> Home
  useEffect(() => {
    if (concert !== null) return
    return services.onBack(() => {
      if (showKeypad) {
        setShowKeypad(false)
        return true
      }
      if (activeRange) {
        setActiveRange(null)
        return true
      }
      if (selectedSetId) {
        setSelectedSetId(null)
        return true
      }
      return false
    })
  }, [services, showKeypad, activeRange, selectedSetId, concert])

  const openSet = (id: RainSetId) => {
    setSelectedSetId(id)
    setLastSetId(id)
    services.storage.set('lastSet', id)
  }

  const launchRange = (range: RainRange) => {
    setShowKeypad(false)
    setActiveRange(range)
    setLastRangeId(range.id)
    services.storage.set('lastRange', range.id)
  }

  if (concert !== null) {
    return <Concert services={services} initial={concert} colors={designerColors} close={() => setConcert(null)} />
  }
  const concertCard = (
    <ConcertCard last={sideOf(Number(services.storage.get('concertSide')))} launch={setConcert} colors={designerColors} />
  )

  // Stage 3: Watch Mode
  if (activeRange) {
    return (
      <CubeRainStage
        title={activeRange.title}
        characters={activeRange.characters}
        stageTheme={activeRange.stageTheme}
        musicStyle={activeRange.musicStyle}
        onBack={() => setActiveRange(null)}
      />
    )
  }

  // Stage 2: Range Selector inside the selected Set
  if (selectedSet) {
    const core = selectedSet.ranges.filter((r) => r.tier === 'core')
    const big = selectedSet.ranges.filter((r) => r.tier === 'big')
    const tiny = selectedSet.ranges.filter((r) => r.tier === 'tiny')

    return (
      <div
        className="h-dvh overflow-hidden w-full bg-linear-to-b from-slate-900 via-sky-950 to-indigo-950 text-white flex flex-col select-none"
        data-cuberain-set-page={selectedSet.id}
      >
        <header className="shrink-0 flex items-center justify-between gap-3 px-4 pt-4 pb-2 max-w-5xl w-full mx-auto">
          <button
            type="button"
            onClick={() => setSelectedSetId(null)}
            aria-label="Back to sets"
            className="h-12 px-4 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-lg text-lg font-black active:scale-95 transition-transform"
          >
            ←
          </button>
          <div className="text-center min-w-0">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow truncate">
              {selectedSet.title}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-sky-200/90 truncate">
              {selectedSet.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKeypad(true)}
            data-cuberain-custom-btn
            className="h-11 px-3.5 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-950 shadow-lg text-xs sm:text-sm font-black active:scale-95 transition-transform shrink-0"
          >
            🔢 Any
          </button>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto px-4 py-3 pb-8 max-w-5xl w-full mx-auto flex flex-col gap-6">
          {selectedSet.id === 'cubes' && concertCard}
          {/* Core Ranges */}
          <section>
            <h2 className="text-xs font-black uppercase tracking-wider text-sky-300 mb-2.5 px-1">
              Core Ranges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {core.map((r) => (
                <RangeCard
                  key={r.id}
                  range={r}
                  isLast={lastRangeId === r.id}
                  gradient={selectedSet.gradient}
                  designerColors={designerColors}
                  onPick={() => launchRange(r)}
                />
              ))}
            </div>
          </section>

          {/* Bigger / Mega Ranges */}
          {big.length > 0 && (
            <section>
              <h2 className="text-xs font-black uppercase tracking-wider text-amber-300 mb-2.5 px-1">
                Bigger & Mega
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {big.map((r) => (
                  <RangeCard
                    key={r.id}
                    range={r}
                    isLast={lastRangeId === r.id}
                    gradient={selectedSet.gradient}
                    designerColors={designerColors}
                    onPick={() => launchRange(r)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Tiny / Decimal Ranges */}
          {tiny.length > 0 && (
            <section>
              <h2 className="text-xs font-black uppercase tracking-wider text-emerald-300 mb-2.5 px-1">
                Tiny & Decimals (Below 1)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {tiny.map((r) => (
                  <RangeCard
                    key={r.id}
                    range={r}
                    isLast={lastRangeId === r.id}
                    gradient={selectedSet.gradient}
                    designerColors={designerColors}
                    onPick={() => launchRange(r)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Custom range keypad callout */}
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => setShowKeypad(true)}
              className="h-14 px-6 rounded-2xl bg-white/10 hover:bg-white/20 border-2 border-white/25 text-white font-black text-base shadow-lg active:scale-95 transition-transform"
            >
              🔢 {selectedSet.customPrompt}
            </button>
          </div>
        </main>

        {showKeypad && (
          <CustomRangeKeypad
            set={selectedSet}
            onLaunch={launchRange}
            onClose={() => setShowKeypad(false)}
          />
        )}
      </div>
    )
  }

  // Stage 1: Set Selector Launcher (7 Band Families)
  return (
    <div
      className="h-dvh overflow-hidden w-full bg-linear-to-b from-slate-900 via-sky-950 to-indigo-950 text-white flex flex-col select-none"
      data-cuberain-launcher
    >
      <header className="shrink-0 flex items-center justify-between gap-3 px-4 pt-4 pb-2 max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={() => services.exitToHome()}
          aria-label="Home"
          className="h-12 px-4 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-lg text-lg font-black active:scale-95 transition-transform"
        >
          ←
        </button>
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow">
            🌧️ Cube Raining
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-sky-200/90">
            Pick a number set to choose your range
          </p>
        </div>
        <div className="w-12" />
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto px-4 py-3 pb-8 max-w-5xl w-full mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 content-start">
        {concertCard}
        {RAIN_SETS.map((set) => {
          const sampleRange = set.ranges[0]
          const showcase =
            sampleRange.characters[
              Math.min(sampleRange.characters.length - 1, Math.floor(sampleRange.characters.length * 0.6))
            ] ?? sampleRange.characters[0]
          const isLast = lastSetId === set.id

          return (
            <button
              key={set.id}
              type="button"
              onClick={() => openSet(set.id)}
              data-cuberain-set={set.id}
              className={`group relative overflow-hidden rounded-3xl border-2 shadow-xl active:scale-[0.98] transition-all text-left flex flex-col bg-slate-900/60 ${
                isLast ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/20 hover:border-white/60'
              }`}
            >
              <div className="relative h-36 sm:h-40 w-full overflow-hidden">
                <PreviewCanvas character={showcase} theme={set.stageTheme} designerColors={designerColors} />
                <span
                  className="absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-xs font-black text-white shadow-md border border-white/30"
                  style={{
                    background: `linear-gradient(135deg, ${set.gradient[0]}, ${set.gradient[1]})`,
                  }}
                >
                  {set.badge}
                </span>
                <span className="absolute bottom-2 right-2.5 rounded-full bg-black/55 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  {set.ranges.length} ranges →
                </span>
              </div>

              <div className="px-4 py-3 bg-slate-900/90 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-lg font-black text-white leading-tight truncate">{set.title}</div>
                  <div className="text-xs font-semibold text-sky-200/80 mt-0.5 truncate">{set.subtitle}</div>
                </div>
                <span className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1 text-xs font-black text-amber-300">
                  + Any
                </span>
              </div>
            </button>
          )
        })}
      </main>
    </div>
  )
}
