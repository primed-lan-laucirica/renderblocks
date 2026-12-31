import type { GameModule } from '@renderblocks/kernel'

export const decomposableModule: GameModule = {
  id: 'decomposable',
  title: 'Decomposable',
  tile: { color: '#6150cc', titleBreak: 5, tagline: 'One number, many shapes' },
  load: () => import('./App'),
  capabilities: ['audio', 'speech', 'storage'],
}
