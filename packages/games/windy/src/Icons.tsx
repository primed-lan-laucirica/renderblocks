/** The same symbols on Android and desktop, even without an emoji font. */
const paths = {
  back: 'M20 12H4m8-8-8 8 8 8',
  wind: 'M2 8h11a3.1 3.1 0 1 0-3.1-3.1M4 12h15a3 3 0 1 0-2.4-4.8M2 16h11a3 3 0 1 1-3 3',
  people: 'M10 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M3 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1H3m13-15a3.2 3.2 0 0 1 0 6m2 3q4 1 4 6h-1',
  crown: 'm2 6 5.6 4L12 3l4.4 7L22 6l-2.2 11H4.2L2 6m3 14h14',
  plus: 'M4 12h16M12 4v16',
  cross: 'M5 5l14 14M5 19 19 5',
  erase: 'M8 5h13v14H8l-6-7 6-7m3 4 6 6m-6 0 6-6',
  tick: 'M4 12l5 5L20 6',
}
export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
}
