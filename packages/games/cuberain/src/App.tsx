import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CubeRainStage,
  RAIN_SERIES,
  drawDancingCharacter,
  drawRainBackdrop,
  drawRainOverlay,
  readDesignerColors,
  type GameProps,
  type RainSeries,
} from '@renderblocks/kernel'

/**
 * Live 2.5D animated preview canvas inside each Series Launcher card
 * (shows the series' signature backdrop, falling rain, and bouncing showcase block).
 */
function SeriesPreviewCanvas({
  series,
  designerColors,
}: {
  series: RainSeries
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
    // Pick an iconic showcase character from the series (e.g. 64/343/1000/16/120)
    const showcase =
      series.characters[Math.min(series.characters.length - 1, Math.floor(series.characters.length * 0.6))] ??
      series.characters[0]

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
          chaos: 0.48,
          beatPulse: pulse,
          lightningFlash: 0,
          theme: series.stageTheme,
        })
        drawDancingCharacter(
          ctx,
          showcase,
          w * 0.5,
          h * 0.54,
          Math.min(w * 0.56, h * 0.64),
          t,
          0.45,
          pulse,
          designerColors,
          { compact: true },
        )
        drawRainOverlay(ctx, w, h, t, 0.52, 0, series.stageTheme)
      }
      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [series, designerColors])

  return <canvas ref={ref} className="h-full w-full block" />
}

/**
 * Cube Raining — Standalone RenderBlocks App
 *
 * Single-level Series Card Launcher (modeled on Sneeze²):
 * tap any series card to jump straight into Watch Mode with the bottom Chaos / Rain curve slider.
 */
export default function CubeRainApp({ services }: GameProps) {
  const [activeSeries, setActiveSeries] = useState<RainSeries | null>(null)
  const designerColors = useMemo(() => readDesignerColors(), [])

  // Android hardware/gesture back button: leave Watch Mode -> Series Launcher -> Home
  useEffect(() => {
    return services.onBack(() => {
      if (activeSeries) {
        setActiveSeries(null)
        return true
      }
      return false
    })
  }, [services, activeSeries])

  if (activeSeries) {
    return (
      <CubeRainStage
        title={activeSeries.title}
        characters={activeSeries.characters}
        stageTheme={activeSeries.stageTheme}
        musicStyle={activeSeries.musicStyle}
        onBack={() => setActiveSeries(null)}
      />
    )
  }

  return (
    <div
      className="min-h-dvh w-full bg-linear-to-b from-slate-900 via-sky-950 to-indigo-950 text-white flex flex-col select-none"
      data-cuberain-launcher
    >
      {/* Clean top bar */}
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
            Tap a band to watch them dance in the rain!
          </p>
        </div>
        <div className="w-12" />
      </header>

      {/* Single-level Series Card Grid */}
      <main className="flex-1 px-4 py-3 pb-6 max-w-5xl w-full mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 content-center">
        {RAIN_SERIES.map((series) => (
          <button
            key={series.id}
            type="button"
            onClick={() => setActiveSeries(series)}
            data-cuberain-series={series.id}
            className="group relative overflow-hidden rounded-3xl border-2 border-white/20 shadow-xl hover:border-white/60 active:scale-[0.98] transition-all text-left flex flex-col bg-slate-900/60"
          >
            {/* Live animated 2.5D preview */}
            <div className="relative h-36 sm:h-40 w-full overflow-hidden">
              <SeriesPreviewCanvas series={series} designerColors={designerColors} />
              <span
                className="absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-xs font-black text-white shadow-md border border-white/30"
                style={{
                  background: `linear-gradient(135deg, ${series.gradient[0]}, ${series.gradient[1]})`,
                }}
              >
                {series.badge}
              </span>
              <span className="absolute bottom-2 right-2.5 rounded-full bg-black/55 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                ▶ Play
              </span>
            </div>

            {/* Card footer */}
            <div className="px-4 py-3 bg-slate-900/90 flex items-center justify-between gap-2">
              <div>
                <div className="text-lg font-black text-white leading-tight">{series.title}</div>
                <div className="text-xs font-semibold text-sky-200/80 mt-0.5">{series.subtitle}</div>
              </div>
              <span className="shrink-0 rounded-xl bg-white/10 px-2.5 py-1 text-xs font-black text-sky-200 tabular-nums">
                {series.characters.length}
              </span>
            </div>
          </button>
        ))}
      </main>
    </div>
  )
}
