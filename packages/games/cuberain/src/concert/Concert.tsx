import { useEffect, useReducer, useRef, useState, type PointerEvent } from 'react'
import type { GameProps } from '@renderblocks/kernel'
import { ConcertAudio, type SoundPrefs } from './audio'
import { Icon, Jump } from './Controls'
import { answerOf, type Series } from './catalog'
import { advance, chapter, reduce, reveal, start } from './sequence'
import { stage } from './stage'
import { weatherFor, weatherLayer } from './weather'
import './concert.css'

type Colors = Record<number, string>

export function ConcertCard({ series, last, launch, colors }: {
  series: Series; last: number; launch: (n: number) => void; colors: Colors
}) {
  const cube = series.id === 'cubes'
  const preview = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = preview.current!
    const draw = stage(canvas, colors, series)
    const paint = () => draw(series.sample, series.sample, 3, 2, 1.2, 0)
    paint()
    const observer = new ResizeObserver(paint)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [colors, series])

  return (
    <article className="cc-card" data-series={series.id}>
      <button className={cube ? 'cc-start' : 'cc-play'} onClick={() => launch(1)}
        aria-label={cube ? 'Play Cube Concert from 1 cubed' : 'Play ' + series.title}>
        <canvas ref={preview} aria-hidden="true" />
        <b>{series.title}</b>
        <small>{series.index(1)} – {series.index(series.limit)}</small>
        <i><Icon name="play" /></i>
      </button>
      {last > 1 && <button className={cube ? 'cc-resume' : 'cc-continue'} onClick={() => launch(last)}>
        Resume {series.index(last)}
      </button>}
    </article>
  )
}

export function Concert({ services, initial, close, colors, series }: GameProps & {
  series: Series; initial: number; close: () => void; colors: Colors
}) {
  const { storage } = services
  const [turn, dispatch] = useReducer(reduce, initial, at => start(at, true, series.limit))
  const { n, from, auto, queued, serial, ended, announce } = turn
  const [shown, setShown] = useState(-1)
  const [opened, setOpened] = useState(-1)
  const [jumping, setJumping] = useState(false)
  const [override, setOverride] = useState<number | null>(null)
  const weather = override ?? weatherFor(n)
  const sky = useRef<HTMLCanvasElement>(null)
  const atmosphere = useRef<ReturnType<typeof weatherLayer> | null>(null)
  const forecast = useRef({ weather, manual: false })
  useEffect(() => {
    forecast.current = { weather, manual: override !== null }
  }, [weather, override])
  const [options, setOptions] = useState<SoundPrefs>(() => ({
    music: storage.get('concertMusic') !== 'off',
    voice: storage.get('concertVoice') !== 'off',
  }))
  const canvas = useRef<HTMLCanvasElement>(null)
  const draw = useRef<ReturnType<typeof stage> | null>(null)
  const sound = useRef<ConcertAudio | null>(null)
  const clock = useRef({ time: 0, total: 0, touch: 0 })
  const press = useRef<{ id: number; peelAt: number; peeling: boolean } | null>(null)
  const page = chapter(n)
  const first = Math.max(turn.first, page.start)
  const end = Math.min(turn.limit, page.end)
  const cube = series.id === 'cubes'
  const item = cube ? 'cube' : 'number'
  const visible = shown === serial
  const peeling = opened === serial
  const term = series.at(n)
  const { value, places, base } = term
  const answer = answerOf(term)
  const detail = peeling ? term.held : term.detail
  const restarting = n === turn.limit && !auto

  useEffect(() => services.onBack(() => {
    if (jumping) setJumping(false)
    else close()
    return true
  }), [services, close, jumping])

  useEffect(() => {
    draw.current = stage(canvas.current!, colors, series)
    atmosphere.current = weatherLayer(sky.current!)
    // Audio may be unavailable on older WebViews. The visual sequence still plays.
    try {
      if (typeof AudioContext !== 'undefined') sound.current = new ConcertAudio()
    } catch {
      sound.current = null
    }
    return () => {
      sound.current?.close()
      sound.current = null
      draw.current = null
      atmosphere.current = null
    }
  }, [colors, series])

  useEffect(() => {
    storage.set('concertMusic', options.music ? 'on' : 'off')
    storage.set('concertVoice', options.voice ? 'on' : 'off')
    sound.current?.configure(ended ? { ...options, music: false } : options)
    sound.current?.resume()
  }, [options, storage, ended])

  useEffect(() => {
    storage.set(series.key, String(n))
    clock.current.time = 0
    clock.current.touch = 0
    press.current = null
    sound.current?.playCues(n, from < n, from > n)
    // Rebuilding the layer leaves the current voice and its completion time intact.
    if (announce) {
      sound.current?.startNumber(n)
      sound.current?.say(value, reveal + 0.12, places)
    }
  }, [n, from, serial, announce, storage, series, value, places])

  // Freeze the audio context and the animation together. An Android app switch
  // or a long pause in the keypad must never consume a number in the background.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let active = true
    const visibility = () => {
      if (document.hidden || jumping) {
        sound.current?.suspend()
        void lock?.release()
      } else {
        sound.current?.resume()
        if (ended) return
        void navigator.wakeLock?.request('screen').then(next => {
          if (active && !document.hidden) lock = next
          else void next.release()
        }).catch(() => {})
      }
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', visibility)
      void lock?.release()
    }
  }, [jumping, ended])

  useEffect(() => {
    if (jumping) return
    let last = performance.now()
    let raf = 0
    const sync = () => {
      last = performance.now()
      if (document.hidden && press.current) {
        if (press.current.peeling) dispatch({ type: 'rebuild' })
        press.current = null
      }
    }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const delta = Math.max(0, (now - last) / 1000)
      last = now
      if (document.hidden) return
      const t = clock.current
      t.total += delta
      const { weather, manual } = forecast.current
      atmosphere.current?.(t.total, weather, manual)
      const previous = t.time
      t.time += delta
      t.touch = Math.max(0, t.touch - delta * 2.8)
      const audio = sound.current
      if (previous < reveal && t.time >= reveal) setShown(serial)
      const pulse = audio?.pulse(t.total) ?? t.total * 2
      const finger = press.current
      if (finger && n > 1 && t.time > finger.peelAt) {
        if (!finger.peeling) {
          finger.peeling = true
          setOpened(serial)
        }
        const rewind = Math.max(0, reveal - (t.time - finger.peelAt) * 1.75)
        draw.current?.(n, n - 1, rewind, t.total, pulse, 0, true, weather)
        return
      }
      draw.current?.(n, from, t.time, t.total, pulse, t.touch, false, weather)
      if (finger) return
      const type = advance(turn, t.time, audio?.busy ?? false)
      if (type === 'elapsed' && audio?.playingCue) return
      if (type) dispatch({ type })
    }
    document.addEventListener('visibilitychange', sync)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [turn, n, from, serial, jumping])

  const toggle = (name: keyof SoundPrefs) => {
    const next = { ...options, [name]: !options[name] }
    setOptions(next)
    if (name === 'voice' && next.voice) {
      sound.current?.configure(ended ? { ...next, music: false } : next)
      sound.current?.say(value, Math.max(0, reveal - clock.current.time), places)
    }
  }

  const cue = () => {
    clock.current.touch = 1
    dispatch({ type: 'queue' })
  }

  // Pointer capture keeps the hold active even if the finger drifts.
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    press.current = { id: e.pointerId, peelAt: Math.max(reveal, clock.current.time + 0.42), peeling: false }
    clock.current.touch = 1
  }
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const finger = press.current
    if (!finger || finger.id !== e.pointerId) return
    press.current = null
    if (finger.peeling) dispatch({ type: 'rebuild' })
    else if (e.type === 'pointerup') cue()
  }

  return (
    <main className="cc" data-concert-side={n} data-series={series.id} data-playing={auto} onPointerDown={() => { if (!jumping) sound.current?.resume() }}>
      <div className="cc-sky cc-sky-0" />
      <div className="cc-sky cc-storm" style={{ opacity: Math.min(1, weather / 91),
        transitionDuration: override === null ? '1.35s' : '80ms' }} />
      <canvas className="cc-sky cc-weather" ref={sky} aria-hidden="true" />
      <header className="cc-toolbar">
        <button className="cc-key" aria-label={'Leave ' + series.title} onClick={close}><Icon name="back" /></button>
        <button className="cc-key cc-map" aria-label={'Jump to a ' + item} onClick={() => setJumping(true)}>
          <Icon name="jump" />
          <span>{cube ? series.index(first) + ' – ' + series.index(end) : series.title}</span>
        </button>
        {(['voice', 'music'] as const).map(key => (
          <button key={key} className="cc-key" onClick={() => toggle(key)}
            aria-label={key === 'voice' ? 'Spoken answers' : 'Music and effects'} aria-pressed={options[key]}>
            <Icon name={key} off={!options[key]} />
          </button>
        ))}
      </header>
      <button className="cc-equation" aria-label="Hear this answer again" disabled={!visible || !options.voice}
        onClick={() => { clock.current.touch = 1; sound.current?.say(value, 0, places) }}>
        <span className={'cc-sum' + (answer.length + base.length > 19 ? ' cc-long' : '')} style={{ fontSize: 'min(' + 143 / (answer.length + base.length + 4) + 'vw, 8.4dvh, 84px)',
          '--fit': 92 / (answer.length + base.length + 4) + 'vw',
          '--stack': 135 / (Math.max(answer.length, base.length) + 3) + 'vw' } as React.CSSProperties}>
          <span>{base}</span><span className="cc-equals">=</span>
          {visible ? <strong key={serial}>{answer}</strong> : <span className="cc-wait">···</span>}
        </span>
        <span className="cc-factors" style={{ fontSize: 'min(' + 122 / (detail.length + 1) + 'vw, clamp(13px, 2.9dvh, 28px))' }}>{detail}</span>
      </button>
      <button className="cc-scene" aria-label={cube ? 'Tap for next cube or hold to take the layer apart' : 'Tap for next number or hold to explore'}
        onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
        onContextMenu={e => e.preventDefault()} onClick={e => { if (e.detail === 0) cue() }}>
        <canvas ref={canvas} aria-hidden="true" />
      </button>
      <div className="cc-forecast" role="group" aria-label="Weather">
        <svg viewBox="0 0 24 24" aria-hidden="true" stroke="#ffdc6b" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.5" fill="#ffdc6b" />
          <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
        </svg>
        <input type="range" min="0" max="100" value={weather} aria-label="Storm intensity"
          aria-valuetext={weather + '% ' + (override === null ? 'automatic' : 'manual')}
          onChange={e => setOverride(e.currentTarget.valueAsNumber)} />
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="#c4dafa">
          <path d="M5 15a5 5 0 1 1 1-10 6.5 6.5 0 0 1 12 2 4 4 0 1 1 1 8h-2l-2-4h-5l-3 4Z" />
          <path fill="#ffdc6b" d="M11 11h5l-3 5h3l-8 8 2-6H7Z" />
        </svg>
        <button aria-pressed={override === null} aria-label="Automatic weather" onClick={() => setOverride(null)}>Auto</button>
      </div>
      <footer className="cc-foot">
        <div className="cc-steps" aria-hidden="true">
          {Array.from({ length: end - first + 1 }, (_, i) => <i key={i} className={i + first === n ? 'here' : i + first < n ? 'done' : ''} />)}
        </div>
        <div className="cc-controls">
          <button className="cc-key" disabled={n === turn.first} onClick={() => dispatch({ type: 'back' })} aria-label={'Previous ' + item}>
            <Icon name="previous" />
          </button>
          <button className="cc-key" aria-label={'Replay this ' + item} onClick={() => dispatch({ type: 'replay' })}>
            <Icon name="replay" />
          </button>
          <button className="cc-key cc-auto" aria-label={auto ? 'Pause on this ' + item : restarting ? 'Play from the beginning' : 'Play automatically'}
            onClick={() => dispatch({ type: 'toggle' })}>
            <Icon name={auto ? 'pause' : 'play'} />
          </button>
          <button className={'cc-key cc-next' + (queued ? ' cc-queued' : '')}
            aria-label={n === turn.limit ? 'Return to first ' + item : 'Next ' + item} onClick={() => dispatch({ type: 'next' })}>
            <Icon name={n === turn.limit ? 'replay' : 'next'} />
          </button>
        </div>
      </footer>
      {jumping && <Jump n={n} series={series} close={() => setJumping(false)} go={(value, limit) => {
        dispatch({ type: 'jump', n: value, limit: limit ?? series.limit, first: limit ? value : 1 })
        setJumping(false)
      }} />}
    </main>
  )
}
