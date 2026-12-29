import { useEffect, useRef, useState } from 'react'
import type { Series } from './catalog'

const paths = {
  back: 'M21 12H3m8-8-8 8 8 8',
  previous: 'm14 5-7 7 7 7M3 5v14',
  next: 'm8 5 7 7-7 7M19 5v14',
  play: 'M6 4v16l13-8z',
  pause: 'M8 5v14m8-14v14',
  replay: 'M3 11a9 9 0 1 0 2.8-5.6L3 8m0-6v6h6',
  music: 'M9 17V5l12-2v12M9 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0m12-2a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  voice: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  jump: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  close: 'M5 5l14 14M19 5 5 19',
  clear: 'M10 5h11v14H10l-8-7zM12 10l4 4m0-4-4 4',
}
export function Icon({ name, off }: { name: keyof typeof paths; off?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none"
      stroke="currentColor" strokeWidth={name === 'pause' ? 5 : 2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} fill={name === 'play' ? 'currentColor' : 'none'} />
      {off && <path d="M2 2l20 20" strokeWidth="3" />}
    </svg>
  )
}

export function Jump({ n, go, close, series }: {
  n: number; go: (position: number, end?: number) => void; close: () => void; series: Series
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [digits, setDigits] = useState('')
  const [from, setFrom] = useState<number>()
  const cube = series.id === 'cubes'
  const title = cube ? 'Jump to a cube' : series.title
  const value = Number(digits) - series.min + 1
  const valid = !!digits && value >= 1 && value <= series.limit
  const shortcuts = [1, 11, 21, 31, 41, 51, 61, 71, 81, 91, 100, 1000, 10_000, 100_000]
    .filter(i => i < series.limit).concat(series.limit)
  function choose(p: number) {
    if (from === undefined) go(p)
    else go(Math.min(from, p), Math.max(from, p))
  }
  function press(digit: number) {
    const next = digits === '0' ? String(digit) : digits + digit
    if (Number(next) <= series.max && (next !== '0' || series.min === 0)) setDigits(next)
  }
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])

  return (
    <dialog ref={dialog} className="cc-jump" aria-label={title} onCancel={close}
      onKeyDown={e => {
        if (/^[0-9]$/.test(e.key)) press(Number(e.key))
        if (e.key === 'Backspace') setDigits(digits.slice(0, -1))
        if (e.key === 'Enter' && valid) {
          e.preventDefault()
          choose(value)
        }
      }}>
      <div className="cc-row">
        <h2>{title}</h2>
        <button className="cc-range" onClick={() => {
          setFrom(from === undefined ? (valid ? value : n) : undefined)
          setDigits('')
        }}>{from === undefined ? 'Set end' : series.index(from) + ' → ✕'}</button>
        <button onClick={close} aria-label="Close jump menu"><Icon name="close" /></button>
      </div>
      <div className="cc-choices">
        <div className="cc-shortcuts">
          {shortcuts.map(side => (
            <button key={side} onClick={() => choose(side)}>{series.index(side)}</button>
          ))}
        </div>
        <div className="cc-pad">
          <output aria-label={cube ? 'Starting cube' : 'Position'}>{digits && !valid ? digits : series.index(valid ? value : n)}</output>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit => (
            <button key={digit} onClick={() => press(digit)}>{digit}</button>
          ))}
          <button aria-label="Erase digit" onClick={() => setDigits(digits.slice(0, -1))}><Icon name="clear" /></button>
          <button onClick={() => press(0)}>0</button>
          <button aria-label={cube ? 'Go to cube' : 'Go to number'} className="cc-go" disabled={!valid} onClick={() => choose(value)}><Icon name="play" /></button>
        </div>
      </div>
    </dialog>
  )
}
