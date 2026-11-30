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
      "Lesson 2's Detective's Toolkit has three tools. Toolkit #1 is the SOAP note, for the clinic. Toolkit #2 is the TOTAPS method, for the field. Toolkit #3 is Prevention, titled on the slide \"Stopping Crime Before It Happens.\"",
      'This module is only Toolkit #3. It does not reteach SOAP or TOTAPS.',
      "The lecture's closing takeaway is that the most important job is prevention and safety.",
      'Understanding mechanism of injury is also listed as foundational for prevention.',
    ],
  },
  {
    id: 'warmup',
    kicker: 'Prevention',
    title: 'Warm-up and cool-down',
    motion: false,
    focus: REST,
    paragraphs: [
      'The first Toolkit #3 bullet is proper warm-up and cool-down.',
      "The Lesson 2 summary's prevention sentence names an appropriate warm-up. The lecture slide pairs warm-up and cool-down together.",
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
      'The second Toolkit #3 bullet is strength and conditioning, especially glutes for knees, and shoulders for stability.',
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
      'The third Toolkit #3 bullet is neuromuscular training: learning to land and pivot properly.',
      'The Lesson 2 summary calls this movement and landing skills. The lecture wording, including pivoting, is the one to learn.',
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
      "The fourth Toolkit #3 bullet is listen to your body, with the lecture's own gloss: rest is training.",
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
      'The fifth Toolkit #3 bullet is proper equipment: good shoes, and protective gear.',
      "The same lecture's overuse assessment also asks about equipment, together with training load, biomechanics, and recovery, in gradual-onset cases.",
    ],
  },
  {
    id: 'load',
    kicker: 'Prevention',
    title: 'Training load and recovery',
    motion: false,
    focus: REST,
    paragraphs: [
      'The Lesson 2 summary lists sensible training load and recovery among the prevention themes. That theme is not a separate bullet on the Toolkit #3 slide. It comes from the summary and from the overuse slides in the same lecture.',
      "Overuse injury is repetitive sub-maximal loading of a tissue without sufficient recovery time. The cumulative microtrauma exceeds the tissue's ability to repair itself.",
      'Assessment of that pattern focuses on training load analysis (volume, intensity, frequency), biomechanics, and equipment. The summary also says to ask about load, frequency, recovery, movement, and equipment in gradual-onset cases.',
    ],
  },
]

const OTHER_TOOLKIT =
  'SOAP is the clinic note, TOTAPS is the pitch-side assessment, and STOP is on-field safety. This module is Toolkit #3.'

const PAIRED_WARMUP = 'The lecture pairs warm-up and cool-down in one bullet.'

export const PREVENTION_QUIZ: readonly PreventionQuizStep[] = [
  {
    kind: 'type',
    id: 'type-toolkit',
    region: 'NAME IT',
    prompt: 'Type the Lesson 2 toolkit this module is about.',
    official: 'injury prevention',
    aliases: ['injury prevention', 'prevention', 'toolkit 3', 'toolkit #3', 'toolkit three'],
    hint: 'It is Toolkit #3, and the lecture says this is your most important job, with safety.',
    reveal:
      "Toolkit #3 is prevention, titled on the slide \"Stopping Crime Before It Happens.\" SOAP is for the clinic, TOTAPS is for the field, and this module does not reteach those steps. The lecture's takeaway is that the most important job is prevention and safety.",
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
    prompt: 'Type the first Toolkit #3 habit, the one that prepares for activity and finishes it.',
    official: 'warm-up and cool-down',
    aliases: [
      'warm-up and cool-down',
      'warmup and cooldown',
      'warm up and cool down',
      'proper warm-up and cool-down',
      'proper warm-up / cool-down',
    ],
    hint: 'The lecture writes them as one bullet, with a slash between the two parts.',
    reveal: 'The first Toolkit #3 bullet is proper warm-up and cool-down. The notes do not set a duration or a named programme.',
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
    prompt: 'Type the Toolkit #3 training that especially targets the glutes and the shoulders.',
    official: 'strength and conditioning',
    aliases: ['strength and conditioning', 'strength & conditioning', 'strength/conditioning', 'S&C'],
    hint: 'The lecture especially names glutes for knees, and shoulders for stability.',
    reveal: 'Strength and conditioning, especially glutes for knees, and shoulders for stability. The notes do not name a specific exercise or dose.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-neuromuscular',
    region: 'NAME IT',
    prompt: 'Type the Toolkit #3 training that teaches landing and pivoting.',
    official: 'neuromuscular training',
    aliases: ['neuromuscular training', 'neuromuscular', 'NMT'],
    hint: "The lecture's gloss is learning to land and pivot properly.",
    reveal:
      "Neuromuscular training means learning to land and pivot properly. The summary says movement and landing skills; the official idea keeps the lecture's wording, including pivoting.",
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-emphasis',
    region: 'STRENGTH',
    prompt: 'What should strength and conditioning especially train, according to the lecture?',
    official: 'glutes for knees, shoulders for stability',
    aliases: ['glutes for knees, shoulders for stability'],
    choices: [
      'glutes for knees, shoulders for stability',
      'learning to land and pivot properly',
      'good shoes, protective gear',
    ],
    hint: 'The lecture names two body regions, and what each is for.',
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
    hint: 'The lecture names two movement skills, landing and pivoting.',
    reveal: 'Neuromuscular training is learning to land and pivot properly. The notes do not give a drill list or a jump-landing checklist.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-rest',
    region: 'REST',
    prompt: 'What does the lecture say about rest?',
    official: 'rest is training',
    aliases: ['rest is training'],
    choices: ['rest is training', 'warm-up and cool-down', 'good shoes, protective gear'],
    hint: 'The lecture puts this in parentheses after "listen to your body."',
    reveal: "The Toolkit #3 bullet is listen to your body, and the lecture's own gloss is that rest is training.",
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-equipment',
    region: 'EQUIPMENT',
    prompt: 'What does the lecture name as proper equipment?',
    official: 'good shoes, protective gear',
    aliases: ['good shoes, protective gear'],
    choices: ['good shoes, protective gear', 'warm-up and cool-down', 'volume, intensity, and frequency'],
    hint: 'The slide names footwear, and a second short phrase for what the athlete wears to be protected.',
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
    hint: 'The overuse slide lists three load words in brackets, then biomechanics and equipment.',
    reveal:
      'Assessment focuses on training load analysis — volume, intensity, and frequency — plus biomechanics and equipment. The Lesson 2 summary also asks about load, frequency, recovery, movement, and equipment in gradual-onset cases, and names sensible training load and recovery as a prevention theme.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-overuse',
    region: 'RECOVERY',
    prompt: 'What is the overuse pattern the lecture describes?',
    official: 'repetitive loading without sufficient recovery',
    aliases: ['repetitive loading without sufficient recovery'],
    choices: [
      'repetitive loading without sufficient recovery',
      'a single high-force event with immediate symptoms',
      'force applied only at the injury site',
    ],
    hint: 'Overuse is cumulative, and recovery time is part of the definition.',
    reveal:
      "Overuse is repetitive sub-maximal loading of a tissue without sufficient recovery time. The cumulative microtrauma exceeds the tissue's ability to repair itself. A single high-force event with immediate symptoms is macrotrauma; force applied at the injury site is direct trauma. Those contrasts come from the same Lesson 2 MOI section, not from another Rehab case.",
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
