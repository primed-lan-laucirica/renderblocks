import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameProps, NamespacedStorage } from '@renderblocks/kernel'
import { Board } from './Board'
import { Gallery } from './Gallery'
import { Parent } from './Parent'
import { Path, type Hanging } from './Path'
import { customPage, DEFAULT_SETTINGS, GALLERY_MAX, layoutOf, PATH_V, type PageDef, type Saved, type Settings, type Stroke } from './model'
import { effect } from './speak'
import { pathTiles, problemAt, tileFromOld, type Tile } from './tiles'

function read<T>(storage: NamespacedStorage, key: string, fallback: T): T {
  try {
    const raw = storage.get(key)
    if (!raw) return fallback
    const v = JSON.parse(raw) as T
    return Array.isArray(fallback) ? (Array.isArray(v) ? v : fallback) : typeof fallback === 'object' && fallback ? { ...fallback, ...v } : v
  } catch {
    return fallback
  }
}

/** The page he is on: kept as he writes, so leaving and coming back does not lose it. */
interface Open {
  /** What the boxes ask for (a page begun for other boxes is started afresh). */
  key: string
  ink: Stroke[]
  finished: boolean
}
/** A page's key: the tile and which of its problems, and what it asks for. */
const keyOf = (mode: Settings['mode'], t: Tile, n: number, def: PageDef) => `4:${mode}:${mode === 'path' ? `${t.id}:${n}` : ''}:${def.perRow}:${def.items.join('\u0001')}`

/** His settings as kept: from before the tiles (v1.118.0), a page number on an older path opens the first tile of its stretch. */
function kept(storage: NamespacedStorage, tiles: Tile[]): Settings {
  const s = read<Settings & { set?: string }>(storage, 'settings', DEFAULT_SETTINGS)
  let raw: { level?: unknown; pathV?: unknown } = {}
  try {
    raw = (JSON.parse(storage.get('settings') ?? '{}') as typeof raw) ?? {}
  } catch {
    raw = {}
  }
  // (v1.104.0 kept a set, 1–10 or A–H, or a grown-up's own.)
  const mode = s.set ? (s.set === 'custom' ? 'custom' : 'path') : s.mode
  const tile = tiles.some((t) => t.id === s.tile) ? s.tile : typeof raw.level === 'number' && !s.set ? tileFromOld(typeof raw.pathV === 'number' ? raw.pathV : 1, raw.level, tiles) : tiles[0].id
  return { mode, tile, custom: s.set && s.set !== 'custom' ? '' : s.custom, prompt: s.prompt, advance: s.advance, answers: s.answers, pathV: PATH_V }
}

type Screen = 'path' | 'board' | 'gallery' | 'parent'

/**
 * Scribble (model.ts, tiles.ts): the tile opens on the path, at the window he
 * is on; a tap on a window opens that kind of problem, at the one he has got
 * to in its series. The gallery and the grown-ups' screen (hold the gear) are
 * on the path and on the board.
 */
function App({ services }: GameProps) {
  const { storage } = services
  const tiles = useMemo(() => pathTiles(), [])
  const [screen, setScreen] = useState<Screen>('path')
  const [settings, setSettings] = useState<Settings>(() => kept(storage, tiles))
  const [pages, setPages] = useState<Saved[]>(() => read<Saved[]>(storage, 'gallery', []))
  const [stars, setStars] = useState(() => Number(storage.get('stars')) || 0)
  // How many times each tile's whole series has been finished, and which problem of each he has got to.
  const [done, setDone] = useState<Record<string, number>>(() => read<Record<string, number>>(storage, 'tilesDone', {}))
  const [progress, setProgress] = useState<Record<string, number>>(() => read<Record<string, number>>(storage, 'progress', {}))

  const custom = useMemo(() => customPage(settings.custom), [settings.custom])
  const index = Math.max(0, tiles.findIndex((t) => t.id === settings.tile))
  const tile = tiles[index]
  const n = problemAt(tile, progress)
  const def = settings.mode === 'custom' ? custom : tile.problems[n]
  const last = settings.mode === 'custom' || n === tile.problems.length - 1
  const key = keyOf(settings.mode, tile, n, def)
  const [open, setOpen] = useState<Open>(() => read<Open>(storage, 'page', { key, ink: [], finished: false }))
  // How many pages he has begun here: a new one is a new board (its turn starts at the first box).
  const [boards, setBoards] = useState(0)
  const page = useMemo<Open>(() => (open.key === key ? open : { key, ink: [], finished: false }), [open, key])
  const lay = useMemo(() => layoutOf(def.items, def.perRow, def.cue), [def])

  useEffect(() => storage.set('settings', JSON.stringify(settings)), [storage, settings])
  useEffect(() => storage.set('gallery', JSON.stringify(pages)), [storage, pages])
  useEffect(() => storage.set('stars', String(stars)), [storage, stars])
  useEffect(() => storage.set('tilesDone', JSON.stringify(done)), [storage, done])
  useEffect(() => storage.set('progress', JSON.stringify(progress)), [storage, progress])
  useEffect(() => storage.set('page', JSON.stringify(page)), [storage, page])

  // The Android back button: from the board to the path, from the path out of the app.
  useEffect(
    () =>
      services.onBack(() => {
        if (screen === 'path') return false
        setScreen(screen === 'board' ? 'path' : 'board')
        return true
      }),
    [services, screen],
  )

  const fresh = () => {
    setOpen({ key, ink: [], finished: false })
    setBoards((v) => v + 1)
  }
  /** A problem is done: kept in the gallery; the star comes with the last of the series (or with a grown-up's own page). */
  const finish = (ink: Stroke[]) => {
    const at = Date.now()
    setOpen({ key, ink, finished: true })
    setPages((p) => [{ id: String(at), at, items: def.items, perRow: def.perRow, v: 2 as const, ...(settings.mode === 'path' ? { tile: tile.id } : {}), ...(def.cue ? { cue: def.cue } : {}), ink }, ...p].slice(0, GALLERY_MAX))
    if (!last) return effect('pop')
    if (settings.mode === 'path') setDone((d) => ({ ...d, [tile.id]: (d[tile.id] ?? 0) + 1 }))
    setStars((s) => s + 1)
    effect('celebrate')
  }
  /** On: the tile's next problem; after its last, the next tile (and this one starts again from its first). */
  const next = () => {
    if (n + 1 < tile.problems.length) setProgress((p) => ({ ...p, [tile.id]: n + 1 }))
    else {
      setProgress((p) => ({ ...p, [tile.id]: 0 }))
      if (index + 1 < tiles.length) setSettings((s) => ({ ...s, tile: tiles[index + 1].id }))
      else fresh()
    }
    setBoards((v) => v + 1)
  }
  /** The arrows by the label: back a problem; on a problem, done or not (past a tile's last, on to the next tile, with no star unless it was done). */
  const back = () => {
    setProgress((p) => ({ ...p, [tile.id]: n - 1 }))
    setBoards((v) => v + 1)
  }
  const forward = () => {
    if (page.finished || n + 1 < tile.problems.length) return next()
    setSettings((s) => ({ ...s, tile: tiles[index + 1].id }))
    setBoards((v) => v + 1)
  }
  /** A window is tapped: its tile opens where he had got to (past a problem he had already finished). */
  const openTile = (i: number) => {
    if (i >= tiles.length) setSettings((s) => ({ ...s, mode: 'custom' }))
    else {
      const t = tiles[i]
      const at = problemAt(t, progress)
      if (open.finished && open.key === keyOf('path', t, at, t.problems[at])) setProgress((p) => ({ ...p, [t.id]: (at + 1) % t.problems.length }))
      setSettings((s) => ({ ...s, mode: 'path', tile: t.id }))
    }
    setBoards((v) => v + 1)
    setScreen('board')
  }

  // The path's windows: every tile (its first problem), and a grown-up's own page at the end when there is one.
  const windows = useMemo<Hanging[]>(
    () => [
      ...tiles.map((t) => {
        const at = problemAt(t, progress)
        return { def: t.problems[0], title: t.title, done: (done[t.id] ?? 0) > 0, chip: at > 0 ? `${at + 1} / ${t.problems.length}` : `${t.problems.length}` }
      }),
      ...(custom.items.length ? [{ def: custom, title: 'My own', done: false }] : []),
    ],
    [tiles, progress, done, custom],
  )
  const at = settings.mode === 'custom' && custom.items.length ? tiles.length : index

  const extras = (
    <>
      <button type="button" onClick={() => setScreen('gallery')} className="w-12 h-12 rounded-full bg-white shadow text-xl" aria-label="My pages">
        🖼️
      </button>
      <ParentGate onOpen={() => setScreen('parent')} />
    </>
  )

  if (screen === 'gallery')
    return (
      <Shell>
        <Gallery pages={pages} stars={stars} onDelete={(id) => setPages((p) => p.filter((s) => s.id !== id))} onBack={() => setScreen('path')} />
      </Shell>
    )
  if (screen === 'parent')
    return (
      <Shell>
        <Parent
          settings={settings}
          onSettings={setSettings}
          tiles={tiles}
          progress={progress}
          onProgress={setProgress}
          onNewPage={() => {
            fresh()
            setScreen('board')
          }}
          onBack={() => setScreen('path')}
        />
      </Shell>
    )
  if (screen === 'path') return <Path windows={windows} at={at} onOpen={openTile} onExit={services.exitToHome} right={extras} />
  return (
    <Shell>
      <Board
        key={`${key}#${boards}`}
        lay={lay}
        ink={page.ink}
        onInk={(ink) => setOpen({ key, ink, finished: false })}
        prompt={settings.prompt}
        advance={settings.advance}
        answers={settings.answers}
        finished={page.finished}
        onFinished={finish}
        onAgain={fresh}
        onNext={settings.mode === 'path' ? next : undefined}
        stars={stars}
        label={settings.mode === 'path' ? tile.title : def.stage}
        series={settings.mode === 'path' ? { at: n, of: tile.problems.length } : undefined}
        last={last}
        onBack={settings.mode === 'path' && n > 0 ? back : undefined}
        onForward={settings.mode === 'path' && (n + 1 < tile.problems.length || index + 1 < tiles.length) ? forward : undefined}
        left={
          <button type="button" onClick={() => setScreen('path')} className="w-12 h-12 rounded-full bg-white shadow text-2xl font-bold" aria-label="The path">
            ←
          </button>
        }
        right={extras}
      />
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="h-dvh bg-[#EEF1F4] text-slate-900 select-none overflow-hidden">{children}</div>
}

/** Grown-ups hold the gear for a moment to open their screen (as in Trace). */
function ParentGate({ onOpen }: { onOpen: () => void }) {
  const timer = useRef(0)
  const [holding, setHolding] = useState(false)
  const stop = () => {
    window.clearTimeout(timer.current)
    setHolding(false)
  }
  return (
    <button
      type="button"
      onPointerDown={() => {
        setHolding(true)
        timer.current = window.setTimeout(() => {
          setHolding(false)
          onOpen()
        }, 1500)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      className={`w-12 h-12 rounded-full shadow text-xl transition-colors duration-[1500ms] ${holding ? 'bg-slate-400' : 'bg-white'}`}
      aria-label="For grown-ups (hold)"
    >
      ⚙️
    </button>
  )
}

export default App
