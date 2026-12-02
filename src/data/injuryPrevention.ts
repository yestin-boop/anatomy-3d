/**
 * Lesson 2 injury prevention. A short Rehab Learn-and-Quiz for Toolkit #3.
 * Not a named injury case, and not a STOP, TOTAPS, or SOAP reteach.
 * Facts stay with the Toolkit #3 bullets, the lecture takeaway that
 * prevention and safety are the most important job, and the overuse /
 * load-and-recovery sentences in the same lesson. No new meshes.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch'
import type { AnatomicalView } from './anatomicalViews'
import type { StudyFocus } from './muscleActions'
import { MUSCLES } from './muscles'

export type PreventionLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
  focus: StudyFocus
  motion: boolean
}

export type PreventionReject = {
  aliases: string[]
  message: string
}

export type PreventionTypeStep = {
  kind: 'type'
  id: string
  region: string
  prompt: string
  official: string
  aliases: string[]
  /** Long phrases only. One entry is the official wording. */
  choices?: readonly string[]
  hint: string
  reveal: string
  focus: StudyFocus
  /** A finished wrong or incomplete phrase. Not marked correct. */
  rejects?: PreventionReject[]
}

export type PreventionQuizStep = PreventionTypeStep

export type PreventionSourceLine = string

function meshes(id: string): string[] {
  const muscle = MUSCLES.find((item) => item.id === id)
  return muscle ? [...muscle.meshNames] : []
}

/** Packed gluteus medius and gluteus maximus, left and right. */
export const PREVENTION_GLUTE_MESHES: readonly string[] = [
  ...meshes('gluteus_medius'),
  ...meshes('gluteus_maximus'),
]

/**
 * Packed shoulder and shoulder-girdle muscles. A quiet visual for
 * "shoulders for stability." Not named as an official muscle.
 */
export const PREVENTION_SHOULDER_MESHES: readonly string[] = [
  ...meshes('deltoid'),
  ...meshes('supraspinatus'),
  ...meshes('infraspinatus'),
  ...meshes('teres_minor'),
  ...meshes('subscapularis'),
]

const POSTERIOR: AnatomicalView = 'posterior'

/** Trunk and lower limb, so a quiet rest pose has a body to frame. */
const QUIET_BODY = [
  'vertebra_t6',
  'vertebra_t7',
  'vertebra_t8',
  'vertebra_t9',
  'vertebra_t10',
  'vertebra_t11',
  'vertebra_t12',
  'vertebra_l1',
  'vertebra_l2',
  'vertebra_l3',
  'vertebra_l4',
  'vertebra_l5',
  'sacrum',
  'hip_l',
  'hip_r',
  'femur_l',
  'femur_r',
  'tibia_l',
  'tibia_r',
  'fibula_l',
  'fibula_r',
  'patella_l',
  'patella_r',
  'scapula_l',
  'scapula_r',
  'clavicle_l',
  'clavicle_r',
  'humerus_l',
  'humerus_r',
  'rib_l8',
  'rib_r8',
  'rib_l10',
  'rib_r10',
  'sternum_body',
] as const

const REST: StudyFocus = {
  highlight: [],
  frame: QUIET_BODY,
  hide: [],
  context: QUIET_BODY,
  view: POSTERIOR,
  cue: 'none',
}

/** Glutes clear; shoulders in the same frame, quieter. No motion. */
const CONDITIONING: StudyFocus = {
  highlight: PREVENTION_GLUTE_MESHES,
  quiet: PREVENTION_SHOULDER_MESHES,
  frame: [...PREVENTION_GLUTE_MESHES, ...PREVENTION_SHOULDER_MESHES, ...QUIET_BODY],
  hide: [],
  context: QUIET_BODY,
  view: POSTERIOR,
  cue: 'none',
}

export const PREVENTION_SOURCES: PreventionSourceLine =
  'Sources: Clinical Sports Medicine by Brukner & Khan; Sports Medicine Australia; The BMJ, for evidence-based information.'

export const PREVENTION_LEARN: readonly PreventionLearnCard[] = [
  {
    id: 'scenario',
    kicker: 'Rehab · Prevention',
    title: 'Stopping injury before it happens',
    motion: false,
    focus: REST,
    paragraphs: [
      'Five habits keep an athlete available: warm-up and cool-down, strength and conditioning, neuromuscular training, listening to your body, and proper equipment.',
      'A clinic note (SOAP) and a pitch-side assessment (TOTAPS) are different jobs. This module does not reteach them.',
      'The most important job is prevention and safety.',
      'Understanding mechanism of injury is foundational for prevention.',
    ],
  },
  {
    id: 'warmup',
    kicker: 'Prevention',
    title: 'Warm-up and cool-down',
    motion: false,
    focus: REST,
    paragraphs: [
      'One habit is a proper warm-up and cool-down, kept as a pair: preparing for activity, and finishing it.',
      'The notes do not define a duration, an order, or a named programme.',
    ],
  },
  {
    id: 'conditioning',
    kicker: 'Prevention',
    title: 'Strength and conditioning',
    motion: false,
    focus: CONDITIONING,
    paragraphs: [
      'Strength and conditioning especially trains the glutes for the knees, and the shoulders for stability.',
      'The notes do not name a specific glute or shoulder exercise, set, or dose. This is an emphasis, not a programme.',
    ],
  },
  {
    id: 'neuromuscular',
    kicker: 'Prevention',
    title: 'Neuromuscular training',
    motion: false,
    focus: REST,
    paragraphs: [
      'Neuromuscular training is learning to land and pivot properly.',
      'Movement and landing skills name the same idea. The wording to learn includes pivoting.',
      'The notes do not describe knee position, a drill list, or a dose.',
    ],
  },
  {
    id: 'listen',
    kicker: 'Prevention',
    title: 'Rest is training',
    motion: false,
    focus: REST,
    paragraphs: [
      'Listen to your body. Rest is training.',
      'The notes do not give a pain scale, a push-through rule, or a days-off timetable.',
    ],
  },
  {
    id: 'equipment',
    kicker: 'Prevention',
    title: 'Proper equipment',
    motion: false,
    focus: REST,
    paragraphs: [
      'Proper equipment is good shoes, and protective gear.',
      'Overuse assessment also asks about equipment, together with training load, biomechanics, and recovery, in gradual-onset cases.',
    ],
  },
  {
    id: 'load',
    kicker: 'Prevention',
    title: 'Training load and recovery',
    motion: false,
    focus: REST,
    paragraphs: [
      'Sensible training load and recovery is part of prevention. It is not one of the five habits above. It belongs with the teaching on overuse.',
      "Overuse injury is repetitive sub-maximal loading of a tissue without sufficient recovery time. The cumulative microtrauma exceeds the tissue's ability to repair itself.",
      'Assessment of that pattern focuses on training load analysis (volume, intensity, frequency), biomechanics, and equipment. The summary also says to ask about load, frequency, recovery, movement, and equipment in gradual-onset cases.',
    ],
  },
]

const OTHER_TOOLKIT =
  'SOAP is the clinic note, TOTAPS is the pitch-side assessment, and STOP is on-field safety. This module is prevention.'

const PAIRED_WARMUP = 'Warm-up and cool-down are one habit.'

export const PREVENTION_QUIZ: readonly PreventionQuizStep[] = [
  {
    kind: 'type',
    id: 'type-safety',
    region: 'NAME IT',
    prompt: 'What is the most important job, together with safety?',
    official: 'prevention',
    aliases: ['prevention'],
    choices: ['prevention', 'a clinic note', 'a pitch-side assessment'],
    hint: 'It is named with safety as the job that comes first.',
    reveal:
      'The most important job is prevention and safety. A clinic note and a pitch-side assessment are different jobs, and this module does not reteach them.',
    focus: REST,
    rejects: [
      {
        aliases: ['soap', 'soap note', 'the soap note', 's.o.a.p.'],
        message: OTHER_TOOLKIT,
      },
      {
        aliases: ['totaps', 'totaps method', 'the totaps method', 't.o.t.a.p.s.'],
        message: OTHER_TOOLKIT,
      },
      {
        aliases: ['stop', 'stop method'],
        message: OTHER_TOOLKIT,
      },
    ],
  },
  {
    kind: 'type',
    id: 'type-warmup',
    region: 'NAME IT',
    prompt: 'Which habit prepares for activity and finishes it?',
    official: 'warm-up and cool-down',
    aliases: [
      'warm-up and cool-down',
      'warmup and cooldown',
      'warm up and cool down',
      'proper warm-up and cool-down',
      'proper warm-up / cool-down',
    ],
    choices: ['warm-up and cool-down', 'strength and conditioning', 'neuromuscular training'],
    hint: 'It is one habit with two parts: preparing, and finishing.',
    reveal: 'The habit is a proper warm-up and cool-down. The notes do not set a duration or a named programme.',
    focus: REST,
    rejects: [
      {
        aliases: ['warm-up', 'warmup', 'warm up', 'proper warm-up', 'proper warmup'],
        message: PAIRED_WARMUP,
      },
      {
        aliases: ['cool-down', 'cooldown', 'cool down', 'proper cool-down', 'proper cooldown'],
        message: PAIRED_WARMUP,
      },
    ],
  },
  {
    kind: 'type',
    id: 'type-conditioning',
    region: 'NAME IT',
    prompt: 'Which training especially targets the glutes and the shoulders?',
    official: 'strength and conditioning',
    aliases: ['strength and conditioning', 'strength & conditioning', 'strength/conditioning', 'S&C'],
    choices: ['strength and conditioning', 'neuromuscular training', 'proper equipment'],
    hint: 'It names glutes for the knees, and shoulders for stability.',
    reveal: 'Strength and conditioning, especially glutes for knees, and shoulders for stability. The notes do not name a specific exercise or dose.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-neuromuscular',
    region: 'NAME IT',
    prompt: 'Type the training that teaches landing and pivoting.',
    official: 'neuromuscular training',
    aliases: ['neuromuscular training', 'neuromuscular', 'NMT'],
    hint: 'It is learning to land and pivot properly.',
    reveal:
      'Neuromuscular training means learning to land and pivot properly. Movement and landing skills name the same idea, and pivoting stays in the wording.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-emphasis',
    region: 'STRENGTH',
    prompt: 'What should strength and conditioning especially train?',
    official: 'glutes for knees, shoulders for stability',
    aliases: ['glutes for knees, shoulders for stability'],
    choices: [
      'glutes for knees, shoulders for stability',
      'learning to land and pivot properly',
      'good shoes, protective gear',
    ],
    hint: 'Two body regions, and what each is for.',
    reveal:
      'Strength and conditioning especially trains glutes for knees, and shoulders for stability. That is an emphasis, not a named exercise list.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-landing',
    region: 'LANDING',
    prompt: 'What does neuromuscular training teach the athlete?',
    official: 'learning to land and pivot properly',
    aliases: ['learning to land and pivot properly'],
    choices: [
      'learning to land and pivot properly',
      'glutes for knees, shoulders for stability',
      'warm-up and cool-down',
    ],
    hint: 'Two movement skills: landing, and pivoting.',
    reveal: 'Neuromuscular training is learning to land and pivot properly. The notes do not give a drill list or a jump-landing checklist.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-rest',
    region: 'REST',
    prompt: 'What is rest, when you listen to your body?',
    official: 'rest is training',
    aliases: ['rest is training'],
    choices: ['rest is training', 'warm-up and cool-down', 'good shoes, protective gear'],
    hint: 'It is the short gloss on listening to your body.',
    reveal: 'Listen to your body, and rest is training.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-equipment',
    region: 'EQUIPMENT',
    prompt: 'What counts as proper equipment?',
    official: 'good shoes, protective gear',
    aliases: ['good shoes, protective gear'],
    choices: ['good shoes, protective gear', 'warm-up and cool-down', 'volume, intensity, and frequency'],
    hint: 'Footwear, and gear that protects the athlete.',
    reveal: 'Proper equipment is good shoes, and protective gear. The notes do not name a required shoe type.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-load',
    region: 'TRAINING LOAD',
    prompt: 'What does training load analysis focus on, in gradual-onset overuse cases?',
    official: 'volume, intensity, and frequency',
    aliases: ['volume, intensity, and frequency'],
    choices: [
      'volume, intensity, and frequency',
      'learning to land and pivot properly',
      'listen to your body, rest is training',
    ],
    hint: 'Three load words, then biomechanics and equipment.',
    reveal:
      'Assessment focuses on training load analysis — volume, intensity, and frequency — plus biomechanics and equipment. Sensible training load and recovery is a prevention theme, and gradual-onset cases also ask about load, frequency, recovery, movement, and equipment.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-overuse',
    region: 'RECOVERY',
    prompt: 'What is the overuse pattern?',
    official: 'repetitive loading without sufficient recovery',
    aliases: ['repetitive loading without sufficient recovery'],
    choices: [
      'repetitive loading without sufficient recovery',
      'a single high-force event with immediate symptoms',
      'force applied only at the injury site',
    ],
    hint: 'Overuse is cumulative, and recovery time is part of the definition.',
    reveal:
      "Overuse is repetitive sub-maximal loading of a tissue without sufficient recovery time. The cumulative microtrauma exceeds the tissue's ability to repair itself. A single high-force event with immediate symptoms is macrotrauma; force applied at the injury site is direct trauma.",
    focus: REST,
  },
]

function compactNorm(raw: string): string {
  return normalizeAnswerText(raw).replace(/\s+/g, '')
}

function isProperPrefixOfAlias(typed: string, aliases: readonly string[]): boolean {
  const compact = compactNorm(typed)
  if (!compact) return false
  return aliases.some((alias) => {
    const other = compactNorm(alias)
    return other.length > compact.length && other.startsWith(compact)
  })
}

export function preventionTypeMatch(
  step: PreventionTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function preventionTypeReject(
  step: PreventionTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'confirm',
): string | null {
  if (!step.rejects) return null
  for (const reject of step.rejects) {
    if (!matchAliases(typed, reject.aliases, 'confirm', reject.aliases[0] ?? '')) continue
    if (mode === 'live' && isProperPrefixOfAlias(typed, step.aliases)) continue
    return reject.message
  }
  return null
}
