import { useMemo, useState } from 'react'
import { ALL_SETS, defaultRange, LIMIT, MULTIPLE_SETS, POWER_SETS, rangesFor, sameRange, selectionFor, setLabel, SETS, SKIP_SETS, type NumberRange, type SetId } from './sets'

interface SelectorProps {
  set: SetId
  range: NumberRange
  cap: number
  onChange: (set: SetId, range: NumberRange) => void
  onBattle: (values: number[]) => void
  onHome: () => void
}

const fmt = (n: number) => n.toLocaleString('en-US')

export function Selector({ set, range, cap, onChange, onBattle, onHome }: SelectorProps) {
  const [editing, setEditing] = useState<'from' | 'to' | null>(null)
  const { values, range: fitted, limited } = useMemo(() => selectionFor(set, range, cap), [set, range, cap])
  const ranges = useMemo(() => rangesFor(set, cap), [set, cap])
  const isPreset = ranges.some(p => sameRange(p, range))
  const choose = (id: SetId) => {
    const preferred = defaultRange(id, cap) ?? range
    const chosen = selectionFor(id, preferred, cap)
    onChange(id, chosen.values.length ? chosen.range : rangesFor(id, cap)[0])
  }

  return (
    <div className="h-dvh overflow-y-auto bg-linear-to-b from-indigo-950 via-orange-950 to-orange-800 text-white select-none">
      <div className="max-w-3xl mx-auto px-4 py-4 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onHome}
            className="w-11 h-11 rounded-full bg-white/15 text-xl font-bold shrink-0"
            aria-label="Home"
          >
            ←
          </button>
          <h1 className="text-3xl font-black tracking-tight">🌋 LavaBlocks</h1>
        </div>

        {([
          ['Number sets', SETS],
          ['Times tables', MULTIPLE_SETS],
          ['Powers', POWER_SETS],
          ['Skip counting', SKIP_SETS],
        ] as const).map(([title, options]) => (
          <section key={title} aria-label={title}>
            <h2 className="pb-2 font-extrabold text-lg">{title}</h2>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(146px, 100%), 1fr))' }}>
              {options.map(s => (
                <button key={s.id} type="button" aria-label={s.name} aria-pressed={set === s.id} onClick={() => choose(s.id)}
                  className={`rounded-2xl px-2 py-2 text-left border-4 ${set === s.id
                    ? 'bg-orange-500 border-orange-300' : 'bg-white/10 border-transparent active:bg-white/20'}`}>
                  <div className="font-extrabold leading-tight">{s.name}</div>
                  <div className="mt-1 font-black tabular-nums leading-tight" style={{ fontSize: s.sample.length > 13 ? 14 : 19 }}>
                    {s.sample} …
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
        {/* Sets above, ranges below. */}
        <div className="h-1.5 rounded-full bg-white/30 my-2" aria-hidden />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ranges.map((p) => (
            <button
              key={`${p.from}_${p.to}`}
              type="button"
              onClick={() => onChange(set, p)}
              aria-pressed={sameRange(p, range)}
              style={{ fontSize: p.to >= 1e9 ? 14 : 17 }}
              className={`rounded-2xl px-1 py-3 font-extrabold tabular-nums border-4 ${
                sameRange(p, range) ? 'bg-orange-500 border-orange-300' : 'bg-white/10 border-transparent active:bg-white/20'
              }`}
            >
              {fmt(p.from)} to {fmt(p.to)}
            </button>
          ))}
          <div
            className={`col-span-2 sm:col-span-4 flex items-center gap-2 rounded-2xl p-2 border-4 ${
              isPreset ? 'bg-white/10 border-transparent' : 'bg-orange-500 border-orange-300'
            }`}
          >
            {(['from', 'to'] as const).map((end, i) => (
              <div key={end} className="flex-1 flex items-center gap-2 min-w-0">
                {i === 1 && <span className="text-lg font-extrabold">to</span>}
                <button
                  type="button"
                  aria-label={end === 'from' ? 'Range start' : 'Range end'}
                  onClick={() => setEditing(end)}
                  className="flex-1 min-w-0 rounded-xl bg-black/30 px-1 py-2 font-extrabold tabular-nums break-all"
                  style={{ fontSize: 'clamp(10px, 3.35vw, 18px)' }}
                >
                  {fmt(range[end])}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center text-xl font-black tabular-nums" aria-live="polite">
          {ALL_SETS.find(s => s.id === set)?.name}
          {limited ? (
            <div className="mt-2">
              <p className="text-base">This range has more than {fmt(cap)} characters.</p>
              <button type="button" className="mt-2 rounded-xl bg-white/20 px-4 py-3"
                onClick={() => onChange(set, fitted)}>Use {fmt(fitted.from)} to {fmt(fitted.to)}</button>
            </div>
          ) : (
            <div className="mt-1 text-base">
              {!values.length ? 'No numbers in this range' :
                values.length <= 4 ? values.map(n => setLabel(set, n)).join(' · ')
                  : setLabel(set, values[0]) + ' … ' + setLabel(set, values[values.length - 1])}
            </div>
          )}
        </div>
        <button
          type="button"
          disabled={limited || values.length === 0}
          onClick={() => onBattle(values)}
          className="rounded-3xl py-5 text-3xl font-black bg-orange-500 active:bg-orange-600 disabled:opacity-40 shadow-xl border-4 border-orange-300"
        >
          Battle! <span className="tabular-nums opacity-90">{!limited && '· ' + fmt(values.length)}</span>
        </button>
      </div>

      {editing && (
        <NumPad
          initial={range[editing]}
          onDone={(v) => {
            setEditing(null)
            if (v !== null) onChange(set, { ...range, [editing]: v })
          }}
        />
      )}
    </div>
  )
}

/** Large on-screen number pad with a minus key (spec 4.1). */
function NumPad({ initial, onDone }: { initial: number; onDone: (v: number | null) => void }) {
  const [text, setText] = useState(String(initial))
  const value = Number(text === '' || text === '-' ? 0 : text)
  const valid = Math.abs(value) <= LIMIT

  const press = (k: string) => {
    if (k === '⌫') setText((t) => t.slice(0, -1))
    else if (k === '−') setText((t) => (t.startsWith('-') ? t.slice(1) : `-${t}`))
    else setText((t) => (t === '0' ? k : t === '-0' ? `-${k}` : t.replace('-', '').length < 13 ? t + k : t))
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-10" onClick={() => onDone(null)}>
      <div className="w-full max-w-sm max-h-[96dvh] bg-slate-900 rounded-3xl p-3 flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
        <div
          className={`text-right text-[clamp(20px,6vh,32px)] font-black tabular-nums rounded-2xl bg-black/40 px-4 py-3 overflow-x-auto whitespace-nowrap ${
            valid ? 'text-white' : 'text-rose-400'
          }`}
        >
          {text === '' || text === '-' ? text || '0' : value.toLocaleString('en-US')}
        </div>
        <div className="grid grid-cols-3 gap-2 min-h-0">
          {['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => press(k)}
              className="h-[min(64px,12dvh)] rounded-2xl bg-white/10 active:bg-white/25 text-3xl font-extrabold text-white"
            >
              {k}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={!valid}
          onClick={() => onDone(Math.trunc(value))}
          className="h-[min(64px,12dvh)] rounded-2xl bg-orange-500 active:bg-orange-600 disabled:opacity-40 text-3xl font-black text-white"
        >
          OK
        </button>
      </div>
    </div>
  )
}
