import type { GameModule } from '@renderblocks/kernel'

export const geometryModule: GameModule = {
  id: 'geometry',
  title: 'Geometry',
  tile: { color: '#087f98', tagline: 'Turn, join and build' },
  load: () => import('./App'),
  capabilities: ['audio', 'storage'],
}
