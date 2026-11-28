import type { GameModule } from '@renderblocks/kernel'

export const cuberainModule: GameModule = {
  id: 'cuberain',
  title: 'Cube Raining',
  tile: { color: '#0284C7', tagline: 'Dancing blocks in the rain' },
  load: () => import('./App'),
  capabilities: ['audio', 'storage'],
}
