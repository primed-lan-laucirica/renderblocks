import { useEffect, useMemo, useState } from 'react'
import type { GameProps, NamespacedStorage } from '@renderblocks/kernel'
import type { KeyId } from './calc/keys'
import { press, START, view, type Calc } from './calc/machine'
import { Calculator } from './Calculator'
import { answerOf, DECKS, type Card, type Deck } from './decks'
import { Road, type Hanging } from './Road'
import { playEffect } from './sounds'
import { Strip } from './Strip'
import { blank, helpOf, nextKey, placeOf, tidy, trackOf, type Track } from './track'
import { writtenAnswer } from './notation'
import { colourOf } from './stages'
import { Written } from './Written'

function read<T extends object>(storage: NamespacedStorage, key: string, fallback: T): T {
  try {
    const v = JSON.parse(storage.get(key) ?? 'null') as T | null
    return v && typeof v === 'object' ? { ...fallback, ...v } : fallback
  } catch {
    return fallback
  }
}

/** The plain calculator, with no deck beside it. */
const FREE = 'calculator'

/** The calculator, and (with a card up) where he is in its keys and whether it has been turned over. */
interface Bench {
  calc: Calc
  track: Track | null
  place: number
  /** The card is turned over: its answer shows. For a card of chance, the answer is his calculator's own. */
  turned: boolean
  chance: string
  /** The plain calculator's paper tape: each sum worked out, newest last. */
  tape: { top: string; bottom: string }[]
}

const begin = (calc: Calc, card: Card | null): Bench => {
  const c = card ? tidy(calc) : calc
  return { calc: c, track: card ? trackOf(card, c) : null, place: 0, turned: false, chance: '', tape: [] }
}

/**
 * Calc: his calculator, the TI-30X IIS, key for key, and decks of cards to
 * work with it. It opens on the road of decks; a deck is one kind of thing
 * the calculator does, a card a sum and the keys for it. The calculator is
 * a tool: every key always does what the real one does, nothing is marked
 * right or wrong, and nothing but key clicks is heard. A card turns over to
 * show its answer when he has worked it (or asks); what is on his display
 * is his to compare.
 */
function App({ services }: GameProps) {
  const { storage } = services
  const [screen, setScreen] = useState<'road' | 'calc'>('road')
  const [at, setAt] = useState<string>(() => {
    const id = storage.get('at')
    return id && (id === FREE || DECKS.some((d) => d.id === id)) ? id : DECKS[0].id
  })
  const [progress, setProgress] = useState<Record<string, number>>(() => read(storage, 'progress', {}))
  const [done, setDone] = useState<Record<string, number>>(() => read(storage, 'done', {}))
  /** The keys of a sum-only card are shown once he asks. */
  const [asked, setAsked] = useState(false)

  const deck: Deck | null = at === FREE ? null : (DECKS.find((d) => d.id === at) ?? DECKS[0])
  const index = deck ? Math.min(progress[deck.id] ?? 0, deck.cards.length - 1) : 0
  const card = deck ? deck.cards[index] : null
  const [bench, setBench] = useState<Bench>(() => begin(START, card))

  useEffect(() => storage.set('at', at), [storage, at])
  useEffect(() => storage.set('progress', JSON.stringify(progress)), [storage, progress])
  useEffect(() => storage.set('done', JSON.stringify(done)), [storage, done])

  // The Android back button: from the calculator to the road, from the road out of the app.
  useEffect(
    () =>
      services.onBack(() => {
        if (screen === 'road') return false
        setScreen('road')
        return true
      }),
    [services, screen],
  )

  /** A new card is up: the line is cleared for it (memories, settings and earlier entries stay). */
  const deal = (c: Card | null) => {
    setBench((b) => begin(b.calc, c))
    setAsked(false)
  }
  const go = (d: Deck, i: number) => {
    setAt(d.id)
    setProgress((p) => ({ ...p, [d.id]: i }))
    deal(d.cards[i])
  }

  const onPress = (key: KeyId) => {
    playEffect('click', 0.5)
    setBench((b) => {
      const calc = press(b.calc, key)
      const worked = key === 'enter' && calc.done
      if (!card) {
        const v = view(calc)
        return { ...b, calc, tape: worked ? [...b.tape, { top: v.top.join(''), bottom: v.bottom }].slice(-30) : b.tape }
      }
      let track = b.track ?? trackOf(card, b.calc)
      let place = placeOf(track, calc, b.place)
      // Off on his own, and the line is clear again: the run of keys starts from here.
      if (place < 0 && blank(calc)) {
        track = trackOf(card, calc)
        place = 0
      }
      const goal = card.at ?? card.keys.length
      const there = place >= goal
      // The card turns over when he has worked it: by its keys, or his own way (an answer, or an error, on ENTER).
      const turned = b.turned || there || (place < 0 && key === 'enter' && (calc.done || !!calc.error))
      return { ...b, calc, track, place, turned, chance: there && !b.turned ? view(calc).bottom : b.chance }
    })
  }

  /** On: the deck's next card; after its last, the next deck (and this one starts again from its first). */
  const next = () => {
    if (!deck) return
    if (index + 1 < deck.cards.length) return go(deck, index + 1)
    setDone((d) => ({ ...d, [deck.id]: (d[deck.id] ?? 0) + 1 }))
    setProgress((p) => ({ ...p, [deck.id]: 0 }))
    const after = DECKS[DECKS.indexOf(deck) + 1]
    if (after) go(after, progress[after.id] ?? 0)
    else {
      deal(deck.cards[0])
      setScreen('road')
    }
  }
  const back = () => deck && index > 0 && go(deck, index - 1)

  /** A window is tapped: the calculator on its own, or a deck where he had got to. */
  const open = (i: number) => {
    if (i === 0) {
      setAt(FREE)
      deal(null)
    } else {
      const d = DECKS[i - 1]
      go(d, Math.min(progress[d.id] ?? 0, d.cards.length - 1))
    }
    setScreen('calc')
  }

  const windows = useMemo<Hanging[]>(
    () => [
      { stage: 'Calculator', title: 'Calculator', sum: '7 8 9 ÷\n4 5 6 ×', done: false },
      ...DECKS.map((d) => {
        const i = progress[d.id] ?? 0
        return { stage: d.stage, title: d.title, sum: d.cards[0].sum, done: (done[d.id] ?? 0) > 0, chip: i > 0 ? `${i + 1} / ${d.cards.length}` : `${d.cards.length}` }
      }),
    ],
    [progress, done],
  )

  if (screen === 'road') return <Road windows={windows} at={deck ? DECKS.indexOf(deck) + 1 : 0} onOpen={open} onExit={services.exitToHome} />

  const help = deck ? helpOf(index, deck.cards.length) : 'sum'
  const lit = card && help === 'glow' ? nextKey(card, bench.place) : null
  const showKeys = !!card && (help !== 'sum' || asked)
  const answer = card ? (card.open ? bench.chance : answerOf(card)) : ''
  const colour = deck ? colourOf(deck.stage) : colourOf('Calculator')
  const round = 'w-12 h-12 rounded-full bg-white shadow text-2xl font-bold text-slate-700 shrink-0 disabled:opacity-30'

  return (
    <div className="h-dvh overflow-hidden select-none bg-[#EEF1F4] text-slate-900 flex flex-col landscape:flex-row">
      <div className="flex-1 min-w-0 min-h-0 flex flex-col p-3 gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setScreen('road')} className={round} aria-label="The road">
            ←
          </button>
          <div className="flex-1 min-w-0 flex items-center justify-center gap-2 font-black text-slate-700">
            <span className="truncate rounded-full px-3 py-1 text-white text-base" style={{ background: colour }} data-deck={deck?.id ?? FREE}>
              {deck ? deck.title : 'Calculator'}
            </span>
            {deck && (
              <span className="text-sm text-slate-400 tabular-nums whitespace-nowrap" data-count>
                {index + 1} / {deck.cards.length}
              </span>
            )}
          </div>
          {deck && (
            <>
              <button type="button" onClick={back} disabled={index === 0} className={round} aria-label="The card before">
                ‹
              </button>
              <button type="button" onClick={next} className={round} aria-label="The card after">
                ›
              </button>
            </>
          )}
        </div>

        {card ? (
          <>
            <button
              type="button"
              data-card={card.sum}
              data-turned={bench.turned || undefined}
              onClick={() => (bench.turned ? next() : setBench((b) => ({ ...b, turned: true, chance: b.chance || view(b.calc).bottom })))}
              aria-label={bench.turned ? 'The next card' : 'Turn the card over'}
              className="flex-1 min-h-0 rounded-3xl bg-white shadow flex flex-col items-center justify-center gap-[4%] px-4 py-3 overflow-hidden"
              style={{ border: `4px solid ${colour}` }}
            >
              <Written sum={card.sum} className="font-extrabold text-slate-700 text-center tabular-nums" style={{ fontSize: `clamp(24px, min(${card.sum.length > 22 ? 5 : card.sum.length > 12 ? 7 : 10}vmin, ${card.sum.length > 22 ? 7 : 12}dvh), 96px)`, lineHeight: 1.15 }} />
              <span className="font-extrabold tabular-nums" style={{ fontSize: 'clamp(24px, min(9vmin, 11dvh), 88px)', lineHeight: 1.1 }} data-answer={bench.turned ? answer : undefined}>
                <span className="text-slate-400">= </span>
                {bench.turned ? <Written sum={writtenAnswer(answer)} className="text-teal-600" /> : <span className="text-slate-300">?</span>}
              </span>
            </button>
            <div className="shrink-0 min-h-16 flex items-center justify-center" data-help={help}>
              {showKeys ? (
                <Strip keys={card.keys} place={bench.place} from={card.at} size={card.keys.length > 26 ? 30 : card.keys.length > 14 ? 36 : 44} />
              ) : (
                <button type="button" onClick={() => setAsked(true)} className="rounded-full bg-white shadow px-5 py-2 font-black text-slate-500" aria-label="Show the keys">
                  ⌨ keys
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 min-h-0 rounded-3xl bg-white shadow overflow-hidden flex flex-col justify-end p-4 gap-1" style={{ border: `4px solid ${colour}` }} data-tape={bench.tape.length} aria-label="The tape">
            {bench.tape.map((t, i) => (
              <div key={i} className="flex items-baseline justify-between gap-4 font-bold tabular-nums text-slate-500 text-xl" style={{ fontFamily: 'ui-monospace, Menlo, monospace', opacity: 0.35 + (0.65 * (i + 1)) / bench.tape.length }}>
                <span className="truncate">{t.top}</span>
                <span className="text-slate-800 whitespace-nowrap">{t.bottom}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="shrink-0 p-3 landscape:h-full landscape:aspect-[100/178] portrait:h-[58%] portrait:w-full">
        <Calculator v={view(bench.calc)} onPress={onPress} lit={lit?.id ?? null} litAbove={lit?.above ?? false} />
      </div>
    </div>
  )
}

export default App
