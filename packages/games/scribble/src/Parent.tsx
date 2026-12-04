import { customPage, MOST_CUSTOM, plainOf, type Settings } from './model'
import { problemAt, type Tile } from './tiles'

/** For grown-ups: which tile he is on and which of its problems (or your own page), how the examples come, and how the turn passes. Kept between sessions. */
export function Parent({ settings, onSettings, tiles, progress, onProgress, onNewPage, onBack }: { settings: Settings; onSettings: (s: Settings) => void; tiles: Tile[]; progress: Record<string, number>; onProgress: (p: Record<string, number>) => void; onNewPage: () => void; onBack: () => void }) {
  const set = (patch: Partial<Settings>) => onSettings({ ...settings, ...patch })
  const chip = (on: boolean, label: string, pick: () => void, name: string) => (
    <button type="button" data-chip={name} onClick={pick} className={`h-12 px-4 rounded-xl font-bold shadow ${on ? 'bg-slate-700 text-white' : 'bg-white text-slate-500'}`}>
      {label}
    </button>
  )
  const index = Math.max(0, tiles.findIndex((t) => t.id === settings.tile))
  const tile = tiles[index]
  const n = problemAt(tile, progress)
  const here = tile.problems[n]
  const step = 'w-12 h-12 rounded-xl bg-white shadow text-2xl font-black text-slate-600 disabled:opacity-30'
  const row = 'flex flex-wrap items-center gap-2'
  const head = 'font-black text-slate-600 text-lg'
  const note = 'text-sm font-bold text-slate-400'
  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 p-2">
        <button type="button" onClick={onBack} className="w-12 h-12 rounded-full bg-white shadow text-2xl font-bold" aria-label="Back">
          ←
        </button>
        <div className="flex-1 text-center text-2xl font-black text-slate-600">For grown-ups</div>
        <div className="w-12" />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-8 flex flex-col gap-5 max-w-2xl w-full mx-auto">
        <section className="flex flex-col gap-2">
          <h2 className={head}>What to write</h2>
          <div className={row}>
            {chip(settings.mode === 'path', 'The path', () => set({ mode: 'path' }), 'path')}
            {chip(settings.mode === 'custom', 'My own', () => set({ mode: 'custom' }), 'custom')}
          </div>
          {settings.mode === 'path' && (
            <>
              <div className={row}>
                <button type="button" data-less onClick={() => set({ tile: tiles[Math.max(0, index - 1)].id })} disabled={index === 0} className={step} aria-label="One tile back">
                  −
                </button>
                <span data-level className="min-w-32 text-center text-2xl font-black tabular-nums text-slate-700">
                  Tile {index + 1} of {tiles.length}
                </span>
                <button type="button" data-more onClick={() => set({ tile: tiles[Math.min(tiles.length - 1, index + 1)].id })} disabled={index === tiles.length - 1} className={step} aria-label="One tile on">
                  +
                </button>
                <span className="font-black text-slate-500" data-tile>
                  {tile.stage}: {tile.title}
                </span>
              </div>
              <div className={row}>
                <button type="button" data-problem-less onClick={() => onProgress({ ...progress, [tile.id]: Math.max(0, n - 1) })} disabled={n === 0} className={step} aria-label="One problem back">
                  −
                </button>
                <span data-problem className="min-w-32 text-center text-2xl font-black tabular-nums text-slate-700">
                  {n + 1} of {tile.problems.length}
                </span>
                <button type="button" data-problem-more onClick={() => onProgress({ ...progress, [tile.id]: Math.min(tile.problems.length - 1, n + 1) })} disabled={n === tile.problems.length - 1} className={step} aria-label="One problem on">
                  +
                </button>
                <span className="font-black text-slate-500" data-preview>
                  {here.cue?.heading ?? here.cue?.picture ?? ''} {here.items.map(plainOf).join(' ')}
                </span>
              </div>
              <p className={note}>Each tile is one kind of problem with a series of them ({tile.problems.length} in this one), one on the board at a time; the star comes with the last. First the gaps: a word or a sum written out, with a box where a letter, a number or a word is missing (c □ t under a cat; 3 + □ = 7; □ + □ = □; 4² over 4 × 4 = □). Then boxes with their examples above: numbers, letters, bigger numbers, words, sums, and other things (the date, a sentence, a time). A box holds a whole string: 10, cat and 2+3=5 are one box each. He can also pick any tile on the path.</p>
            </>
          )}
          {settings.mode === 'custom' && (
            <>
              <input
                data-custom
                value={settings.custom}
                onChange={(e) => set({ custom: e.target.value.slice(0, MOST_CUSTOM * 3) })}
                placeholder="A date, a word, a sum…"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className="h-14 px-4 rounded-2xl bg-white shadow text-2xl font-black text-slate-700 outline-none focus:ring-4 ring-slate-300"
              />
              <p className={note}>
                Each word, number or sum is one box (spaces between them), up to {MOST_CUSTOM} ({customPage(settings.custom).items.length} now). Put part of one in [brackets] to leave a gap for it: c[a]t, 3+[4]=7. It appears as the last window on the path.
              </p>
            </>
          )}
        </section>
        <section className="flex flex-col gap-2">
          <h2 className={head}>The example for each box is…</h2>
          <div className={row}>
            {chip(settings.prompt === 'both', 'Shown and spoken', () => set({ prompt: 'both' }), 'both')}
            {chip(settings.prompt === 'shown', 'Shown', () => set({ prompt: 'shown' }), 'shown')}
            {chip(settings.prompt === 'spoken', 'Spoken', () => set({ prompt: 'spoken' }), 'spoken')}
          </div>
          <p className={note}>Shown directly above its box, never inside it. Numbers, letters, sums and words are said whole; a word with no voice clip is only shown.</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className={head}>In a gap (c □ t, 3 + □ = 7), the answer is…</h2>
          <div className={row}>
            {chip(!settings.answers, 'Left out', () => set({ answers: false }), 'answers-off')}
            {chip(settings.answers, 'Shown above the box', () => set({ answers: true }), 'answers-on')}
          </div>
          <p className={note}>Left out, he works it out from the picture, the voice or the sum: a word is said whole (cat), and a sum with "what" for the gap (three plus what equals seven).</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className={head}>The next box lights up…</h2>
          <div className={row}>
            {chip(settings.advance === 'pause', 'By itself, when he stops writing', () => set({ advance: 'pause' }), 'pause')}
            {chip(settings.advance === 'button', 'With a Next button', () => set({ advance: 'button' }), 'button')}
          </div>
        </section>
        <section>
          <button type="button" data-new onClick={onNewPage} className="h-14 px-5 rounded-2xl bg-white shadow font-black text-lg text-slate-700 active:scale-95">
            Start this page fresh
          </button>
        </section>
      </div>
    </div>
  )
}
