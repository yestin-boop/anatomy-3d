/**
 * Sport performance topic 5: changing direction.
 * Maintainer note: official facts for balance, coordination, and the named
 * measurements follow HPHS4059 Lecture 2 (Fitness Components). Lecture 3 was
 * opened and does not carry these officials. Learners never see course codes.
 * No mesh. The book-read flag hides the stage for the whole Learn and Quiz.
 * No prose muscle reminder and no quiet-stance reminder.
 * Typable officials are balance and coordination only. Agility stays typable
 * in The demands of the sport and is rejected here.
 * Card 5 is further reading from Sheppard and Young, Journal of Sports
 * Sciences (2006), which was opened. Young, Rayner, and Talpey, Sports
 * Medicine — Open (2021), doi 10.1186/s40798-021-00304-y, was also opened
 * as a later restatement and is not on the Sources line. The authors of
 * that article are Young, Rayner, and Talpey, not Nimphius. A Nimphius
 * paper was not opened. Do not official course distances, a prone start,
 * a hold-time, a 30-second wall-toss protocol, or a wobble board.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch.ts'

export type ChangingLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

export type ChangingTypeStep = {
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

export type ChangingQuizStep = ChangingTypeStep

export const CHANGING_SOURCES =
  'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning; Sheppard and Young, Journal of Sports Sciences (2006). Title only.'

export const CHANGING_LEARN: readonly ChangingLearnCard[] = [
  {
    id: 'after-lasting',
    kicker: 'Sport · performance',
    title: 'After lasting longer',
    paragraphs: [
      'Every sport asks something different of the body. The demands of the sport already covered how to read that, and already named agility: the ability to perform quick starts, sudden stops, and direction changes with accuracy. Getting faster covered speed. Getting stronger and more powerful covered muscular strength and power. Lasting longer covered endurance and the training figures for lasting longer.',
      'This lesson is about changing direction. It does not ask you to type agility again. It goes deeper on two related skill-related qualities that were named but not officialed in their own right: balance and coordination, including how they are measured, and on the named measurements of agility.',
      'The menu phrase “movement quality” is a title for this topic, not an official lecture name, and it is not something to type. This lesson is not a drill catalogue or a programming course. Injury prevention already taught neuromuscular training as learning to land and pivot properly; this lesson does not reteach that habit. Later, a lesson on recovering well will cover rest, load, and staying ready.',
    ],
  },
  {
    id: 'agility-apply',
    kicker: 'Agility',
    title: 'Starts, stops, and direction changes',
    paragraphs: [
      'Agility is the ability to perform quick starts, sudden stops, and direction changes with accuracy. That definition, and the name itself, were already officialed in The demands of the sport. This page stays with that definition. It does not reteach the whole skill-related list, and it does not ask for the name again.',
      'The named measurements of agility are a zig-zag run and the Illinois agility test. Those tests are ways of measuring the component, not a second official name for it, and not a prescribed training drill. Course layouts may be shown for those tests; this lesson does not turn those layouts into official distances or a testing protocol.',
      'Agility is not speed, the time required to travel from one location to another, already officialed in Getting faster. It is also not reaction time, the time between receiving a command (a stimulus) and initiating a corresponding action. Changing direction in this lesson is about starts, stops, and direction changes with accuracy, together with the balance and coordination taught on the next pages.',
    ],
  },
  {
    id: 'balance',
    kicker: 'Balance',
    title: 'Keeping stability, still or moving',
    paragraphs: [
      'Balance is controlling body parts to maintain stability. It was already named in The demands of the sport as one of the skill-related components. This lesson treats it in its own right.',
      'Two types are named. Static balance is the ability to retain the centre of mass above the base of support in a stationary position. Dynamic balance is the ability to maintain balance with body movement.',
      'The named measurements are a stand on one leg with the eyes closed, and a stand on a stabilometer. Those tests are ways of measuring the component, not a second official name, and not a prescribed hold-time or score you should train.',
      'Balance is not agility, and it is not coordination. Agility is starts, stops, and direction changes with accuracy. Coordination is controlling different body parts to perform a movement, on the next page.',
    ],
  },
  {
    id: 'coordination',
    kicker: 'Coordination',
    title: 'Different body parts, one movement',
    paragraphs: [
      'Coordination is controlling different body parts to perform a movement. It was already named in The demands of the sport as one of the skill-related components. This lesson treats it in its own right.',
      'The named measurements are an alternate wall toss test and a dribble and toss drill. Those tests are ways of measuring the component, not a second official name, and not a prescribed training drill or a weekly plan.',
      'Coordination is not balance, and it is not agility. Balance is controlling body parts to maintain stability. Agility is starts, stops, and direction changes with accuracy, already officialed as a name in The demands of the sport.',
    ],
  },
  {
    id: 'distinction',
    kicker: 'A later distinction',
    title: 'A response to a stimulus',
    paragraphs: [
      'The official definition of agility in this lesson, already officialed in The demands of the sport, is the ability to perform quick starts, sudden stops, and direction changes with accuracy. A zig-zag run and the Illinois agility test are the named measurements of that quality, not a second official name.',
      'A later review of agility, written to clarify how the term is used in sport science, proposes a narrower definition: a rapid whole-body movement with change of velocity or direction in response to a stimulus. In that picture, running a pre-planned pattern around stationary objects — the review names zig-zag runs among examples that have traditionally been called agility — is described as change-of-direction speed rather than agility, because there is no response to a stimulus.',
      'That distinction is further reading, not an official name to type in this lesson, and it does not replace the official definition. This lesson does not invent a change-of-direction programme, weekly plans, or sport-specific cut times.',
    ],
  },
  {
    id: 'together',
    kicker: 'Putting it together',
    title: 'How to think about changing direction',
    paragraphs: [
      'Changing direction, in this lesson, sits on three related skill-related qualities. Agility is starts, stops, and direction changes with accuracy, already officialed as a name earlier, and measured here by a zig-zag run and the Illinois agility test. Balance is controlling body parts to maintain stability, static or dynamic, measured by a one-leg stand with the eyes closed and by a stand on a stabilometer. Coordination is controlling different body parts to perform a movement, measured by an alternate wall toss test and a dribble and toss drill.',
      'Those qualities are not speed, and they are not power. Speed and power were already officialed in earlier lessons.',
      'Injury prevention already taught neuromuscular training as learning to land and pivot properly. That habit stays there. This lesson does not reteach it, and it does not make landing or pivoting a new official. The menu phrase “movement quality” is still not a lecture official.',
    ],
  },
  {
    id: 'later',
    kicker: 'Sport · performance',
    title: 'What this lesson does not teach',
    paragraphs: [
      'This lesson does not give a change-of-direction programme, a weekly plan, or sport-specific cut times, and it is not a drill catalogue or a programming course. The official definition of agility remains the one already officialed in The demands of the sport.',
      'The later Sport performance topic, as its own Learn and Quiz, is: recovering well (rest, load, staying ready).',
    ],
  },
]

const AGILITY_NOT_BALANCE =
  'Agility is starts, stops, and direction changes with accuracy, already officialed as a typable name in The demands of the sport. This blank is balance.'
const COORDINATION_NOT_BALANCE =
  'Coordination is controlling different body parts to perform a movement. This blank is balance.'
const TYPES_NOT_BALANCE =
  'Those are the two named types of balance. This blank is the component’s name, balance.'
const NOT_OFFICIAL_BALANCE =
  'Those are not official names in this lesson. This blank is balance.'
const NEURO_NOT_BALANCE =
  'Landing and pivoting was already officialed in Injury prevention. This blank is balance.'
const STABILITY_NOT_BALANCE =
  'Stability is what balance maintains. This blank is the component’s name, balance.'
const SPEED_NOT_BALANCE =
  'Speed is the time required to travel from one location to another, already officialed in Getting faster. This blank is balance.'
const POWER_NOT_BALANCE = 'Power was already officialed in an earlier lesson. This blank is balance.'
const REACTION_NOT_BALANCE =
  'Reaction time is the time between receiving a command and initiating a corresponding action. This blank is balance.'

const AGILITY_NOT_COORDINATION =
  'Agility is starts, stops, and direction changes with accuracy, already officialed as a typable name in The demands of the sport. This blank is coordination.'
const BALANCE_NOT_COORDINATION =
  'Balance is controlling body parts to maintain stability. This blank is coordination.'
const TESTS_NOT_COORDINATION =
  'Those are measurements, not the official name of the component. This blank is coordination.'
const NOT_OFFICIAL_COORDINATION =
  'Those are not official names in this lesson. This blank is coordination.'
const SPEED_NOT_COORDINATION =
  'Speed is the time required to travel from one location to another, already officialed in Getting faster. This blank is coordination.'
const POWER_NOT_COORDINATION = 'Power was already officialed in an earlier lesson. This blank is coordination.'
const REACTION_NOT_COORDINATION =
  'Reaction time is the time between receiving a command and initiating a corresponding action. This blank is coordination.'

const NOT_AN_OFFICIAL = [
  'movement quality',
  'change of direction',
  'change-of-direction speed',
  'change of direction speed',
  'COD',
  'cod',
]

export const CHANGING_QUIZ: readonly ChangingQuizStep[] = [
  {
    kind: 'type',
    id: 'type-balance',
    region: 'NAME IT',
    prompt: 'Type the skill-related component that is controlling body parts to maintain stability.',
    official: 'balance',
    aliases: ['balance'],
    hint: 'It is stability, still or moving, not starts and stops, and not a type name.',
    reveal:
      'Balance is controlling body parts to maintain stability. Static balance and dynamic balance are the two named types, not the official name of the component. Agility is starts, stops, and direction changes with accuracy, already officialed as a typable name in The demands of the sport, and is not this blank. Coordination is controlling different body parts to perform a movement. Movement quality is a menu phrase, not a lecture official.',
    rejects: [
      { aliases: ['agility'], message: AGILITY_NOT_BALANCE },
      { aliases: ['coordination'], message: COORDINATION_NOT_BALANCE },
      { aliases: ['static balance', 'dynamic balance'], message: TYPES_NOT_BALANCE },
      { aliases: NOT_AN_OFFICIAL, message: NOT_OFFICIAL_BALANCE },
      { aliases: ['neuromuscular training', 'learning to land and pivot properly'], message: NEURO_NOT_BALANCE },
      { aliases: ['stability'], message: STABILITY_NOT_BALANCE },
      { aliases: ['speed'], message: SPEED_NOT_BALANCE },
      { aliases: ['power'], message: POWER_NOT_BALANCE },
      { aliases: ['reaction time'], message: REACTION_NOT_BALANCE },
    ],
  },
  {
    kind: 'type',
    id: 'type-coordination',
    region: 'NAME IT',
    prompt: 'Type the skill-related component that is controlling different body parts to perform a movement.',
    official: 'coordination',
    aliases: ['coordination'],
    hint: 'It is different body parts doing one movement, not stability, and not a test name.',
    reveal:
      'Coordination is controlling different body parts to perform a movement. An alternate wall toss test and a dribble and toss drill are measurements, not second official names. Balance is controlling body parts to maintain stability. Agility is starts, stops, and direction changes with accuracy, already officialed as a typable name in The demands of the sport, and is not this blank.',
    rejects: [
      { aliases: ['agility'], message: AGILITY_NOT_COORDINATION },
      { aliases: ['balance'], message: BALANCE_NOT_COORDINATION },
      {
        aliases: ['alternate wall toss test', 'dribble and toss drill', 'wall toss', 'dribble and toss'],
        message: TESTS_NOT_COORDINATION,
      },
      { aliases: NOT_AN_OFFICIAL, message: NOT_OFFICIAL_COORDINATION },
      { aliases: ['speed'], message: SPEED_NOT_COORDINATION },
      { aliases: ['power'], message: POWER_NOT_COORDINATION },
      { aliases: ['reaction time'], message: REACTION_NOT_COORDINATION },
    ],
  },
  {
    kind: 'type',
    id: 'type-static-balance',
    region: 'BALANCE',
    prompt: 'What is static balance?',
    official: 'the ability to retain the centre of mass above the base of support in a stationary position',
    aliases: ['the ability to retain the centre of mass above the base of support in a stationary position'],
    choices: [
      'the ability to retain the centre of mass above the base of support in a stationary position',
      'the ability to maintain balance with body movement',
      'the ability to perform quick starts, sudden stops, and direction changes with accuracy',
    ],
    hint: 'Static balance is stability in a stationary position, not balance with body movement, and not agility.',
    reveal:
      'Static balance is the ability to retain the centre of mass above the base of support in a stationary position. Dynamic balance is the ability to maintain balance with body movement. The third definition is agility, already officialed as a typable name in The demands of the sport, and is not this blank. The official spelling is centre; center is the same idea if it ever appears as an alias, but it is not the displayed official.',
  },
  {
    kind: 'type',
    id: 'type-dynamic-balance',
    region: 'BALANCE',
    prompt: 'What is dynamic balance?',
    official: 'the ability to maintain balance with body movement',
    aliases: ['the ability to maintain balance with body movement'],
    choices: [
      'the ability to maintain balance with body movement',
      'the ability to retain the centre of mass above the base of support in a stationary position',
      'controlling different body parts to perform a movement',
    ],
    hint: 'Dynamic balance is stability with body movement, not a stationary position, and not coordination.',
    reveal:
      'Dynamic balance is the ability to maintain balance with body movement. Static balance is the ability to retain the centre of mass above the base of support in a stationary position. The third definition is coordination, not this blank.',
  },
  {
    kind: 'type',
    id: 'type-balance-measures',
    region: 'BALANCE',
    prompt: 'Which measurements are named for balance?',
    official: 'a stand on one leg with the eyes closed, and a stand on a stabilometer',
    aliases: ['a stand on one leg with the eyes closed, and a stand on a stabilometer'],
    choices: [
      'a stand on one leg with the eyes closed, and a stand on a stabilometer',
      'an alternate wall toss test and a dribble and toss drill',
      'a zig-zag run and the Illinois agility test',
    ],
    hint: 'One test is a one-leg stand with the eyes closed. The other names a stabilometer.',
    reveal:
      'Balance is measured, in this lesson, by a stand on one leg with the eyes closed, and by a stand on a stabilometer. Those tests are not a prescribed hold-time, and not a second official name for the component. An alternate wall toss test and a dribble and toss drill are measurements of coordination. A zig-zag run and the Illinois agility test are measurements of agility, not of balance, and not a second official name for agility.',
  },
  {
    kind: 'type',
    id: 'type-coordination-measures',
    region: 'COORDINATION',
    prompt: 'Which measurements are named for coordination?',
    official: 'an alternate wall toss test and a dribble and toss drill',
    aliases: ['an alternate wall toss test and a dribble and toss drill'],
    choices: [
      'an alternate wall toss test and a dribble and toss drill',
      'a stand on one leg with the eyes closed, and a stand on a stabilometer',
      'a 50 metre sprint',
    ],
    hint: 'One test is a wall toss. The other is named as a dribble and toss drill, and it is listed as a measurement, not as a training plan.',
    reveal:
      'Coordination is measured, in this lesson, by an alternate wall toss test and a dribble and toss drill. Those tests are not a prescribed training plan, and not a second official name for the component. A stand on one leg with the eyes closed and a stand on a stabilometer are measurements of balance. A 50 metre sprint is a measurement example for speed, already taught in Getting faster, and is not this official.',
  },
  {
    kind: 'type',
    id: 'type-agility-measures',
    region: 'AGILITY',
    prompt: 'Which measurements are named for agility, and are not a second official name for the component?',
    official: 'a zig-zag run and the Illinois agility test',
    aliases: ['a zig-zag run and the Illinois agility test'],
    choices: [
      'a zig-zag run and the Illinois agility test',
      'a stand on one leg with the eyes closed, and a stand on a stabilometer',
      'an alternate wall toss test and a dribble and toss drill',
    ],
    hint: 'Two named running tests measure agility. They are not the official name of the component, which was already officialed in The demands of the sport.',
    reveal:
      'A zig-zag run and the Illinois agility test are the named measurements of agility. They are not a second official name for the component. Agility itself — quick starts, sudden stops, and direction changes with accuracy — was already officialed as a typable name in The demands of the sport, and this question does not ask for that name again. Course distances on test diagrams are not officials in this lesson. The other two choices are the named measurements of balance and of coordination.',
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

export function changingTypeMatch(
  step: ChangingTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function changingTypeReject(
  step: ChangingTypeStep,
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
