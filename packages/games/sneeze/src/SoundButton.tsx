import { useEffect, useState } from 'react'
import { createNamespacedStorage } from '@renderblocks/kernel'
import { setEffects, silence, wake } from './sound'

const storage = createNamespacedStorage('sneeze')

export function SoundButton() {
  const [on, toggle] = useState(() => storage.get('effects') !== 'off')
  useEffect(() => {
    const hide = () => { if (document.hidden) silence() }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      silence()
    }
  }, [])
  useEffect(() => { setEffects(on) }, [on])

  return (
    <button type="button" aria-label="Music and effects" aria-pressed={on}
      className="sn-audio w-12 h-12 rounded-full bg-white/90 shadow grid place-items-center"
      onClick={() => {
        storage.set('effects', on ? 'off' : 'on')
        setEffects(!on)
        if (!on) wake()
        toggle(!on)
      }}>
      <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M2 8h4l6-5v18l-6-5H2z" />
        <path d={on ? 'M15 8q4 4 0 8m3-11q7 7 0 14' : 'M16 9l6 6m0-6-6 6'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    </button>
  )
}
