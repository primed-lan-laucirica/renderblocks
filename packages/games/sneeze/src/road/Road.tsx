import { useEffect, useMemo, useRef } from 'react'
import { WindowRoad } from './WindowRoad'
import type { Look } from '@renderblocks/designer/look'
import { drawPiece } from '../draw'
import { drawShape } from './draw'
import { count, DEPTH, high, type ChainId } from './chains'
import { NAMES, scene, stageOf, STAGES, WINDOWS, type Placed, type Window } from './windows'

/** Shapes drawn to fit a box, standing on its bottom edge (in blocks, bottom-left corners). */
export function Picture({ parts, lookFor }: { parts: Placed[]; lookFor: (n: bigint) => Look }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      // A deep shape's far side shows up and to the right of its front.
      const far = (p: Placed) => (p.shape.deep ? p.shape.length * DEPTH : 0)
      const x1 = Math.max(...parts.map((p) => p.x + p.shape.length + far(p)))
      const y1 = Math.max(...parts.map((p) => p.y + high(p.shape) + far(p)))
      // Room round them for arms and tilted corners.
      // (A big one's arms and face are as big as it is: room in proportion.)
      const scale = Math.min(w / (x1 + Math.max(2.4, 0.3 * x1)), h / (y1 + 1.6), (0.8 * h) / y1)
      for (const p of parts) {
        const cx = w / 2 + (p.x + p.shape.length / 2 - x1 / 2) * scale
        const cy = h * 0.9 - (p.y + high(p.shape) / 2) * scale
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.translate(cx, cy)
        g.rotate(p.tilt ?? 0)
        g.scale(scale, -scale)
        g.translate(-p.shape.length / 2, -high(p.shape) / 2)
        drawShape(g, p.shape, lookFor(BigInt(count(p.shape))), scale)
      }
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [parts, lookFor])
  return <canvas ref={ref} className="w-full h-full" />
}

/** Sneeze²'s window: 16 sneezes out 4 and keeps a ring of 12. */
function Squares({ lookFor }: { lookFor: (n: bigint) => Look }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      const scale = Math.min(w / 9.5, h / 6.5)
      const at = (x: number, y: number, tilt: number, side: number) => {
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.translate(w / 2 + (x - 4.2) * scale, h * 0.86 - y * scale)
        g.rotate(tilt)
        g.scale(scale, -scale)
        g.translate(-side / 2, -side / 2)
      }
      at(2, 2, 0, 4)
      drawPiece(g, 12n, 4n, 2n, { ...lookFor(12n), legs: 'none' }, scale)
      at(6.8, 3.3, 0.25, 2)
      drawPiece(g, 4n, 2n, 0n, { ...lookFor(4n), legs: 'none' }, scale)
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [lookFor])
  return <canvas ref={ref} className="w-full h-full" />
}

function Thumb({ window: win, lookFor }: { window: Window; lookFor: (n: bigint) => Look }) {
  const parts = useMemo(() => (win === 'classic' ? [] : scene(win)), [win])
  return win === 'classic' ? <Squares lookFor={lookFor} /> : <Picture parts={parts} lookFor={lookFor} />
}

/**
 * Home: the sneeze path (Lan, Nov 12: the way in is a path, as in Symbols and
 * the Story of Numbers). Every chain of sneezes is a window on one road, in
 * order, Sneeze² first; each stretch of the road is its own colour. A tap on
 * a window opens that chain's own page, where he picks what to start with.
 * Every window is open from the start (he is two and a half: a locked door
 * would end the play); a star marks the ones he has guessed right in, and the
 * one he was last in glows.
 */
export function Road({ stars, lookFor, last, onOpen, onExit }: { stars: Set<ChainId>; lookFor: (n: bigint) => Look; last: Window; onOpen: (w: Window) => void; onExit: () => void }) {
  return <WindowRoad title="Sneeze²" windows={WINDOWS} stages={STAGES} stageOf={stageOf}
    name={win=>NAMES[win]} thumb={win=><Thumb window={win} lookFor={lookFor}/>}
    starred={win=>win!=='classic' && stars.has(win)} last={last} onOpen={onOpen} onExit={onExit}/>
}
