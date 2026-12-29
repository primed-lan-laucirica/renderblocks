export { KernelApp } from './KernelApp'
export { createNamespacedStorage } from './services/storage'
export { createProgressLog, readAll } from './services/progress'
export type {
  GameCapability,
  GameModule,
  GameProps,
  GameServices,
  GameTile,
  NamespacedStorage,
  ProgressEvent,
  ProgressLog,
  UpcomingGame,
} from './types'
export {
  numberToClips,
  playClips,
  speakNumber,
  speakEquation,
  speakEquationPrompt,
  speakMathQuestion,
  speakClip,
  stopSpeech,
  OPERATOR_CLIP,
} from './numberSpeech'
export { NumberReader, numberVoice, reading, decimalReading, type NumberVoice } from './numberReader'

// Shared Learning Frontier & Validation Quizlets (used by Kernel, Progress, and Proximal)
export {
  SUBJECTS,
  SUBJECT_BY_ID,
  LEVEL_BANDS,
  BAND_BY_ID,
  CONCEPTS,
  CONCEPT_BY_ID,
  CONCEPT_DAG,
  DAG_BY_ID,
} from './frontier/taxonomy'
export type {
  SubjectId,
  LevelBandId,
  ConceptId,
  ConceptOverride,
  SubjectMeta,
  LevelBandMeta,
  ConceptMeta,
  ConceptDagNode,
} from './frontier/taxonomy'
export {
  MIN_INTENTIONAL_MS,
  SHARED_OVERRIDES_KEY,
  SHARED_EXPOSURE_KEY,
  filterNoisyEvents,
  isItemSecureSticky,
  readSharedOverrides,
  writeSharedOverrides,
  readProximalExposure,
  recordProximalExposure,
  computeFrontier,
} from './frontier/mastery'
export type {
  FrontierZone,
  ConceptExposure,
  ConceptEvidence,
  ConceptFrontierNode,
  FrontierSnapshot,
  StorageReader,
} from './frontier/mastery'
export {
  VQ_CADENCE_KEY,
  MIN_TILE_DWELL_MS,
  AUTO_VQ_COOLDOWN_MS,
  SKIP_BACKOFF_MS,
  EXITS_BETWEEN_VQS,
  readVqCadence,
  writeVqCadence,
  evaluateTransitionVqTrigger,
  recordVqCompletion,
  pickNextVq,
} from './frontier/vq'
export type { ValidationQuizlet, VqCadenceState, VqSpeech, VqVisual } from './frontier/vq'
export { VqPopup } from './frontier/VqPopup'

// Shared Cube Raining engine (used by both the standalone Cube Raining tile and QT reward clips)
export {
  RAIN_SETS,
  RAIN_SET_BY_ID,
  RAIN_SERIES,
  RAIN_SERIES_BY_ID,
  NB_COLORS,
  colorForNumber,
  characterForNumber,
  buildCustomRange,
  buildRewardPlaylist,
  fmtVal,
  toSup,
} from './cuberain/series'
export type {
  RainSetId,
  RainRangeTier,
  RainRange,
  RainSet,
  RainSeriesId,
  StageThemeId,
  MusicStyleId,
  BlockFaceStyle,
  RainCharacter,
  RainSeries,
} from './cuberain/series'
export {
  drawRainBackdrop,
  drawRainOverlay,
  drawDancingCharacter,
  readDesignerColors,
} from './cuberain/draw'
export { CubeRainStage } from './cuberain/CubeRainStage'
export { bands as placeBands, bandParts as placeBandParts } from './cuberain/nbColor'
