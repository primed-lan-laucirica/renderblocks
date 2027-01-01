import './sequence.css'

interface Props {
  index: number
  length: number
  caption: string
  onSeek: (index: number) => void
}

const fmt = (n: number) => n.toLocaleString('en-US')

/** For long, continuous scenes. Moving the view never changes the set. */
export function SequenceBar({ index, length, caption, onSeek }: Props) {
  return (
    <div className="rb-sequence" aria-label="Explore the lineup">
      <button type="button" aria-label="Previous character" disabled={index === 0} onClick={() => onSeek(index - 1)}>‹</button>
      <div>
        <output><b>{caption}</b> <small>{fmt(index + 1)} / {fmt(length)}</small></output>
        <input type="range" aria-label="Character position" aria-valuetext={caption} min={1} max={length} step={1}
          value={index + 1} onChange={e => onSeek(Number(e.target.value) - 1)} />
      </div>
      <button type="button" aria-label="Next character" disabled={index === length - 1} onClick={() => onSeek(index + 1)}>›</button>
    </div>
  )
}
