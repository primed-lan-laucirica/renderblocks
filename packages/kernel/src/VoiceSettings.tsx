import { useEffect, useRef, useState, type RefObject } from 'react'
import { NumberReader, numberVoice, reading, setNumberVoice, type NumberVoice } from './numberReader'

const options = [
  { id: 'classic', name: 'Classic', description: 'Child voice, slower pace' },
  { id: 'quick', name: 'Quick', description: 'Adult voice, faster pace' },
] as const

export function VoiceSettings({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const [selected, setSelected] = useState(numberVoice)
  const preview = useRef<{ ctx: AudioContext; reader: NumberReader } | null>(null)

  function stopPreview() {
    if (!preview.current) return
    preview.current.reader.close()
    void preview.current.ctx.close()
    preview.current = null
  }

  useEffect(() => {
    const hide = () => { if (document.hidden) stopPreview() }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stopPreview()
    }
  }, [])

  function choose(voice: NumberVoice) {
    setNumberVoice(voice)
    setSelected(voice)
    if (typeof AudioContext === 'undefined') return
    const ctx = preview.current?.ctx ?? new AudioContext()
    preview.current?.reader.close()
    const reader = new NumberReader(ctx, voice)
    preview.current = { ctx, reader }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    reader.speak(reading(64, 0, voice))
  }

  return (
    <>
      <button type="button" aria-label="Settings" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}
        className="fixed right-3 top-3 grid size-12 place-items-center rounded-full bg-white/80 text-slate-700 shadow-sm active:scale-95">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M10 2h4l.6 2.6 2.1 1.2 2.6-.7 2 3.5-1.9 1.9v3l1.9 1.9-2 3.5-2.6-.7-2.1 1.2L14 22h-4l-.6-2.6-2.1-1.2-2.6.7-2-3.5 1.9-1.9v-3L2.7 8.6l2-3.5 2.6.7 2.1-1.2Z" />
          <circle cx="12" cy="12" r="3.5" />
        </svg>
      </button>
      <dialog ref={dialog} aria-labelledby="voice-title" onClose={stopPreview}
        className="m-auto w-96 max-w-[92vw] max-h-[94dvh] rounded-3xl bg-white text-slate-800 shadow-xl backdrop:bg-slate-950/45"
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="p-6 [@media(max-height:450px)]:p-3">
          <h2 id="voice-title" className="text-2xl font-extrabold">Number voice</h2>
          <p className="mt-1 font-semibold text-slate-600">Fractions, Powers, Sneeze² and Cube Raining</p>
          <div className="mt-5 grid gap-3 [@media(max-height:450px)]:mt-2">
            {options.map(({ id, name, description }) => (
              <button key={id} type="button" aria-label={name} aria-pressed={selected === id} onClick={() => choose(id)}
                className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 p-3 text-left aria-pressed:border-violet-600 aria-pressed:bg-violet-50 aria-pressed:text-violet-800 [@media(max-height:450px)]:py-1">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" className="shrink-0">
                  <path d="M3 8h4l6-5v18l-6-5H3z" />
                  <path d="M16 8q4 4 0 8m3-11q7 7 0 14" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                </svg>
                <span className="flex-1">
                  <span className="block text-lg font-extrabold">{name}</span>
                  <span className="block text-sm font-medium text-slate-600">{description}</span>
                </span>
                {selected === id && <span aria-hidden="true" className="text-xl font-black">✓</span>}
              </button>
            ))}
          </div>
          <p className="my-4 text-sm text-slate-600 [@media(max-height:450px)]:my-2">Tap a voice to hear 64 and select it.</p>
          <button type="button" onClick={() => dialog.current?.close()}
            className="h-12 w-full rounded-2xl bg-violet-600 text-lg font-extrabold text-white active:bg-violet-700">Done</button>
        </div>
      </dialog>
    </>
  )
}
