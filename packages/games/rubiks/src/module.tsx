import type { GameModule } from '@renderblocks/kernel'

export const rubiksModule: GameModule = {
  id: 'rubiks',
  title: 'Rubiks',
  tile: {
    color: '#1850a9',
    tagline: 'Turn by turn',
    icon: <svg viewBox="0 0 60 64" height="44%" width="50%" aria-hidden="true">
      <g stroke="#142849" strokeWidth="2.4" strokeLinejoin="round">
        <path fill="#ffda4b" d="M3 15 30 2l27 13-27 13Z"/>
        <path fill="#0dce9c" d="M3 15v33l27 14V28Z"/>
        <path fill="#ff6f46" d="m30 28 27-13v33L30 62Z"/>
        <path fill="none" d="m12 11 27 13v33M21 6l27 13v34M12 53V19L39 6M21 57V24l27-13M3 26l27 13 27-13M3 37l27 14 27-14"/>
      </g>
    </svg>,
  },
  load: () => import('./App'),
  capabilities: ['camera'],
}
