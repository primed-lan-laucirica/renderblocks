import type { GameModule } from '@renderblocks/kernel'

export const powersModule: GameModule = {
  id: 'powers',
  title: 'Powers',
  tile: { color: '#7C3AED', tagline: 'Times itself, again and again' },
  load: () => import('./App'),
  capabilities: ['audio', 'storage'],
}
