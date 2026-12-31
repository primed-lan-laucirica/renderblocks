import { memo } from 'react'
import { early } from './art/Early'
import { metal } from './art/Metals'
import { devices } from './art/Devices'
import { science } from './art/Science'
import { origins } from './art/Origins'
import { discoveries } from './art/Discoveries'

function scene(z:number) {
  return early(z) ?? metal(z) ?? devices(z) ?? science(z) ?? origins(z) ?? discoveries(z)
}

export const Picture=memo(function Picture({z}:{z:number}) {
  const viewBox=z===22 ? '-14 -20 140 136' : [62,77,83].includes(z) ? '-8 -12 128 120' : '-4 -4 120 104'
  return <svg className="pt-picture" aria-hidden="true" viewBox={viewBox} strokeLinecap="round" strokeLinejoin="round">
    {scene(z)}
  </svg>
})
