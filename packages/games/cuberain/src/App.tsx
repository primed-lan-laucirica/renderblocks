import { useMemo, useRef, useState } from 'react'
import { readDesignerColors, type GameProps } from '@renderblocks/kernel'
import { Concert, ConcertCard } from './concert/Concert'
import { groups, type Series } from './concert/catalog'
import { sideOf } from './concert/sequence'

export default function CubeRainApp({ services }: GameProps) {
  const [show, setShow] = useState<{ series: Series; initial: number } | null>(null)
  const colors = useMemo(() => readDesignerColors(), [])
  const scroll = useRef(0)
  if (show) return <Concert services={services} {...show} colors={colors} close={() => setShow(null)} />

  const card = (series: Series) => (
    <ConcertCard key={series.id} series={series} colors={colors}
      last={sideOf(Number(services.storage.get(series.key)), series.limit)}
      launch={initial => setShow({ series, initial })} />
  )
  return (
    <div className="cc-library" data-cuberain-launcher
      ref={el => { if (el) el.scrollTop = scroll.current }}
      onScroll={event => { scroll.current = event.currentTarget.scrollTop }}>
      <header>
        <button aria-label="Home" onClick={() => services.exitToHome()}>←</button>
        <h1>Cube Raining</h1>
      </header>
      <main>
        {groups.slice(0, 1).map(group => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            <div className="cc-grid">{group.items.map(card)}</div>
          </section>
        ))}
      </main>
    </div>
  )
}
