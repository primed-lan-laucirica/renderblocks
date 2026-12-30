import type { GameModule } from '@renderblocks/kernel'

export const fractionsModule: GameModule = {
  id: 'fractions',
  title: 'Fractions',
  tile: { color: '#ac316c', tagline: 'Equal parts' },
  load: () => import('./App'),
  capabilities: ['audio', 'storage'],
}
