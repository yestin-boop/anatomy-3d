/**
 * Sport performance topic 2: getting faster.
 * Maintainer note: official facts follow HPHS4059 Lectures 2 and 3.
 * Card 5 is a source-gap from Haugen, Seiler, Sandbakk, and Tønnessen (2019),
 * Sports Medicine — Open, opened at PMC6872694. Learners never see course codes.
 * No mesh. The book-read flag hides the stage for this module's Learn and Quiz.
 * Acceleration and maximal velocity are never typable officials.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch.ts'

export type FasterLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

export type FasterTypeStep = {
  kind: 'type'
  id: string
  region: string
  prompt: string
  official: string
  aliases: readonly string[]
  hint: string
  reveal: string
  choices?: readonly string[]
  rejects?: readonly { aliases: readonly string[]; message: string }[]
}

export type FasterQuizStep = FasterTypeStep

export const FASTER_SOURCES =
  'Sources: NSCA’s Essentials of Strength Training and Conditioning; Haugen, Seiler, Sandbakk, and Tønnessen, Sports Medicine — Open (2019). Title only.'

export const FASTER_LEARN: readonly FasterLearnCard[] = [
  {
    id: 'after-demands',
    kicker: 'Sport · performance',
    title: 'After the demand profile',
    paragraphs: [
      'Every sport asks something different of the body. The demands of the sport already covered how to read that: which fitness components the activity needs, which energy systems the efforts use, and which major muscles and joints do the work.',
      'This lesson is about getting faster. Speed is the time required to travel from one location to another. A short all-out effort is fuelled by the ATP-PC system. Specific anaerobic training such as sprinting brings specific anaerobic adaptations.',
      'This lesson does not reteach the full demand profile, and it does not reteach how a named muscle pulls on a bone — that stays in Anatomy of movement. Later lessons cover getting stronger and more powerful, lasting longer, changing direction, and recovering well.',
    ],
  },
  {
    id: 'speed',
    kicker: 'Speed',
    title: 'Time from one place to another',
    paragraphs: [
      'Speed is the time required to travel from one location to another. It is one component of skill-related fitness, already named in The demands of the sport. This lesson stays with that definition. It does not reteach the whole skill-related list.',
      'A measurement example is a sprinting test, for example a 50 metre sprint. That test is a way of measuring speed, not a second official name for the component.',
      'Speed is not reaction time. Reaction time is the time between receiving a command (a stimulus) and initiating a corresponding action. Speed is also not power, the ability to produce maximum force in the shortest time, and it is not agility, the ability to perform quick starts, sudden stops, and direction changes with accuracy. Power and changing direction are trained in later lessons.',
    ],
  },
  {
    id: 'atp-pc',
    kicker: 'Energy',
    title: 'Fuel for a short all-out effort',
    paragraphs: [
      'Anaerobic training of this kind involves short all-out exercise efforts. That is the effort this lesson is about, not prolonged sub-maximal work such as a long swim, run, or cycle.',
      'If the exercise duration is less than 10 seconds, the body will use the ATP-PC system to supply energy and will not generate a large amount of lactic acid.',
      'In the ATP-PC system, phosphocreatine (also called creatine phosphate) donates a phosphate so ADP can form ATP. Stores in muscle fibres are small, so this system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise. Beyond that point, the muscle must rely on other energy systems, already named in The demands of the sport: the glycolytic system and the oxidative system. A 400 or 800 metre run is the typical example when anaerobic activity lasts longer than 30 seconds. Those longer efforts are not the focus of this page.',
      'To improve the ATP-PC system, the duration of exercise should be short, the rest should be long, and the training intensity must be high. Exact work-to-rest figures, and how to last longer, belong in a later lesson.',
    ],
  },
  {
    id: 'sprint-specificity',
    kicker: 'Specificity',
    title: 'Sprint to train the sprint',
    paragraphs: [
      'Training must be specific to the sport concerned. Specific anaerobic training such as sprinting will bring about specific anaerobic adaptations, whereas endurance training such as a long-distance run will bring about specific aerobic adaptations.',
      'Specificity does not only refer to the energy systems. The muscle groups utilised, fibre type, actions performed, environmental conditions, and duration should all be taken into consideration.',
      'An athlete should identify the fitness components, the major muscles and joints required for a particular activity, and train those so they can be used effectively. This lesson is not a training calendar and not a programming course.',
    ],
  },
  {
    id: 'phases',
    kicker: 'A later distinction',
    title: 'Acceleration and maximal velocity',
    paragraphs: [
      'Speed is the time required to travel from one location to another, and a 50 metre sprint is a measurement example. Acceleration is not named as a separate official component in that definition.',
      'A later review of sprint running, written mainly about competitive 100-metre sprinting and also described as relevant to other sports where linear sprints occur, traditionally divides a 100-metre sprint into three main phases: acceleration, maximal velocity, and deceleration. In that picture, acceleration is the phase in which speed is still rising, and maximal velocity is the highest speed reached. Maximal velocity is strongly related to 100-metre sprint performance, and the best sprinters accelerate over a longer distance than lower performing counterparts.',
      'That three-phase picture is further reading, not an official name to type in this lesson. This lesson does not teach split times, flying-sprint distances, or a resisted-sprint recipe, and it does not turn the review into a programming course.',
    ],
  },
  {
    id: 'together',
    kicker: 'Putting it together',
    title: 'How to think about getting faster',
    paragraphs: [
      'Getting faster starts with the official definition of speed: the time required to travel from one location to another, measured in this lesson by a sprinting test such as a 50 metre sprint.',
      'A short all-out effort is fuelled by the ATP-PC system. Specific anaerobic training such as sprinting brings specific anaerobic adaptations. Identify the major muscles and joints the action needs. Anatomy of movement already teaches that gluteus maximus extends the thigh, and that it is the chief extensor of the flexed thigh in rising, climbing, and sprinting. That is a reminder, not a new official for this quiz.',
      'Acceleration and maximal velocity are a useful later distinction for a linear sprint. They are not official names to type from the notes in this lesson.',
    ],
  },
  {
    id: 'later',
    kicker: 'Sport · performance',
    title: 'What this lesson does not teach',
    paragraphs: [
      'This lesson does not give sprint times, split distances, or a resisted-sprint recipe, and it is not a periodization or programming course.',
      'Later Sport performance topics, each as its own Learn and Quiz, are: getting stronger and more powerful; lasting longer (endurance and energy systems, including work-to-rest guidance); changing direction (agility and movement quality); and recovering well (rest, load, staying ready).',
    ],
  },
]

const LATER_NOT_SPEED =
  'Acceleration is a later distinction, not an official name in this lesson. This blank is speed.'
const LATER_NOT_SPRINT =
  'Acceleration is a later distinction, not an official name in this lesson. This blank is sprinting.'
const MAX_NOT_SPEED =
  'Maximal velocity is a later distinction, not an official name in this lesson. This blank is speed.'
const MAX_NOT_SPRINT =
  'Maximal velocity is a later distinction, not an official name in this lesson. This blank is sprinting.'
const AGILITY_NOT_SPEED =
  'Agility is the ability to perform quick starts, sudden stops, and direction changes with accuracy. This blank is speed.'
const POWER_NOT_SPEED =
  'Power is the ability to produce maximum force in the shortest time. This blank is speed.'
const REACTION_NOT_SPEED =
  'Reaction time is the time between receiving a command (a stimulus) and initiating a corresponding action. This blank is speed.'
const COORD_NOT_SPEED =
  'Coordination is controlling different body parts to perform a movement. This blank is speed.'
const BALANCE_NOT_SPEED =
  'Balance is controlling body parts to maintain stability, static or dynamic. This blank is speed.'
const FITNESS_NOT_SPEED = 'This blank is the component’s name, speed.'
const MEASURE_NOT_SPRINT =
  'A 50 metre sprint is the measurement example for speed. This blank is sprinting.'
const KIND_NOT_SPRINT = 'That names the kind of training. This blank is the example, sprinting.'
const SPEED_NOT_SPRINT = 'Speed is the component. This blank is sprinting.'
const AEROBIC_NOT_SPRINT =
  'A long-distance run is the example for specific aerobic adaptations. This blank is sprinting.'
const ENDURANCE_NOT_SPRINT =
  'Endurance training such as a long-distance run brings specific aerobic adaptations. This blank is sprinting.'
const MIDDLE_NOT_SPRINT =
  'A 400 or 800 metre run is the typical example when anaerobic activity lasts longer than 30 seconds. This blank is sprinting.'

const LATER_ALIASES = ['acceleration', 'accelerate', 'accelerating'] as const
const MAX_ALIASES = ['maximal velocity', 'maximum velocity', 'max velocity'] as const

export const FASTER_QUIZ: readonly FasterQuizStep[] = [
  {
    kind: 'type',
    id: 'type-speed',
    region: 'NAME IT',
    prompt: 'Type the skill-related component that is the time required to travel from one location to another.',
    official: 'speed',
    aliases: ['speed'],
    hint: 'It is time to travel from one location to another, not the time between a stimulus and starting an action.',
    reveal:
      'Speed is the time required to travel from one location to another. A 50 metre sprint is a measurement example, not a second official name. Acceleration is not an official component name in this lesson.',
    rejects: [
      { aliases: LATER_ALIASES, message: LATER_NOT_SPEED },
      { aliases: MAX_ALIASES, message: MAX_NOT_SPEED },
      { aliases: ['agility'], message: AGILITY_NOT_SPEED },
      { aliases: ['power', 'muscular power'], message: POWER_NOT_SPEED },
      { aliases: ['reaction time', 'reaction-time'], message: REACTION_NOT_SPEED },
      { aliases: ['coordination'], message: COORD_NOT_SPEED },
      { aliases: ['balance'], message: BALANCE_NOT_SPEED },
      {
        aliases: [
          'fitness',
          'skill-related fitness',
          'skill related fitness',
          'sports-related fitness',
          'sport-related fitness',
          'sports-related physical fitness',
        ],
        message: FITNESS_NOT_SPEED,
      },
    ],
  },
  {
    kind: 'type',
    id: 'type-measure',
    region: 'MEASURE',
    prompt: 'Which measurement is the example given for speed?',
    official: 'a 50 metre sprint',
    aliases: [
      'a 50 metre sprint',
      '50 metre sprint',
      '50 m sprint',
      '50m sprint',
      '50m sprinting',
      'sprinting tests',
      'a sprinting test such as a 50 metre sprint',
    ],
    choices: ['a 50 metre sprint', 'a 400 or 800 metre run', 'a long-distance run'],
    hint: 'The example is a short sprinting test, not a middle-distance or endurance run.',
    reveal:
      'Speed is measured with sprinting tests, for example a 50 metre sprint. That test is a measurement example, not the official name of the component. A 400 or 800 metre run is the typical example when anaerobic activity lasts longer than 30 seconds. A long-distance run is the specificity contrast for aerobic adaptations.',
  },
  {
    kind: 'type',
    id: 'type-atp-pc',
    region: 'ENERGY',
    prompt: 'If the exercise duration is less than 10 seconds, which system will the body use to supply energy?',
    official: 'the ATP-PC system',
    aliases: [
      'the ATP-PC system',
      'ATP-PC system',
      'ATP-PC',
      'ATP-PCr system',
      'phosphocreatine system',
      'creatine phosphate system',
    ],
    choices: ['the ATP-PC system', 'the glycolytic system', 'the oxidative system'],
    hint: 'This is the immediate system for a short all-out effort, and it will not generate a large amount of lactic acid.',
    reveal:
      'If the exercise duration is less than 10 seconds, the body will use the ATP-PC system and will not generate a large amount of lactic acid. The same system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise. Official displayed wording is the ATP-PC system. This blank is not the 3-to-15-second duration already asked in The demands of the sport.',
  },
  {
    kind: 'type',
    id: 'type-sprinting',
    region: 'NAME IT',
    prompt: 'Type the example of specific anaerobic training that brings about specific anaerobic adaptations.',
    official: 'sprinting',
    aliases: ['sprinting', 'a sprint'],
    hint: 'It is a short, fast run, named as the anaerobic example.',
    reveal:
      'Specific anaerobic training such as sprinting will bring about specific anaerobic adaptations, whereas endurance training such as a long-distance run will bring about specific aerobic adaptations.',
    rejects: [
      {
        aliases: [
          'a 50 metre sprint',
          '50 metre sprint',
          '50 m sprint',
          '50m sprint',
          '50m sprinting',
          'a sprinting test',
          'sprinting tests',
          'sprinting test',
        ],
        message: MEASURE_NOT_SPRINT,
      },
      { aliases: ['anaerobic training', 'specific anaerobic training'], message: KIND_NOT_SPRINT },
      { aliases: ['speed'], message: SPEED_NOT_SPRINT },
      { aliases: LATER_ALIASES, message: LATER_NOT_SPRINT },
      { aliases: MAX_ALIASES, message: MAX_NOT_SPRINT },
      { aliases: ['a long-distance run', 'long-distance run', 'long distance run'], message: AEROBIC_NOT_SPRINT },
      { aliases: ['endurance training', 'endurance exercise training'], message: ENDURANCE_NOT_SPRINT },
      { aliases: ['a 400 or 800 metre run', '400 or 800 metre run', '400 metre run', '800 metre run'], message: MIDDLE_NOT_SPRINT },
    ],
  },
  {
    kind: 'type',
    id: 'type-adaptations',
    region: 'SPECIFICITY',
    prompt: 'What does specific anaerobic training such as sprinting bring about?',
    official: 'specific anaerobic adaptations',
    aliases: ['specific anaerobic adaptations'],
    choices: [
      'specific anaerobic adaptations',
      'specific aerobic adaptations',
      'specific adaptations only in the energy systems, not in the muscle groups used',
    ],
    hint: 'The contrast is a long-distance run, which brings a different kind of adaptation. Specificity is not only about energy systems.',
    reveal:
      'Specific anaerobic training such as sprinting brings specific anaerobic adaptations. A long-distance run brings specific aerobic adaptations. Specificity also takes in the muscle groups utilised, fibre type, actions, environment, and duration, not only the energy systems.',
  },
  {
    kind: 'type',
    id: 'type-effort',
    region: 'ENERGY',
    prompt: 'Anaerobic training of this kind involves which efforts?',
    official: 'short all-out exercise efforts',
    aliases: ['short all-out exercise efforts'],
    choices: [
      'short all-out exercise efforts',
      'prolonged periods of sub-maximal exercise',
      'efforts longer than 30 seconds, such as a 400 or 800 metre run',
    ],
    hint: 'This lesson is about a short, all-out effort, not a middle-distance run and not a long easy session.',
    reveal:
      'Anaerobic training of this kind involves short all-out exercise efforts. Prolonged sub-maximal exercise is how aerobic training is described. A 400 or 800 metre run is the typical example when anaerobic activity lasts longer than 30 seconds, not the short all-out case.',
  },
  {
    kind: 'type',
    id: 'type-lactic',
    region: 'ENERGY',
    prompt: 'If the exercise duration is less than 10 seconds, what is true of lactic acid?',
    official: 'the body will not generate a large amount of lactic acid',
    aliases: ['the body will not generate a large amount of lactic acid'],
    choices: [
      'the body will not generate a large amount of lactic acid',
      'the body generates a large amount of lactic acid, as when the duration is longer than 30 seconds',
      'stores in muscle fibres last for many minutes without other systems',
    ],
    hint: 'A short effort on this system does not build a large amount of lactic acid. The stores themselves are small.',
    reveal:
      'If the exercise duration is less than 10 seconds, the body will use the ATP-PC system and will not generate a large amount of lactic acid. A large amount of lactic acid is the description when duration is longer than 30 seconds. Stores in muscle fibres are small, so this system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise.',
  },
  {
    kind: 'type',
    id: 'type-improve',
    region: 'ENERGY',
    prompt: 'To improve the ATP-PC system, how should the work, rest, and intensity be set?',
    official: 'the duration of exercise should be short, the rest should be long, and the intensity must be high',
    aliases: ['the duration of exercise should be short, the rest should be long, and the intensity must be high'],
    choices: [
      'the duration of exercise should be short, the rest should be long, and the intensity must be high',
      'the duration of exercise should be long, the rest should be short, and the intensity must be low',
      'any duration is fine, because a 50 metre sprint is the official name of the component',
    ],
    hint: 'The work is short, the rest is long, and the intensity is high. Exact ratios come in a later lesson.',
    reveal:
      'To improve the ATP-PC system, the duration of exercise should be short, the rest should be long, and the training intensity must be high. This lesson does not ask for a work-to-rest ratio. Those figures belong with lasting longer. A 50 metre sprint is a measurement example for speed, not the official name of the component, and not a reason to ignore rest or intensity.',
  },
  {
    kind: 'type',
    id: 'type-definition',
    region: 'SPEED',
    prompt: 'Which definition is speed?',
    official: 'the time required to travel from one location to another',
    aliases: ['the time required to travel from one location to another'],
    choices: [
      'the time required to travel from one location to another',
      'the time between receiving a command (stimulus) and initiating a corresponding action',
      'the ability to produce maximum force in the shortest time',
    ],
    hint: 'Speed is travel time from one location to another. The other two definitions were named as contrasts, not as this answer.',
    reveal:
      'Speed is the time required to travel from one location to another. Reaction time is the time between receiving a command (a stimulus) and initiating a corresponding action. Power is the ability to produce maximum force in the shortest time. Those last two are not this blank, and how to train them is not this lesson.',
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

export function fasterTypeMatch(
  step: FasterTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function fasterTypeReject(
  step: FasterTypeStep,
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
