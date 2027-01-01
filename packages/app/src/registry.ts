import { blocksModule } from '@renderblocks/blocks/module'
import { shapesModule } from '@renderblocks/shapes/module'
import { combosModule } from '@renderblocks/combos/module'
import { addModule } from '@renderblocks/add/module'
import { subtractModule } from '@renderblocks/subtract/module'
import { timesModule } from '@renderblocks/times/module'
import { divideModule } from '@renderblocks/divide/module'
import { calendarModule } from '@renderblocks/calendar/module'
import { base10Module } from '@renderblocks/base10/module'
import { decomposableModule } from '@renderblocks/decomposable/module'
import { periodicModule } from '@renderblocks/periodic/module'
import { fractionsModule } from '@renderblocks/fractions/module'
import { rubiksModule } from '@renderblocks/rubiks/module'
import { geometryModule } from '@renderblocks/geometry/module'
import { graphModule } from '@renderblocks/graph/module'
import { numlineModule } from '@renderblocks/numline/module'
import { giftedModule } from '@renderblocks/gifted/module'
import { lavaModule } from '@renderblocks/lava/module'
import { wordsModule } from '@renderblocks/words/module'
import { magcubesModule } from '@renderblocks/magcubes/module'
import { traceModule } from '@renderblocks/trace/module'
import { skateModule } from '@renderblocks/skate/module'
import { sortModule } from '@renderblocks/sort/module'
import { progressModule } from '@renderblocks/progress/module'
import { story5Module } from '@renderblocks/story5/module'
import { symbolsModule } from '@renderblocks/symbols/module'
import { designerModule } from '@renderblocks/designer/module'
import { windyModule } from '@renderblocks/windy/module'
import { sneezeModule } from '@renderblocks/sneeze/module'
import { powersModule } from '@renderblocks/powers/module'
import { paintModule } from '@renderblocks/paint/module'
import { scribbleModule } from '@renderblocks/scribble/module'
import { cuberainModule } from '@renderblocks/cuberain/module'
import { proximalModule } from '@renderblocks/proximal/module'
import type { GameModule, UpcomingGame } from '@renderblocks/kernel'

export const games: GameModule[] = [
  blocksModule,
  shapesModule,
  combosModule,
  addModule,
  subtractModule,
  timesModule,
  divideModule,
  calendarModule,
  decomposableModule,
  periodicModule,
  fractionsModule,
  rubiksModule,
  geometryModule,
  graphModule,
  numlineModule,
  giftedModule,
  lavaModule,
  wordsModule,
  magcubesModule,
  base10Module,
  traceModule,
  scribbleModule,
  skateModule,
  sortModule,
  story5Module,
  symbolsModule,
  designerModule,
  windyModule,
  sneezeModule,
  powersModule,
  cuberainModule,
  paintModule,
  proximalModule,
  progressModule,
]

export const upcoming: UpcomingGame[] = []
