import type { GameModule } from '@renderblocks/kernel'

export const periodicModule: GameModule = {
  id: 'periodic',
  title: 'Periodic',
  tile: { color: '#3152b5', tagline: 'Explore the elements' },
  load: () => import('./App'),
  capabilities: ['audio', 'speech', 'storage'],
}
