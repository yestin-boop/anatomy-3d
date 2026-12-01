/**
 * Sport performance topic 1: the demands of the sport.
 * Notes-locked to HPHS4059 Lectures 2 and 3, the course outline (ILO-4),
 * and the HPHS4109 introduction and LT1 revision. No new mesh, no muscle
 * highlight, and no structure-tap. Official content stays generic.
 */
import type { AnatomicalView } from './anatomicalViews'
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch'
import type { StudyFocus } from './muscleActions'

export type DemandsLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
  focus: StudyFocus
  motion: boolean
}

export type DemandsReject = {
  aliases: string[]
  message: string
}

export type DemandsTypeStep = {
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
  /** A finished wrong phrase. Not marked correct. */
  rejects?: DemandsReject[]
}

export type DemandsQuizStep = DemandsTypeStep

const POSTERIOR: AnatomicalView = 'posterior'

/** Trunk and lower limb, so a quiet rest pose has a body to frame. No muscle is lit. */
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

export const DEMANDS_SOURCES =
  'Sources: HPHS4059 Lectures 2 and 3, and the course outline (ILO-4); HPHS4109 introduction and LT1 revision. Named further reading on the HPHS4059 outline: ACSM’s health-related physical fitness assessment manual; NSCA’s Essentials of Strength Training and Conditioning. Title only; no book text.'

export const DEMANDS_LEARN: readonly DemandsLearnCard[] = [
  {
    id: 'scenario',
    kicker: 'Sport · performance',
    title: 'What the game asks of the body',
    motion: false,
    focus: REST,
    paragraphs: [
      'This module sits in Sport, in the Sport performance group. It is not the Muscle actions module, and it does not reteach how a named muscle pulls on a bone.',
      'HPHS4059’s intended outcome ILO-4 is to describe the physical fitness and conditioning requirements needed to meet the demands of specific sports.',
      'The HPHS4109 introduction defines sports science as an interdisciplinary field that applies scientific principles to understand and maximize human performance, exercise, and physical activity. Its primary objective, as the slide states, is to optimize training protocols, enhance athletic capabilities, accelerate recovery, and minimize injury risks.',
      'Start by reading what a given sport or activity asks of the body — which fitness components, which energy systems, which muscles and joints — before asking how to train. Later Sport performance modules cover getting faster, getting stronger and more powerful, lasting longer, changing direction, and recovering well.',
    ],
  },
  {
    id: 'health',
    kicker: 'Fitness',
    title: 'Health-related physical fitness',
    motion: false,
    focus: REST,
    paragraphs: [
      'Lecture 2 defines physical fitness, then splits it into health-related physical fitness and sports-related physical fitness.',
      'Health-related physical fitness, as the lecture lists it, is cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition. The same five appear on the HPHS4109 LT1 revision list. Lecture 2 also puts neuromuscular relaxation in parentheses. That parenthesis is not a sixth official component.',
      'Cardiorespiratory endurance: the cardiovascular and respiratory systems function together, especially during exercise or work, so that adequate oxygen is supplied to the working muscles to produce energy. The lecture names maximal oxygen uptake as a widely accepted standard measure, in millilitres per kilogram per minute.',
      'Muscular strength is the maximal force that a muscle or muscle group is able to generate in one trial. Muscular endurance is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance.',
      'Flexibility is the range of motion of a joint or group of joints. It is specific to individual joints and the surrounding tissues.',
      'Body composition is the relative distribution of fat, bones, muscles and water in the human body.',
    ],
  },
  {
    id: 'skill',
    kicker: 'Fitness',
    title: 'What the sport adds',
    motion: false,
    focus: REST,
    paragraphs: [
      'The lecture heading is sports-related physical fitness. The same slide describes sport-related fitness as fitness that conditions the body or specific muscles for a primary goal of improving a skill. The lecture diagram labels the set skill-related fitness. Official wording for the set is skill-related fitness.',
      'The six components on that diagram are speed, coordination, reaction time, agility, balance, and power.',
      'Speed is the time required to travel from one location to another. Power is the ability to produce maximum force in the shortest time (the slide writes Force/Time). Agility is the ability to perform quick starts, sudden stops, and direction changes with accuracy. Balance is controlling body parts to maintain stability, static or dynamic. Coordination is controlling different body parts to perform a movement. Reaction time is the time between receiving a command (stimulus) and initiating a corresponding action.',
      'These names preview later Sport performance topics: getting faster; getting stronger and more powerful; changing direction.',
    ],
  },
  {
    id: 'energy',
    kicker: 'Energy',
    title: 'Which system the effort uses',
    motion: false,
    focus: REST,
    paragraphs: [
      'Lecture 3 names three energy systems for ATP production: the ATP-PC system (immediate), the glycolytic system, also called lactic acid (short-term), and the oxidative system, aerobic (long-term). The first two are anaerobic (independent of oxygen). The third is aerobic (dependent on oxygen).',
      'In the ATP-PC system, phosphocreatine (the lecture also writes creatine phosphate) donates a phosphate so ADP can form ATP. Stores in muscle are small, so this system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise.',
      'A related anaerobic-training slide says that if the exercise duration is less than 10 seconds, the body will use the ATP-PC system and will not generate a large amount of lactic acid. If the duration is longer than 30 seconds, the body generates a large amount of lactic acid; a 400 or 800 metre run is the lecture’s typical example.',
      'The glycolytic pathway breaks down glucose or glycogen. When ATP formation by this path is high, pyruvic acid is converted to lactic acid, and accumulation can limit further glycogen breakdown. The lecture says the ATP-PC and glycolytic systems alone cannot supply all the needed energy; without the oxidative system, exercise capacity might be limited to only a few minutes.',
      'The oxidative system breaks down fuels with the aid of oxygen and yields more energy than the other two. Carbohydrate oxidation and fat oxidation are both described; only carbohydrates can be metabolized for energy without oxygen, as a later lecture line states.',
      'Which system is dominating depends on the effort. The lecture’s own contrasts are a short all-out effort, a 400 or 800 metre run, and prolonged sub-maximal work.',
    ],
  },
  {
    id: 'specificity',
    kicker: 'Specificity',
    title: 'Identify what to train',
    motion: false,
    focus: REST,
    paragraphs: [
      'Lecture 3’s principles of training begin with specificity, then progression, overload, reversibility, tedium or variance, and individual differences. This card is about specificity.',
      'Training must be specific to the sport concerned. The lecture’s example: specific anaerobic training such as sprinting brings specific anaerobic adaptations; endurance training such as a long-distance run brings specific aerobic adaptations.',
      'Specificity does not only refer to the energy systems. The muscle groups utilised, fibre type, actions performed, environmental conditions, and duration should all be taken into consideration.',
      'An athlete should identify the fitness components, the major muscles and joints required for a particular activity, and train those so they can be used effectively in competitions. The lecture sums this up: specific exercise elicits specific adaptations leading to specific training effects.',
      'That identification is the method this module teaches for reading the demands of a sport. It is not a periodization calendar and not a programming-software course.',
    ],
  },
  {
    id: 'model',
    kicker: 'The model',
    title: 'Muscles and joints, not a demand score',
    motion: false,
    focus: REST,
    paragraphs: [
      'Specificity asks the athlete to identify major muscles and joints, not only energy systems. The model can honestly show packed muscles and joints already in the catalog.',
      'A quiet rest pose is enough. This card does not reteach the official muscle actions from Anatomy of movement. Those lessons stay as they are.',
      'The model cannot honestly show the ATP-PC system, maximal oxygen uptake, agility, or how demanding a sport is. Lighting a muscle does not measure a game.',
    ],
  },
  {
    id: 'later',
    kicker: 'Sport · performance',
    title: 'What comes next',
    motion: false,
    focus: REST,
    paragraphs: [
      'This module stops at the demand profile. It does not teach how to get faster, stronger, or fitter, and it does not teach recovery programming.',
      'The already locked Sport performance topics, each later as its own thorough Learn and Quiz, are: getting faster (speed and acceleration); getting stronger and more powerful; lasting longer (endurance and energy systems); changing direction (agility and movement quality); and recovering well (rest, load, staying ready).',
    ],
  },
]

const SPECIFICITY_NAME = 'The principle’s name is specificity.'
const OTHER_PRINCIPLE = 'That is another item on the same Lecture 3 list. This blank is specificity.'
const NEEDS_NAME = 'The lecture does not use that name.'
const HEALTH_SPLIT = 'The lecture splits the two. This blank is the skill-related set.'
const SPEED_NOT_AGILITY =
  'Speed is the time required to travel from one location to another. This blank is agility.'
const POWER_NOT_AGILITY =
  'Power is the ability to produce maximum force in the shortest time. This blank is agility.'
const BALANCE_NOT_AGILITY =
  'Balance is controlling body parts to maintain stability, static or dynamic. This blank is agility.'
const COORD_NOT_AGILITY =
  'Coordination is controlling different body parts to perform a movement. This blank is agility.'
const REACTION_NOT_AGILITY =
  'Reaction time is the time between receiving a command and initiating a corresponding action. This blank is agility.'
const STRENGTH_NOT_POWER =
  'Strength is the maximal force in one trial. Power is force in the shortest time.'
const SPEED_NOT_POWER =
  'Speed is the time required to travel from one location to another. This blank is power.'

export const DEMANDS_QUIZ: readonly DemandsQuizStep[] = [
  {
    kind: 'type',
    id: 'type-specificity',
    region: 'NAME IT',
    prompt: 'Type the training principle that says training must be specific to the sport concerned.',
    official: 'specificity',
    aliases: ['specificity', 'principle of specificity', 'the principle of specificity'],
    hint: 'It is the first principle on the Lecture 3 list, and it is not only about energy systems.',
    reveal:
      'Training must be specific to the sport concerned. Specificity also takes in muscle groups, fibre type, actions, environment, and duration. An athlete should identify the fitness components, the major muscles and joints required for a particular activity.',
    focus: REST,
    rejects: [
      { aliases: ['specific training', 'specific training principle'], message: SPECIFICITY_NAME },
      { aliases: ['training'], message: SPECIFICITY_NAME },
      { aliases: ['overload', 'the principle of overload', 'principle of overload'], message: OTHER_PRINCIPLE },
      { aliases: ['progression', 'the principle of progression', 'principle of progression'], message: OTHER_PRINCIPLE },
      { aliases: ['reversibility', 'the principle of reversibility', 'principle of reversibility'], message: OTHER_PRINCIPLE },
      { aliases: ['tedium', 'variance', 'tedium or variance'], message: OTHER_PRINCIPLE },
      { aliases: ['individual differences', 'individual difference'], message: OTHER_PRINCIPLE },
      { aliases: ['needs analysis', 'a needs analysis', 'need analysis'], message: NEEDS_NAME },
    ],
  },
  {
    kind: 'type',
    id: 'type-skill',
    region: 'NAME IT',
    prompt: 'Type the lecture’s name for the fitness that conditions the body or specific muscles to improve a skill.',
    official: 'skill-related fitness',
    aliases: [
      'skill-related fitness',
      'skill related fitness',
      'sports-related physical fitness',
      'sport-related fitness',
      'sports-related fitness',
      'sport related fitness',
    ],
    hint: 'The diagram on the sports-related slide labels the set with a short “skill-related” name.',
    reveal:
      'The lecture heading is sports-related physical fitness. The diagram labels the set skill-related fitness: speed, coordination, reaction time, agility, balance, and power. Official displayed wording is skill-related fitness.',
    focus: REST,
    rejects: [
      { aliases: ['fitness'], message: HEALTH_SPLIT },
      {
        aliases: [
          'health-related fitness',
          'health related fitness',
          'health-related physical fitness',
          'health related physical fitness',
          'health-related',
          'health related',
        ],
        message: HEALTH_SPLIT,
      },
    ],
  },
  {
    kind: 'type',
    id: 'type-agility',
    region: 'NAME IT',
    prompt:
      'Type the skill-related component that is the ability to perform quick starts, sudden stops, and direction changes with accuracy.',
    official: 'agility',
    aliases: ['agility'],
    hint: 'The lecture names starts, stops, and direction changes, with accuracy.',
    reveal:
      'Agility is the ability to perform quick starts, sudden stops, and direction changes with accuracy. Lecture measurements include a zig-zag run and the Illinois agility test. Those tests are not the official name.',
    focus: REST,
    rejects: [
      { aliases: ['speed'], message: SPEED_NOT_AGILITY },
      { aliases: ['power', 'muscular power'], message: POWER_NOT_AGILITY },
      { aliases: ['balance'], message: BALANCE_NOT_AGILITY },
      { aliases: ['coordination'], message: COORD_NOT_AGILITY },
      { aliases: ['reaction time', 'reaction-time'], message: REACTION_NOT_AGILITY },
    ],
  },
  {
    kind: 'type',
    id: 'type-power',
    region: 'NAME IT',
    prompt: 'Type the skill-related component defined as the ability to produce maximum force in the shortest time.',
    official: 'power',
    aliases: ['power', 'muscular power'],
    hint: 'The slide writes this as Force/Time.',
    reveal:
      'Power is the ability to produce maximum force in the shortest time. Strength, on the health-related list, is the maximal force in one trial. Later Sport performance modules will teach how to train them; this blank is only the name.',
    focus: REST,
    rejects: [
      { aliases: ['strength', 'muscular strength'], message: STRENGTH_NOT_POWER },
      { aliases: ['speed'], message: SPEED_NOT_POWER },
    ],
  },
  {
    kind: 'type',
    id: 'type-health',
    region: 'HEALTH',
    prompt: 'Which set does the lecture list as health-related physical fitness?',
    official: 'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
    aliases: ['cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition'],
    choices: [
      'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
      'speed, power, agility, balance, coordination, and reaction time',
      'specificity, progression, overload, and reversibility',
    ],
    hint: 'There are five official components on this list, and they also appear on the HPHS4109 LT1 revision.',
    reveal:
      'Health-related physical fitness is cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition. Neuromuscular relaxation is only a lecture parenthesis, not a sixth official component. The other lists in the choices are skill-related fitness, and part of the training-principles list.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-skill-set',
    region: 'SKILL',
    prompt: 'Which set does the lecture diagram list as skill-related fitness?',
    official: 'speed, power, agility, balance, coordination, and reaction time',
    aliases: ['speed, power, agility, balance, coordination, and reaction time'],
    choices: [
      'speed, power, agility, balance, coordination, and reaction time',
      'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
      'the ATP-PC, glycolytic, and oxidative systems',
    ],
    hint: 'Six components, including reaction time and coordination, not the energy systems.',
    reveal:
      'Skill-related fitness, on the lecture diagram, is speed, coordination, reaction time, agility, balance, and power. The five-part list is health-related physical fitness. The three systems are energy systems, taught on a later card.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-atp-duration',
    region: 'ENERGY',
    prompt: 'For how long can the ATP-PC system sustain the muscles’ energy needs during all-out exercise, according to the lecture?',
    official: '3 to 15 seconds',
    aliases: ['3 to 15 seconds'],
    choices: [
      '3 to 15 seconds',
      'longer than 30 seconds, as in a 400 or 800 metre run',
      'a prolonged sub-maximal effort, such as a marathon',
    ],
    hint: 'The immediate system’s stores in muscle are small.',
    reveal:
      'The ATP-PC system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise. A related slide says efforts of less than 10 seconds use this system without generating a large amount of lactic acid. A 400 or 800 metre run is the lecture’s typical example when anaerobic activity lasts longer than 30 seconds. Prolonged sub-maximal work is aerobic.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-oxidative',
    region: 'ENERGY',
    prompt: 'Which energy system is the long-term, oxygen-dependent system?',
    official: 'the oxidative system',
    aliases: ['the oxidative system'],
    choices: ['the oxidative system', 'the ATP-PC system', 'the glycolytic system'],
    hint: 'The lecture also calls this system aerobic.',
    reveal:
      'The oxidative system (aerobic, long-term) depends on oxygen and yields more energy than the ATP-PC and glycolytic systems. Official displayed wording is the oxidative system. ATP-PC and glycolytic are anaerobic.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-identify',
    region: 'SPECIFICITY',
    prompt: 'What should an athlete identify for a particular activity, according to the specificity slide?',
    official: 'the fitness components, the major muscles and joints required',
    aliases: ['the fitness components, the major muscles and joints required'],
    choices: [
      'the fitness components, the major muscles and joints required',
      'only the ATP-PC system',
      'a single programme that every teammate follows the same way',
    ],
    hint: 'The lecture names fitness components, then two anatomical things to identify.',
    reveal:
      'An athlete should identify the fitness components, the major muscles and joints required for a particular activity. Specificity also includes energy systems, fibre type, actions, environment, and duration, but it is not only one energy system, and it is not one programme for an entire team.',
    focus: REST,
  },
  {
    kind: 'type',
    id: 'type-anaerobic-example',
    region: 'ENERGY',
    prompt: 'Which effort does the lecture give as a typical example when anaerobic activity lasts longer than 30 seconds?',
    official: 'a 400 or 800 metre run',
    aliases: ['a 400 or 800 metre run'],
    choices: ['a 400 or 800 metre run', 'an all-out effort of less than 10 seconds', 'a marathon'],
    hint: 'The lecture names two middle-distance track events together.',
    reveal:
      'If the exercise duration is longer than 30 seconds, the body generates a large amount of lactic acid; a 400 or 800 metre run is the lecture’s typical example. An effort of less than 10 seconds is the ATP-PC contrast on the same slide. A marathon is the lecture’s contrast for prolonged, aerobic work. Do not treat these as percentage splits for a team sport.',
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

export function demandsTypeMatch(
  step: DemandsTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function demandsTypeReject(
  step: DemandsTypeStep,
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
