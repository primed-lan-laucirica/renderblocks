/**
 * Validation Quizlets (VQs / QTs) — Spoken, 31-Month-Friendly Single-Shot Frontier Checks
 *
 * Designed for Render:
 *  - Always spoken aloud automatically (ElevenLabs warm voice clips in `/games/shared/vq/*.mp3`
 *    or spoken arithmetic via `/games/shared/equations/*.mp3` + `/games/shared/number/*.mp3`)
 *  - Super clean visual cards (big numbers, dot counts, fraction bars, emojis + short labels)
 *    so a 31-month-old who CAN read never HAS to read
 *  - Single-shot pass/fail: 1 tap decides the round immediately
 *  - Passing triggers a celebratory ~30-second Cube Raining reward clip (starring `rewardNumber`)
 *  - Uncapped upward across all 6 subjects (PreK -> University)
 */
import type { FrontierSnapshot } from './mastery'
import { CONCEPT_BY_ID, type ConceptId, type LevelBandId, type SubjectId } from './taxonomy'

export interface VqVisualDots {
  kind: 'dots'
  count: number
  color?: string
}

export interface VqVisualFraction {
  kind: 'fraction'
  numerator: number
  denominator: number
}

export interface VqVisualColorMix {
  kind: 'color-mix'
  leftColor: string
  rightColor: string
}

export type VqVisual = VqVisualDots | VqVisualFraction | VqVisualColorMix

export type VqSpeech =
  | { kind: 'clip'; slug: string }
  | { kind: 'equation'; a: number; op: '+' | '−' | '×' | '÷'; b: number }

export interface ValidationQuizlet {
  /** Stable item id for progress logging & deduping (e.g. 'vq:add:7+5'). */
  id: string
  concept: ConceptId
  subject: SubjectId
  band: LevelBandId
  /** Optional CCSS code + item key so Progress fact grids also credit VQ passes. */
  ccss?: string
  progressItem?: string
  /** Crisp visual prompt (short, big, zero walls of text). */
  prompt: string
  /** Optional short subtitle. */
  hint?: string
  visual?: VqVisual
  /** Spoken audio played automatically on display and on Replay tap. */
  speech: VqSpeech
  /** Optional numeric answer to star first in the 30s Cube Raining reward clip. */
  rewardNumber?: number
  choices: string[]
  correctIndex: number
}

export interface VqCadenceState {
  lastShownAt: number
  exitsSinceLast: number
  consecutiveSkips: number
  recentQuestionIds: string[]
}

export const VQ_CADENCE_KEY = 'rb:shared:vq.cadence'

/** Minimum dwell in a tile (30s) before exiting can trigger an automatic VQ. */
export const MIN_TILE_DWELL_MS = 30_000
/** Minimum time between automatic VQs (8 minutes). */
export const AUTO_VQ_COOLDOWN_MS = 8 * 60_000
/** Extended cooldown (20 minutes) if Render skipped the last 2 VQs in a row. */
export const SKIP_BACKOFF_MS = 20 * 60_000
/** Minimum qualifying tile exits between automatic VQs. */
export const EXITS_BETWEEN_VQS = 2

const DEFAULT_CADENCE: VqCadenceState = {
  lastShownAt: 0,
  exitsSinceLast: 1,
  consecutiveSkips: 0,
  recentQuestionIds: [],
}

export function readVqCadence(): VqCadenceState {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_CADENCE }
    const raw = localStorage.getItem(VQ_CADENCE_KEY)
    if (!raw) return { ...DEFAULT_CADENCE }
    const parsed = JSON.parse(raw) as Partial<VqCadenceState>
    return {
      lastShownAt: typeof parsed.lastShownAt === 'number' ? parsed.lastShownAt : 0,
      exitsSinceLast: typeof parsed.exitsSinceLast === 'number' ? parsed.exitsSinceLast : 0,
      consecutiveSkips: typeof parsed.consecutiveSkips === 'number' ? parsed.consecutiveSkips : 0,
      recentQuestionIds: Array.isArray(parsed.recentQuestionIds) ? parsed.recentQuestionIds.slice(0, 30) : [],
    }
  } catch {
    return { ...DEFAULT_CADENCE }
  }
}

export function writeVqCadence(state: VqCadenceState): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        VQ_CADENCE_KEY,
        JSON.stringify({ ...state, recentQuestionIds: state.recentQuestionIds.slice(0, 30) }),
      )
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Decide whether exiting `exitedAppId` after `dwellMs` should show a transition VQ.
 */
export function evaluateTransitionVqTrigger(
  cadence: VqCadenceState,
  exitedAppId: string,
  dwellMs: number,
  now = Date.now(),
): { trigger: boolean; nextCadence: VqCadenceState } {
  if (exitedAppId === 'progress' || exitedAppId === 'cuberain' || dwellMs < MIN_TILE_DWELL_MS) {
    return { trigger: false, nextCadence: cadence }
  }

  const nextExits = cadence.exitsSinceLast + 1
  const cooldown = cadence.consecutiveSkips >= 2 ? SKIP_BACKOFF_MS : AUTO_VQ_COOLDOWN_MS
  const elapsed = cadence.lastShownAt > 0 ? now - cadence.lastShownAt : Number.POSITIVE_INFINITY

  if (nextExits >= EXITS_BETWEEN_VQS && elapsed >= cooldown) {
    return {
      trigger: true,
      nextCadence: {
        ...cadence,
        lastShownAt: now,
        exitsSinceLast: 0,
      },
    }
  }

  return {
    trigger: false,
    nextCadence: {
      ...cadence,
      exitsSinceLast: nextExits,
    },
  }
}

export function recordVqCompletion(
  cadence: VqCadenceState,
  questionId: string,
  skipped: boolean,
  now = Date.now(),
): VqCadenceState {
  return {
    lastShownAt: now,
    exitsSinceLast: 0,
    consecutiveSkips: skipped ? cadence.consecutiveSkips + 1 : 0,
    recentQuestionIds: [questionId, ...cadence.recentQuestionIds.filter((x) => x !== questionId)].slice(0, 30),
  }
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeChoices(correct: string, distractors: string[], rand: () => number): { choices: string[]; correctIndex: number } {
  const unique = [correct]
  for (const d of distractors) {
    if (d !== correct && !unique.includes(d)) unique.push(d)
    if (unique.length === 4) break
  }
  const arr = [...unique]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return { choices: arr, correctIndex: arr.indexOf(correct) }
}

interface StaticVqSpec {
  id: string
  concept: ConceptId
  band: LevelBandId
  prompt: string
  hint?: string
  visual?: VqVisual
  speechSlug: string
  rewardNumber?: number
  correct: string
  distractors: string[]
  ccss?: string
  progressItem?: string
}

/**
 * Curated, ultra-simple, spoken-first probes spanning all 6 subjects (PreK -> University).
 * Every `speechSlug` corresponds to a pre-generated ElevenLabs MP3 in `/games/shared/vq/`.
 */
const STATIC_VQ_BANK: StaticVqSpec[] = [
  // Counting & Number Sense
  { id: 'vq:count:dots5', concept: 'counting', band: 'prek', prompt: 'How many?', visual: { kind: 'dots', count: 5, color: '#38BDF8' }, speechSlug: 'how-many-dots', rewardNumber: 5, correct: '5', distractors: ['3', '4', '6'] },
  { id: 'vq:count:dots7', concept: 'counting', band: 'prek', prompt: 'How many?', visual: { kind: 'dots', count: 7, color: '#EF4444' }, speechSlug: 'how-many-dots', rewardNumber: 7, correct: '7', distractors: ['5', '6', '8'] },
  { id: 'vq:count:dots9', concept: 'counting', band: 'prek', prompt: 'How many?', visual: { kind: 'dots', count: 9, color: '#F59E0B' }, speechSlug: 'how-many-dots', rewardNumber: 9, correct: '9', distractors: ['7', '8', '10'] },
  { id: 'vq:count:after19', concept: 'counting', band: 'prek', prompt: '17, 18, 19, ?', speechSlug: 'what-comes-next', rewardNumber: 20, correct: '20', distractors: ['16', '21', '29'] },
  { id: 'vq:ns:bigger41', concept: 'number-sense', band: 'k_2', prompt: 'Which is BIGGER?', speechSlug: 'which-bigger', rewardNumber: 41, correct: '41', distractors: ['14', '29', '38'] },
  { id: 'vq:ns:even', concept: 'number-sense', band: 'k_2', prompt: 'Which is EVEN?', speechSlug: 'which-even', rewardNumber: 18, correct: '18', distractors: ['13', '15', '21'] },
  { id: 'vq:ns:half10', concept: 'number-sense', band: 'prek', prompt: 'Half of 10 = ?', speechSlug: 'half-of-ten', rewardNumber: 5, correct: '5', distractors: ['3', '4', '6'] },
  { id: 'vq:ns:half16', concept: 'number-sense', band: 'k_2', prompt: 'Half of 16 = ?', speechSlug: 'half-of-sixteen', rewardNumber: 8, correct: '8', distractors: ['6', '7', '9'] },

  // Skip Counting, Place Value & Measurement
  { id: 'vq:skip:5s', concept: 'skip-counting', band: 'k_2', prompt: '5, 10, 15, ?', speechSlug: 'what-comes-next', rewardNumber: 20, correct: '20', distractors: ['16', '18', '25'] },
  { id: 'vq:skip:3s', concept: 'skip-counting', band: 'k_2', prompt: '3, 6, 9, 12, ?', speechSlug: 'what-comes-next', rewardNumber: 15, correct: '15', distractors: ['14', '16', '18'] },
  { id: 'vq:pv:3t4o', concept: 'place-value', band: 'k_2', prompt: '3 tens + 4 ones', speechSlug: 'tens-and-ones', rewardNumber: 34, correct: '34', distractors: ['43', '7', '304'] },
  { id: 'vq:pv:200', concept: 'place-value', band: 'k_2', prompt: '2 hundreds + 5 ones', speechSlug: 'hundreds-and-ones', rewardNumber: 205, correct: '205', distractors: ['25', '250', '520'] },
  { id: 'vq:meas:quarter', concept: 'measurement-time-money', band: 'k_2', prompt: '🪙 1 quarter = ?', speechSlug: 'quarter-cents', rewardNumber: 25, correct: '25¢', distractors: ['5¢', '10¢', '50¢'] },
  { id: 'vq:meas:hour', concept: 'measurement-time-money', band: 'k_2', prompt: '⏰ 1 hour = ? min', speechSlug: 'minutes-hour', rewardNumber: 60, correct: '60', distractors: ['12', '30', '100'] },

  // Shapes & Geometry
  { id: 'vq:geo:tri', concept: 'shapes-geometry', band: 'prek', prompt: '🔺 Triangle sides?', speechSlug: 'sides-triangle', rewardNumber: 3, correct: '3', distractors: ['2', '4', '5'] },
  { id: 'vq:geo:hex', concept: 'shapes-geometry', band: 'k_2', prompt: '⬡ Hexagon sides?', speechSlug: 'sides-hexagon', rewardNumber: 6, correct: '6', distractors: ['5', '7', '8'] },
  { id: 'vq:geo:cube', concept: 'shapes-geometry', band: 'k_2', prompt: '🧊 Cube faces?', speechSlug: 'faces-cube', rewardNumber: 6, correct: '6', distractors: ['4', '8', '12'] },

  // Fractions
  { id: 'vq:frac:bar12', concept: 'fractions', band: 'g3_5', prompt: 'What fraction?', visual: { kind: 'fraction', numerator: 1, denominator: 2 }, speechSlug: 'what-fraction', rewardNumber: 2, correct: '1/2', distractors: ['1/3', '1/4', '2/3'] },
  { id: 'vq:frac:bar34', concept: 'fractions', band: 'g3_5', prompt: 'What fraction?', visual: { kind: 'fraction', numerator: 3, denominator: 4 }, speechSlug: 'what-fraction', rewardNumber: 4, correct: '3/4', distractors: ['1/4', '2/3', '3/5'] },
  { id: 'vq:frac:cmp', concept: 'fractions', band: 'g3_5', prompt: 'Which is BIGGER?', speechSlug: 'bigger-fraction', rewardNumber: 2, correct: '1/2', distractors: ['1/4', '1/8', '1/5'] },

  // Algebra, Powers, Probability & Higher Math
  { id: 'vq:alg:x5', concept: 'algebra-equations', band: 'g6_8', prompt: '□ + 5 = 12', speechSlug: 'missing-number', rewardNumber: 7, correct: '7', distractors: ['6', '8', '17'] },
  { id: 'vq:alg:3n21', concept: 'algebra-equations', band: 'g6_8', prompt: '3 × □ = 21', speechSlug: 'missing-number', rewardNumber: 7, correct: '7', distractors: ['6', '8', '18'] },
  { id: 'vq:alg:pow', concept: 'algebra-equations', band: 'g6_8', prompt: '2³ = ?', speechSlug: 'two-cubed', rewardNumber: 8, correct: '8', distractors: ['6', '9', '16'] },
  { id: 'vq:prob:coin', concept: 'probability-statistics', band: 'g6_8', prompt: '🪙 Fair coin Heads?', speechSlug: 'coin-heads', rewardNumber: 2, correct: '1/2', distractors: ['1/4', '1/3', '1/6'] },
  { id: 'vq:deep:sqrt49', concept: 'deep-math', band: 'hs', prompt: '√49 = ?', speechSlug: 'sqrt-49', rewardNumber: 7, correct: '7', distractors: ['6', '8', '14'] },

  // Reading, Phonics & ELA (emoji + big word so reading is optional!)
  { id: 'vq:ela:rhyme', concept: 'phonics-foundations', band: 'prek', prompt: '🐱 Rhymes with CAT?', speechSlug: 'rhyme-cat', correct: '🎩 HAT', distractors: ['🐶 DOG', '🥤 CUP', '☀️ SUN'] },
  { id: 'vq:ela:start', concept: 'phonics-foundations', band: 'prek', prompt: 'Starts with M?', speechSlug: 'starts-m', correct: '🌙 MOON', distractors: ['⭐ STAR', '🐟 FISH', '📖 BOOK'] },
  { id: 'vq:ela:silente', concept: 'phonics-decoding', band: 'k_2', prompt: 'CAP + e → ?', speechSlug: 'silent-e-cap', correct: 'CAPE', distractors: ['CUP', 'CLAP', 'CAMP'] },
  { id: 'vq:ela:digraph', concept: 'phonics-decoding', band: 'k_2', prompt: 'Starts with SH?', speechSlug: 'starts-sh', correct: '🚢 SHIP', distractors: ['🍟 CHIP', '🪨 SKIP', '🍌 SLIP'] },
  { id: 'vq:ela:verb', concept: 'grammar-syntax', band: 'k_2', prompt: 'Action word?', speechSlug: 'which-verb', correct: '🦘 JUMP', distractors: ['🔵 BLUE', '🪑 TABLE', '🍎 APPLE'] },
  { id: 'vq:ela:vocab', concept: 'vocabulary-reading', band: 'g3_5', prompt: 'Starts with SH?', speechSlug: 'starts-sh', correct: '🐚 SHELL', distractors: ['🔔 BELL', '🪨 ROCK', '🐱 CAT'] },
  { id: 'vq:ela:ling', concept: 'linguistics-writing', band: 'g6_8', prompt: 'CAP + e → ?', speechSlug: 'silent-e-cap', correct: 'CAPE', distractors: ['CUP', 'CLAP', 'CAMP'] },

  // Science & Engineering (emoji + crisp label)
  { id: 'vq:sci:plant', concept: 'science-life-nature', band: 'prek', prompt: '🌱 Plants need ☀️ + ?', speechSlug: 'plants-need', correct: '💧 Water', distractors: ['🪨 Rock', '🧲 Magnet', '🔑 Key'] },
  { id: 'vq:sci:mammal', concept: 'science-life-nature', band: 'k_2', prompt: 'Which is a MAMMAL?', speechSlug: 'which-mammal', correct: '🐋 Whale', distractors: ['🦈 Shark', '🐸 Frog', '🦅 Eagle'] },
  { id: 'vq:sci:heart', concept: 'science-human-body', band: 'k_2', prompt: 'Pumps blood?', speechSlug: 'pumps-blood', correct: '❤️ Heart', distractors: ['👂 Ear', '🦶 Foot', '👃 Nose'] },
  { id: 'vq:sci:melt', concept: 'science-earth-weather', band: 'k_2', prompt: '🧊 Ice melts → ?', speechSlug: 'ice-melts', correct: '💧 Water', distractors: ['🪨 Rock', '🪵 Wood', '🏜️ Sand'] },
  { id: 'vq:sci:planet', concept: 'science-space-astronomy', band: 'k_2', prompt: '🌍 Earth orbits ?', speechSlug: 'earth-orbits', correct: '☀️ Sun', distractors: ['🌙 Moon', '🚀 Rocket', '⭐ Comet'] },
  { id: 'vq:sci:redp', concept: 'science-space-astronomy', band: 'k_2', prompt: '🔴 Red planet?', speechSlug: 'red-planet', correct: '🔴 Mars', distractors: ['💍 Saturn', '🔵 Neptune', '🌕 Moon'] },
  { id: 'vq:sci:grav', concept: 'science-forces-physics', band: 'g3_5', prompt: '⚽ Pulls ball down?', speechSlug: 'pulls-down', correct: '⬇️ Gravity', distractors: ['🔊 Sound', '💡 Light', '🌈 Rainbow'] },
  { id: 'vq:sci:mag', concept: 'science-forces-physics', band: 'k_2', prompt: '🧲 Magnet sticks to?', speechSlug: 'magnet-sticks', correct: '🔩 Iron', distractors: ['🪵 Wood', '🪟 Glass', '🎈 Rubber'] },
  { id: 'vq:sci:h2o', concept: 'science-matter-chemistry', band: 'g3_5', prompt: 'H₂O = ?', speechSlug: 'h2o-water', correct: '💧 Water', distractors: ['🧂 Salt', '🪙 Gold', '🔥 Fire'] },
  { id: 'vq:sci:bio', concept: 'science-biology-genetics', band: 'g6_8', prompt: 'Pumps blood?', speechSlug: 'pumps-blood', correct: '❤️ Heart', distractors: ['👂 Ear', '🦴 Bone', '🦷 Tooth'] },
  { id: 'vq:sci:eng', concept: 'science-engineering', band: 'g3_5', prompt: '🧲 Magnet sticks to?', speechSlug: 'magnet-sticks', correct: '🔩 Iron', distractors: ['🪵 Wood', '📄 Paper', '🧽 Sponge'] },

  // Logic, Patterns & Coding
  { id: 'vq:cs:pat', concept: 'patterns-coding', band: 'prek', prompt: '🔴 🔵 🔴 🔵 🔴 ?', speechSlug: 'pattern-next', correct: '🔵', distractors: ['🔴', '🟢', '🟡'] },
  { id: 'vq:cs:double', concept: 'patterns-coding', band: 'k_2', prompt: '2, 4, 8, 16, ?', speechSlug: 'what-comes-next', rewardNumber: 32, correct: '32', distractors: ['20', '24', '18'] },
  { id: 'vq:cs:odd', concept: 'logic-reasoning', band: 'k_2', prompt: 'Odd one out?', speechSlug: 'odd-one-out', correct: '🪑 Chair', distractors: ['🍎 Apple', '🍌 Banana', '🍇 Grape'] },
  { id: 'vq:cs:bin', concept: 'computer-science', band: 'g6_8', prompt: '1, 2, 4, 8, ?', speechSlug: 'what-comes-next', rewardNumber: 16, correct: '16', distractors: ['10', '12', '14'] },
  { id: 'vq:cs:ai', concept: 'ai-machine-learning', band: 'hs', prompt: '2, 4, 8, 16, ?', speechSlug: 'what-comes-next', rewardNumber: 32, correct: '32', distractors: ['20', '24', '30'] },

  // World, Geography & History
  { id: 'vq:geo:cont', concept: 'world-geography', band: 'k_2', prompt: '🌍 Continents?', speechSlug: 'continents', rewardNumber: 7, correct: '7', distractors: ['4', '5', '12'] },
  { id: 'vq:hist:egypt', concept: 'world-history', band: 'g3_5', prompt: '🔺 Great Pyramids?', speechSlug: 'pyramids', correct: '🇪🇬 Egypt', distractors: ['🇯🇵 Japan', '🇧🇷 Brazil', '🇨🇦 Canada'] },
  { id: 'vq:hist:stories', concept: 'great-stories', band: 'g3_5', prompt: '🌍 Earth orbits ?', speechSlug: 'earth-orbits', correct: '☀️ Sun', distractors: ['🌙 Moon', '🔴 Mars', '🪐 Saturn'] },

  // Art, Color & Music (with big visual color-mix swatch!)
  {
    id: 'vq:art:mix',
    concept: 'colours-sorting',
    band: 'prek',
    ccss: 'K.MD.B.3',
    progressItem: 'color-mix-green',
    prompt: 'Blue + Yellow = ?',
    visual: { kind: 'color-mix', leftColor: '#2563EB', rightColor: '#FACC15' },
    speechSlug: 'blue-yellow',
    correct: '🟢 Green',
    distractors: ['🟣 Purple', '🟠 Orange', '🩷 Pink'],
  },
  {
    id: 'vq:art:mix2',
    concept: 'colours-sorting',
    band: 'prek',
    ccss: 'K.MD.B.3',
    progressItem: 'color-mix-orange',
    prompt: 'Red + Yellow = ?',
    visual: { kind: 'color-mix', leftColor: '#EF4444', rightColor: '#FACC15' },
    speechSlug: 'red-yellow',
    correct: '🟠 Orange',
    distractors: ['🟢 Green', '🔵 Blue', '🟣 Purple'],
  },
  { id: 'vq:mus:notes', concept: 'music-rhythm', band: 'k_2', prompt: 'Has keys?', speechSlug: 'has-keys', correct: '🎹 Piano', distractors: ['🥁 Drum', '🎻 Violin', '🎺 Horn'] },
  { id: 'vq:art:arch', concept: 'art-design', band: 'g3_5', prompt: 'Blue + Yellow = ?', visual: { kind: 'color-mix', leftColor: '#2563EB', rightColor: '#FACC15' }, speechSlug: 'blue-yellow', correct: '🟢 Green', distractors: ['🟣 Purple', '🟠 Orange', '🟤 Brown'] },
]

/** Parametric generator for infinite spoken math-fact VQs (also feeds Progress grids!). */
function generateMathFactVq(concept: ConceptId, seed: number): ValidationQuizlet | null {
  const rand = mulberry32(seed)
  if (concept === 'addition' || concept === 'math-facts') {
    const a = 2 + Math.floor(rand() * 8) // 2..9
    const b = 1 + Math.floor(rand() * 9) // 1..9
    const ans = a + b
    const { choices, correctIndex } = makeChoices(
      String(ans),
      [String(ans + 1), String(Math.max(1, ans - 1)), String(ans + 2), String(Math.max(0, ans - 2))],
      rand,
    )
    return {
      id: `vq:add:${a}+${b}`,
      concept: 'addition',
      subject: 'math',
      band: 'k_2',
      ccss: '2.OA.B.2',
      progressItem: `${a}+${b}`,
      prompt: `${a} + ${b} = ?`,
      speech: { kind: 'equation', a, op: '+', b },
      rewardNumber: ans,
      choices,
      correctIndex,
    }
  }

  if (concept === 'subtraction') {
    const b = 1 + Math.floor(rand() * 8) // 1..8
    const ans = 1 + Math.floor(rand() * 9) // 1..9
    const a = b + ans
    const { choices, correctIndex } = makeChoices(
      String(ans),
      [String(ans + 1), String(Math.max(0, ans - 1)), String(ans + 2), String(b)],
      rand,
    )
    return {
      id: `vq:sub:${a}-${b}`,
      concept: 'subtraction',
      subject: 'math',
      band: 'k_2',
      ccss: '2.OA.B.2',
      progressItem: `${a}−${b}`,
      prompt: `${a} − ${b} = ?`,
      speech: { kind: 'equation', a, op: '−', b },
      rewardNumber: ans,
      choices,
      correctIndex,
    }
  }

  if (concept === 'multiplication') {
    const a = 2 + Math.floor(rand() * 10) // 2..11
    const b = 2 + Math.floor(rand() * 10) // 2..11
    const ans = a * b
    const { choices, correctIndex } = makeChoices(
      String(ans),
      [String(ans + a), String(Math.max(2, ans - b)), String(ans + 2), String(a + b)],
      rand,
    )
    return {
      id: `vq:mul:${a}x${b}`,
      concept: 'multiplication',
      subject: 'math',
      band: 'g3_5',
      ccss: '3.OA.C.7',
      progressItem: `${a}×${b}`,
      prompt: `${a} × ${b} = ?`,
      speech: { kind: 'equation', a, op: '×', b },
      rewardNumber: ans,
      choices,
      correctIndex,
    }
  }

  if (concept === 'division') {
    const b = 2 + Math.floor(rand() * 9) // 2..10
    const ans = 2 + Math.floor(rand() * 9) // 2..10
    const a = b * ans
    const { choices, correctIndex } = makeChoices(
      String(ans),
      [String(ans + 1), String(Math.max(1, ans - 1)), String(ans + 2), String(b)],
      rand,
    )
    return {
      id: `vq:div:${a}/${b}`,
      concept: 'division',
      subject: 'math',
      band: 'g3_5',
      ccss: '3.OA.C.7',
      progressItem: `${a}÷${b}`,
      prompt: `${a} ÷ ${b} = ?`,
      speech: { kind: 'equation', a, op: '÷', b },
      rewardNumber: ans,
      choices,
      correctIndex,
    }
  }

  return null
}

function buildVqForConcept(
  concept: ConceptId,
  recentIds: readonly string[],
  seed: number,
): ValidationQuizlet | null {
  const rand = mulberry32(seed)
  const mathGen = generateMathFactVq(concept, seed)
  if (mathGen) return mathGen

  const pool = STATIC_VQ_BANK.filter((q) => q.concept === concept)
  if (pool.length === 0) return null
  const recentSet = new Set(recentIds)
  const fresh = pool.filter((q) => !recentSet.has(q.id))
  const pickFrom = fresh.length > 0 ? fresh : pool
  const spec = pickFrom[Math.floor(rand() * pickFrom.length)]
  const { choices, correctIndex } = makeChoices(spec.correct, spec.distractors, rand)
  return {
    id: spec.id,
    concept: spec.concept,
    subject: CONCEPT_BY_ID[spec.concept].subject,
    band: spec.band,
    ccss: spec.ccss,
    progressItem: spec.progressItem,
    prompt: spec.prompt,
    hint: spec.hint,
    visual: spec.visual,
    speech: { kind: 'clip', slug: spec.speechSlug },
    rewardNumber: spec.rewardNumber,
    choices,
    correctIndex,
  }
}

/**
 * Adaptive Information-Gain VQ Picker:
 * Chooses the single concept whose check will maximally sharpen the observed frontier.
 */
export function pickNextVq(
  frontier: FrontierSnapshot,
  options: {
    recentQuestionIds?: readonly string[]
    focusSubject?: SubjectId | 'all'
    now?: number
    seed?: number
  } = {},
): ValidationQuizlet | null {
  const now = options.now ?? Date.now()
  const seed = options.seed ?? Math.floor(now % 1_000_000)
  const recentIds = options.recentQuestionIds ?? []
  const rand = mulberry32(seed + 13)

  const candidates = frontier.nodes.filter((n) => {
    if (options.focusSubject && options.focusSubject !== 'all' && n.subject !== options.focusSubject) {
      return false
    }
    return true
  })

  const scored: { concept: ConceptId; gain: number }[] = []

  for (const node of candidates) {
    const sinceLastVq = node.evidence.lastVqAt > 0 ? now - node.evidence.lastVqAt : Number.POSITIVE_INFINITY
    const recentVqPenalty = sinceLastVq < 10 * 60_000 ? -0.55 : sinceLastVq < 60 * 60_000 ? -0.2 : 0

    const boundaryUncertainty = 1 - Math.abs(node.pMastery - 0.5) * 2
    const lowConf = 1 - node.confidence

    let zoneBase = 0
    if (node.zone === 'frontier') {
      zoneBase = 0.65
    } else if (node.zone === 'ahead') {
      const prereqAvg =
        node.dependsOn.length > 0
          ? node.dependsOn.reduce((s, d) => s + (frontier.byId[d]?.pMastery ?? 0), 0) / node.dependsOn.length
          : 0.5
      zoneBase = prereqAvg >= 0.55 ? 0.35 * prereqAvg : 0.05
    } else {
      zoneBase = node.confidence < 0.7 ? 0.18 : 0.02
    }

    const exposureBoost =
      node.evidence.exposureSeconds >= 30 && node.confidence < 0.7 ? 0.32 : node.evidence.exposureSeconds > 0 ? 0.12 : 0

    const activeBoost = node.active && node.confidence < 0.75 ? 0.18 : 0

    const jitter = rand() * 0.08
    const gain = zoneBase + 0.3 * lowConf + 0.25 * boundaryUncertainty + exposureBoost + activeBoost + recentVqPenalty + jitter

    scored.push({ concept: node.id, gain })
  }

  scored.sort((a, b) => b.gain - a.gain)

  for (const item of scored) {
    const q = buildVqForConcept(item.concept, recentIds, seed + item.concept.length * 31)
    if (q) return q
  }
  return null
}
