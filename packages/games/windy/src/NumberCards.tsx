import { useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { fromKey, memberKey, type Character } from './characters'
import type { SetId } from './sets'

// Native scrolling over the full list. Only the nearby rows need canvases
// or buttons. Measure the real CSS tracks so rotation and font changes agree
// with the scroll extent, including the incomplete last row.
function useWindow(ref: RefObject<HTMLDivElement | null>, count: number, horizontal: boolean) {
  const [span, setSpan] = useState({ start: 0, end: 60, before: 0, after: 0 })
  const small = count <= 200
  useLayoutEffect(() => {
    const el = ref.current
    const scroll = horizontal ? el : el?.closest<HTMLElement>('.wy-scroll')
    if (small || !el || !scroll) return
    const update = () => {
      const first = el.querySelector('button')
      if (!first) return
      const css = getComputedStyle(el)
      const columns = horizontal ? 1 : css.gridTemplateColumns.split(' ').length
      const gap = parseFloat(horizontal ? css.columnGap : css.rowGap)
      const box = first.getBoundingClientRect()
      const stride = (horizontal ? box.width : box.height) + gap
      if (!stride) return
      const offset = horizontal ? el.scrollLeft : scroll.getBoundingClientRect().top - el.getBoundingClientRect().top
      const size = horizontal ? el.clientWidth : scroll.clientHeight
      const rows = Math.ceil(count / columns)
      const start = Math.max(0, Math.min(rows - 1, Math.floor(offset / stride) - 3))
      const end = Math.min(rows, Math.max(start + 1, Math.ceil((offset + size) / stride) + 3))
      const before = start * stride, after = (rows - end) * stride
      setSpan(old => old.start === start * columns && old.end === end * columns && old.before === before && old.after === after
        ? old : { start: start * columns, end: end * columns, before, after })
    }
    const watch = new ResizeObserver(update)
    watch.observe(scroll)
    if (el !== scroll) watch.observe(el)
    scroll.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      watch.disconnect()
      scroll.removeEventListener('scroll', update)
    }
  }, [ref, count, horizontal, small])
  if (small || span.start >= count) return { start: 0, end: small ? count : 60, before: 0, after: 0 }
  return span
}

export function NumberCards({ set, numbers, wide, card }: { set: SetId; numbers: number[]; wide: boolean; card: (c: Character) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { start, end, before, after } = useWindow(ref, numbers.length, false)
  const cards = useMemo(() => numbers.slice(start, end).map(n => fromKey(memberKey(set, n), [])!), [set, numbers, start, end])
  return (
    <div className="wy-grid" ref={ref} data-wide={wide} data-count={numbers.length}
      style={{ paddingTop: before, paddingBottom: after, overflowAnchor: 'none' }}>
      {cards.map(card)}
    </div>
  )
}

export function LineupStrip({ line, cast, chip }: {
  line: RefObject<HTMLDivElement | null>
  cast: string[]
  chip: (key: string, i: number) => ReactNode
}) {
  const { start, end, before, after } = useWindow(line, cast.length, true)
  return (
    <div className="wy-list" ref={line} data-long={cast.length > 200}>
      {cast.length === 0 && <span>Tap a character to add it</span>}
      {before > 0 && <i style={{ flex: '0 0 calc(' + before + 'px - var(--gap))' }} />}
      {cast.slice(start, end).map((key, i) => chip(key, start + i))}
      {after > 0 && <i style={{ flex: '0 0 calc(' + after + 'px - var(--gap))' }} />}
    </div>
  )
}
