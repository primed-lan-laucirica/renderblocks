import type { GameModule } from '@renderblocks/kernel'

export const numlineModule: GameModule = {
  id: 'numline',
  title: 'Calc',
  tile: { color: '#FF7043', tagline: 'Your calculator, key by key' },
  load: () => import('./App'),
  capabilities: ['audio', 'storage'],
}
