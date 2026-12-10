/**
 * Sport performance topic 3: getting stronger and more powerful.
 * Maintainer note: official facts follow HPHS4059 Lecture 2 (Fitness Components)
 * and Lecture 3 (Introduction to Exercise Physiology). Learners never see course codes.
 * Fibre copy is the lecture-authored sentences only. Do not import Type IIb,
 * pasted fibre tables, or elite fibre percentages.
 * No mesh. The book-read flag hides the stage for this module's Learn and Quiz.
 * Power is never a typable official here. 1RM is an alias only, never displayed.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch.ts'

export type StrongerLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

export type StrongerTypeStep = {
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

export type StrongerQuizStep = StrongerTypeStep

export const STRONGER_SOURCES =
  'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.'

export const STRONGER_CARD6_CLOSE =
  'Fibre type is partly a matter of heredity, and training can still improve physiological qualities. To get stronger or more powerful, the work has to be demanding enough, and then it has to progress. This lesson does not give a set-and-repetition programme, a percentage of one-repetition maximum, or a load-velocity plan, and it does not teach what happens when training stops.'

export const STRONGER_LEARN: readonly StrongerLearnCard[] = [
  {
    id: 'after-faster',
    kicker: 'Sport · performance',
    title: 'After the demand profile, and after getting faster',
    paragraphs: [
      'Every sport asks something different of the body. The demands of the sport already covered how to read that: which fitness components the activity needs, which energy systems the efforts use, and which major muscles and joints do the work. Getting faster already covered speed, a short all-out effort, and sprinting.',
      'This lesson is about getting stronger and more powerful. Muscular strength is the maximal force that a muscle or muscle group is able to generate in one trial. Power is the ability to produce maximum force in the shortest time. Those two names were already defined in The demands of the sport. This lesson stays with those definitions and goes into how they are measured, how they differ, and what that means for training them — without turning the page into a programming course.',
      'This lesson does not reteach the full demand profile, the speed lesson, or how a named muscle pulls on a bone — that stays in Anatomy of movement. Later lessons cover lasting longer, changing direction, and recovering well.',
    ],
  },
  {
    id: 'strength',
    kicker: 'Strength',
    title: 'Maximal force in one trial',
    paragraphs: [
      'Muscular strength is the maximal force that a muscle or muscle group is able to generate in one trial. It is one component of health-related physical fitness, already named in The demands of the sport. This lesson stays with that definition. It does not reteach the whole health-related list.',
      'One measurement is a one-repetition maximum: the most a person can complete for a single repetition. Another common test of the arm’s muscular strength is a handgrip test.',
      'Those tests are ways of measuring muscular strength, not second official names for the component, and not a training plan. This lesson does not teach a testing protocol, a load as a percentage of one-repetition maximum, or a set-and-repetition programme.',
    ],
  },
  {
    id: 'mixed-and-contrast',
    kicker: 'Strength',
    title: 'Not every test is strength alone',
    paragraphs: [
      'Chinning and push-ups include both muscle strength and endurance. They are mixed examples, not a prescribed plan, and not a pure one-trial strength test.',
      'Muscular endurance is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance. That is a different quality from maximal force in one trial. How to last longer is a later lesson. This page does not teach a sit-up test, a flexed-arm hang, or an endurance programme.',
      'The kind of exercise that focuses on muscular strength is powerlifting, not a marathon. A marathon is an endurance effort. Naming that contrast is not a session plan for either activity.',
    ],
  },
  {
    id: 'power-measures',
    kicker: 'Power',
    title: 'Maximum force in the shortest time',
    paragraphs: [
      'Power is the ability to produce maximum force in the shortest time. That can be written as force divided by time. The name was already taught in The demands of the sport; this lesson does not ask you to type it again. It stays with that definition and turns to how power is measured, and how it differs from muscular strength.',
      'Measurements of power are a vertical jump, a standing long jump, and throwing an implement or hitting a ball. Those tests are ways of measuring power, not second official names for the component, and not jump-height or throw-distance targets to train toward.',
      'Power is not muscular strength. Strength is maximal force in one trial; power is that force produced in the shortest time. Power is also not speed, already taught as the time required to travel from one location to another, and it is not an energy system. A short all-out effort may be fuelled by the ATP-PC system, already covered in Getting faster; that system is not the official name of power. This lesson does not reteach energy systems, sprinting, or how to last longer.',
    ],
  },
  {
    id: 'fibres',
    kicker: 'Muscle fibres',
    title: 'Fast-twitch and slow-twitch fibres',
    paragraphs: [
      'It is generally agreed that three individual human skeletal muscle fibres exist: two subtypes of fast-twitch fibres, identified as type IIx and type IIa, and a slow-twitch fibre, identified as type I.',
      'The distribution of different types of muscle fibres is primarily determined by heredity, but it can also be affected by training. Heredity itself is unchangeable, and physiological qualities can still be improved by regular physical activity — for example, a slow-twitch muscle fibre’s aerobic capacity.',
      'The percentage of slow and fast fibres is not identical in all the muscles of the body. The percentage is nevertheless similar in the arms and the legs.',
      'This lesson does not turn fibre type into a programme, and it does not claim that having more of one fibre type makes someone a sprinter or a distance athlete. Anatomy of movement still teaches named muscles and joint motions; this page does not reteach those names.',
    ],
  },
  {
    id: 'together',
    kicker: 'Putting it together',
    title: 'How to think about getting stronger and more powerful',
    paragraphs: [
      'Getting stronger starts with muscular strength: the maximal force a muscle or muscle group can generate in one trial, measured in this lesson by a one-repetition maximum and, for the arm, by a handgrip test. Chinning and push-ups include both muscle strength and endurance, so they are not a pure one-trial test and not a plan. The kind of exercise that focuses on muscular strength is powerlifting, not a marathon.',
      'Getting more powerful is a different quality: maximum force in the shortest time, measured by a vertical jump, a standing long jump, and throwing an implement or hitting a ball. Training still has to be specific to the actions and the muscle groups the sport needs — a reminder from earlier lessons, not a new official here. Anatomy of movement already teaches how named muscles produce joint motion. That is a reminder, not a new official for this quiz.',
      STRONGER_CARD6_CLOSE,
    ],
  },
  {
    id: 'later',
    kicker: 'Sport · performance',
    title: 'What this lesson does not teach',
    paragraphs: [
      'This lesson does not give a set-and-repetition programme, a percentage of one-repetition maximum, or a load-velocity plan, and it is not a periodization or programming course.',
      'Later Sport performance topics, each as its own Learn and Quiz, are: lasting longer (endurance and energy systems, including work-to-rest guidance); changing direction (agility and movement quality); and recovering well (rest, load, staying ready).',
    ],
  },
]

const POWER_NOT_STRENGTH =
  'Power is the ability to produce maximum force in the shortest time, already named in The demands of the sport. This blank is muscular strength.'
const MEASURE_NOT_STRENGTH =
  'One-repetition maximum is a measurement, and 1RM is only an abbreviation for that measurement, not the official name being asked. This blank is muscular strength.'
const GRIP_NOT_STRENGTH =
  'A handgrip test is a measurement, not the official name of the component. This blank is muscular strength.'
const ENDURANCE_NOT_STRENGTH =
  'Muscular endurance is repeated contractions against resistance. This blank is muscular strength.'
const LIFT_NOT_STRENGTH =
  'Powerlifting is the kind of exercise that focuses on muscular strength. This blank is the component’s name, muscular strength.'
const MEASURE_NOT_LIFT =
  'One-repetition maximum is a measurement, and 1RM is only an abbreviation for that measurement, not the official name being asked. This blank is powerlifting.'
const MARATHON_NOT_LIFT = 'A marathon is the endurance contrast. This blank is powerlifting.'
const POWER_NOT_LIFT =
  'Power is the skill-related quality (maximum force in the shortest time), not the exercise named here. This blank is powerlifting.'
const WEIGHT_NOT_LIFT = 'This blank is the official name used in this lesson, powerlifting.'
const STRENGTH_NOT_LIFT = 'Muscular strength is the component. This blank is powerlifting.'
const JUMP_NOT_LIFT = 'A vertical jump is a measurement of power. This blank is powerlifting.'

const MEASUREMENT_ALIASES = [
  'one-repetition maximum',
  'one-repetition-maximum',
  'one repetition maximum',
  '1RM',
  '1 RM',
  '1-RM',
  'one-repetition-maximum (1RM)',
  'one-repetition-maximum (1RM) measurement',
] as const

export const STRONGER_QUIZ: readonly StrongerQuizStep[] = [
  {
    kind: 'type',
    id: 'type-strength',
    region: 'NAME IT',
    prompt: 'Type the health-related component that is the maximal force a muscle or muscle group is able to generate in one trial.',
    official: 'muscular strength',
    aliases: ['muscular strength', 'muscle strength', 'strength'],
    hint: 'It is maximal force in one trial, not force in the shortest time, and not a test name.',
    reveal:
      'Muscular strength is the maximal force that a muscle or muscle group is able to generate in one trial. One-repetition maximum and a handgrip test are measurements, not second official names. Power is a different quality: maximum force in the shortest time. This blank is the component’s name, muscular strength. It is not a repeat of the typable name power already used in The demands of the sport.',
    rejects: [
      { aliases: ['power', 'muscular power'], message: POWER_NOT_STRENGTH },
      { aliases: MEASUREMENT_ALIASES, message: MEASURE_NOT_STRENGTH },
      { aliases: ['handgrip test', 'handgrip', 'hand-grip test', 'grip test'], message: GRIP_NOT_STRENGTH },
      { aliases: ['muscular endurance', 'muscle endurance'], message: ENDURANCE_NOT_STRENGTH },
      { aliases: ['powerlifting', 'power lifting'], message: LIFT_NOT_STRENGTH },
    ],
  },
  {
    kind: 'type',
    id: 'type-powerlifting',
    region: 'NAME IT',
    prompt: 'Type the kind of exercise that focuses on muscular strength, as contrasted with a marathon.',
    official: 'powerlifting',
    aliases: ['powerlifting', 'power lifting'],
    hint: 'It is not a long endurance race.',
    reveal:
      'The kind of exercise that focuses on muscular strength is powerlifting, not a marathon. Naming that contrast is not a session plan for either activity.',
    rejects: [
      { aliases: ['marathon', 'a marathon'], message: MARATHON_NOT_LIFT },
      { aliases: ['power', 'muscular power'], message: POWER_NOT_LIFT },
      { aliases: ['weightlifting', 'weight lifting', 'olympic weightlifting'], message: WEIGHT_NOT_LIFT },
      { aliases: ['muscular strength', 'muscle strength', 'strength'], message: STRENGTH_NOT_LIFT },
      { aliases: MEASUREMENT_ALIASES, message: MEASURE_NOT_LIFT },
      { aliases: ['vertical jump', 'a vertical jump'], message: JUMP_NOT_LIFT },
    ],
  },
  {
    kind: 'type',
    id: 'type-one-rep',
    region: 'MEASURE',
    prompt: 'Which measurement of muscular strength is named for a single repetition?',
    official: 'one-repetition maximum',
    aliases: [
      'one-repetition maximum',
      'one-repetition-maximum',
      'one repetition maximum',
      '1RM',
      '1 RM',
      'one-repetition-maximum (1RM) measurement',
    ],
    choices: ['one-repetition maximum', 'vertical jump', 'throwing an implement or hitting a ball'],
    hint: 'It is a strength measurement named for one repetition, not a jump or a throw.',
    reveal:
      'One-repetition maximum is a measurement of muscular strength. Vertical jump, and throwing an implement or hitting a ball, are measurements of power. The abbreviation 1RM is only an alias, not the displayed official, and this lesson does not teach a percentage programme or a testing protocol.',
  },
  {
    kind: 'type',
    id: 'type-handgrip',
    region: 'MEASURE',
    prompt: 'Which test is a common item for measuring the arm’s muscular strength?',
    official: 'handgrip test',
    aliases: ['handgrip test', 'handgrip', 'hand-grip test', 'grip test'],
    choices: ['handgrip test', 'vertical jump', 'standing long jump'],
    hint: 'This test is named for the hand and the arm, not for a jump.',
    reveal:
      'A handgrip test is a common test item for measuring the arm’s muscular strength. Vertical jump and standing long jump are measurements of power, not of the arm’s muscular strength.',
  },
  {
    kind: 'type',
    id: 'type-mixed',
    region: 'CONTRAST',
    prompt: 'Chinning and push-ups include which qualities?',
    official: 'both muscle strength and endurance',
    aliases: [
      'both muscle strength and endurance',
      'both muscular strength and muscular endurance',
      'both strength and endurance',
    ],
    choices: ['both muscle strength and endurance', 'muscular strength only', 'power only'],
    hint: 'These examples are mixed; they are not a pure one-trial strength test, and they are not a power test.',
    reveal:
      'Chinning and push-ups include both muscle strength and endurance. They are mixed examples, not a prescribed plan, and not the same thing as a one-repetition maximum or a vertical jump.',
  },
  {
    kind: 'type',
    id: 'type-power-define',
    region: 'DEFINE',
    prompt: 'Power is the ability to produce which of the following?',
    official: 'maximum force in the shortest time',
    aliases: [
      'maximum force in the shortest time',
      'maximum force in the shortest time (force divided by time)',
      'Force/Time',
    ],
    choices: [
      'maximum force in the shortest time',
      'maximal force in one trial',
      'repeated muscular contractions against resistance',
    ],
    hint: 'Power is about force and time, not a single trial alone, and not repeated contractions.',
    reveal:
      'Power is the ability to produce maximum force in the shortest time, which can be written as force divided by time. Muscular strength is maximal force in one trial. Muscular endurance is repeated muscular contractions against resistance. This question asks for the definition, not for the typable name already used in The demands of the sport.',
  },
  {
    kind: 'type',
    id: 'type-power-measures',
    region: 'MEASURE',
    prompt: 'Which set is named as measurements of power?',
    official: 'vertical jump, standing long jump, and throwing an implement or hitting a ball',
    aliases: ['vertical jump, standing long jump, and throwing an implement or hitting a ball'],
    choices: [
      'vertical jump, standing long jump, and throwing an implement or hitting a ball',
      'one-repetition maximum and handgrip test',
      'chinning and push-ups',
    ],
    hint: 'Think of a jump, another jump from standing, and a throw or a hit — not a one-trial strength test.',
    reveal:
      'Power is measured by a vertical jump, a standing long jump, and throwing an implement or hitting a ball. One-repetition maximum and a handgrip test measure muscular strength. Chinning and push-ups include both muscle strength and endurance. Those tests are measurements, not a training plan, and not second official names for power.',
  },
  {
    kind: 'type',
    id: 'type-fibres',
    region: 'FIBRES',
    prompt: 'Which three human skeletal muscle fibre types are named in this lesson?',
    official: 'type I, type IIa, and type IIx',
    aliases: [
      'type I, type IIa, and type IIx',
      'type I (slow twitch), type IIa and type IIx (fast twitch)',
      'a slow-twitch fibre identified as type I and two fast-twitch subtypes identified as type IIa and type IIx',
    ],
    choices: [
      'type I, type IIa, and type IIx',
      'a slow-twitch type only, with no fast-twitch subtypes',
      'fast-twitch types only, with no slow-twitch type',
    ],
    hint: 'There are three named types: one slow-twitch type and two fast-twitch subtypes.',
    reveal:
      'There are three named human skeletal muscle fibre types: two subtypes of fast-twitch fibres, type IIx and type IIa, and a slow-twitch fibre, type I. This lesson does not ask you to type those codes, and it does not teach a fibre-type percentage or a claim that one type makes someone a sprinter.',
  },
  {
    kind: 'type',
    id: 'type-heredity',
    region: 'FIBRES',
    prompt: 'The distribution of fast-twitch and slow-twitch muscle fibres is primarily determined by what?',
    official: 'heredity, but it can also be affected by training',
    aliases: ['heredity, but it can also be affected by training'],
    choices: [
      'heredity, but it can also be affected by training',
      'training only, with no role for heredity',
      'heredity only, with no effect from training',
    ],
    hint: 'Heredity comes first in that sentence, but training is not ruled out, and qualities can still improve.',
    reveal:
      'The distribution of different types of muscle fibres is primarily determined by heredity, but it can also be affected by training. Heredity itself is unchangeable, and physiological qualities can still be improved by regular physical activity — for example, a slow-twitch muscle fibre’s aerobic capacity. This lesson does not teach a percentage change, and it does not claim that training rewrites heredity.',
  },
  {
    kind: 'type',
    id: 'type-distribution',
    region: 'FIBRES',
    prompt: 'How is the percentage of slow and fast fibres described across the body’s muscles?',
    official: 'not identical in all the muscles of the body, but similar in the arms and the legs',
    aliases: ['not identical in all the muscles of the body, but similar in the arms and the legs'],
    choices: [
      'not identical in all the muscles of the body, but similar in the arms and the legs',
      'identical in all the muscles of the body',
      'completely different in the arms and the legs, with no similarity',
    ],
    hint: 'The percentages are not the same in every muscle, but the arms and the legs are described as similar.',
    reveal:
      'The percentage of slow and fast fibres is not identical in all the muscles of the body. The percentage is nevertheless similar in the arms and the legs. This lesson does not give numeric fibre percentages for a sport, an athlete group, or a named muscle.',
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

export function strongerTypeMatch(
  step: StrongerTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function strongerTypeReject(
  step: StrongerTypeStep,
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
