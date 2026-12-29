import { useMemo, useRef, useState } from 'react'
import { readDesignerColors, type GameProps } from '@renderblocks/kernel'
import { Concert, ConcertCard } from './concert/Concert'
import { groups, variations, type Series } from './concert/catalog'
import { sideOf } from './concert/sequence'

export default function CubeRainApp({ services }: GameProps) {
  const [show, setShow] = useState<{ series: Series; initial: number } | null>(null)
  const colors = useMemo(() => readDesignerColors(), [])
  const scroll = useRef(0)
  const library = useRef<HTMLDivElement | null>(null)
  if (show) return <Concert services={services} {...show} colors={colors} close={() => setShow(null)} />

  const card = (series: Series) => (
    <ConcertCard key={series.id} series={series} colors={colors}
      last={sideOf(Number(services.storage.get(series.key)), series.limit)}
      launch={initial => {
        scroll.current = library.current?.scrollTop ?? 0
        setShow({ series, initial })
      }} />
  )
  return (
    <div className="cc-library" data-cuberain-launcher
      ref={el => {
        library.current = el
        if (el) el.scrollTop = scroll.current
      }}>
      <header>
        <button aria-label="Home" onClick={() => services.exitToHome()}>←</button>
        <h1>Cube Raining</h1>
      </header>
      <main>
        {groups.map(group => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            <div className="cc-grid">{group.items.map(card)}</div>
          </section>
        ))}
        <section>
          <h2>Decimals, factors and rectangles</h2>
          <div className="cc-grid">{variations.map(card)}</div>
        </section>
      </main>
    </div>
  )
}
