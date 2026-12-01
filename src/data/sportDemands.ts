/**
 * Sport performance topic 1: the demands of the sport.
 * Maintainer note: the facts follow HPHS4059 Lectures 2 and 3 (and the outline ILO-4)
 * and the HPHS4109 introduction / LT1 revision. Learners never see those course codes.
 * No mesh. The book-read flag hides the stage for this module's Learn and Quiz.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch.ts'

export type DemandsLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

export type DemandsTypeStep = {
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

export type DemandsQuizStep = DemandsTypeStep

export const DEMANDS_SOURCES =
  'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.'

export const DEMANDS_LEARN: readonly DemandsLearnCard[] = [
  {
    id: 'scenario',
    kicker: 'Sport · performance',
    title: 'What the game asks of the body',
    paragraphs: [
      'Every sport asks something different of the body. Before asking how to get faster, stronger, or fitter, first read what the activity actually demands.',
      'That means which fitness components it relies on, which energy systems the efforts use, and which major muscles and joints have to do the work.',
      'This lesson stays on that demand profile. It does not reteach how a named muscle pulls on a bone — that stays in Anatomy of movement. Later lessons cover getting faster, getting stronger and more powerful, lasting longer, changing direction, and recovering well.',
    ],
  },
  {
    id: 'health',
    kicker: 'Fitness',
    title: 'Health-related physical fitness',
    paragraphs: [
      'Physical fitness splits into health-related physical fitness and sports-related physical fitness.',
      'Health-related physical fitness is cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition. Neuromuscular relaxation is sometimes listed in parentheses. That parenthesis is not a sixth official component.',
      'Cardiorespiratory endurance: the cardiovascular and respiratory systems function together, especially during exercise or work, so that adequate oxygen is supplied to the working muscles to produce energy. Maximal oxygen uptake is a widely accepted standard measure, in millilitres per kilogram per minute.',
      'Muscular strength is the maximal force that a muscle or muscle group is able to generate in one trial. Muscular endurance is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance.',
      'Flexibility is the range of motion of a joint or group of joints. It is specific to individual joints and the surrounding tissues.',
      'Body composition is the relative distribution of fat, bones, muscles and water in the human body.',
    ],
  },
  {
    id: 'skill',
    kicker: 'Fitness',
    title: 'What the sport adds',
    paragraphs: [
      'A sport also asks for skill-related fitness: fitness that conditions the body or specific muscles for a primary goal of improving a skill. Official wording for the set is skill-related fitness. Sports-related and sport-related are the same idea.',
      'The six components are speed, coordination, reaction time, agility, balance, and power.',
      'Speed is the time required to travel from one location to another. Power is the ability to produce maximum force in the shortest time (force divided by time). Agility is the ability to perform quick starts, sudden stops, and direction changes with accuracy. Balance is controlling body parts to maintain stability, static or dynamic. Coordination is controlling different body parts to perform a movement. Reaction time is the time between receiving a command (stimulus) and initiating a corresponding action.',
      'These names preview later Sport performance topics: getting faster; getting stronger and more powerful; changing direction.',
    ],
  },
  {
    id: 'energy',
    kicker: 'Energy',
    title: 'Which system the effort uses',
    paragraphs: [
      'There are three energy systems for ATP production: the ATP-PC system (immediate), the glycolytic system, also called lactic acid (short-term), and the oxidative system, aerobic (long-term). The first two are anaerobic (independent of oxygen). The third is aerobic (dependent on oxygen).',
      'In the ATP-PC system, phosphocreatine (also called creatine phosphate) donates a phosphate so ADP can form ATP. Stores in muscle are small, so this system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise.',
      'If the exercise duration is less than 10 seconds, the body will use the ATP-PC system and will not generate a large amount of lactic acid. If the duration is longer than 30 seconds, the body generates a large amount of lactic acid; a 400 or 800 metre run is a typical example.',
      'The glycolytic pathway breaks down glucose or glycogen. When ATP formation by this path is high, pyruvic acid is converted to lactic acid, and accumulation can limit further glycogen breakdown. The ATP-PC and glycolytic systems alone cannot supply all the needed energy; without the oxidative system, exercise capacity might be limited to only a few minutes.',
      'The oxidative system breaks down fuels with the aid of oxygen and yields more energy than the other two. Carbohydrate oxidation and fat oxidation are both described; only carbohydrates can be metabolized for energy without oxygen.',
      'Which system is dominating depends on the effort. Useful contrasts are a short all-out effort, a 400 or 800 metre run, and prolonged sub-maximal work.',
    ],
  },
  {
    id: 'specificity',
    kicker: 'Specificity',
    title: 'Identify what to train',
    paragraphs: [
      'The principles of training begin with specificity, then progression, overload, reversibility, tedium or variance, and individual differences. This page is about specificity.',
      'Training must be specific to the sport concerned. Specific anaerobic training such as sprinting brings specific anaerobic adaptations; endurance training such as a long-distance run brings specific aerobic adaptations.',
      'Specificity does not only refer to the energy systems. The muscle groups utilised, fibre type, actions performed, environmental conditions, and duration should all be taken into consideration.',
      'An athlete should identify the fitness components, the major muscles and joints required for a particular activity, and train those so they can be used effectively in competitions. Specific exercise elicits specific adaptations leading to specific training effects.',
      'That identification is the method this lesson teaches for reading the demands of a sport. It is not a periodization calendar and not a programming course.',
    ],
  },
  {
    id: 'together',
    kicker: 'Putting it together',
    title: 'How to read a sport',
    paragraphs: [
      'To read the demands of a sport, identify three things: the fitness components it needs, the energy system the efforts rely on, and the major muscles and joints that do the work.',
      'That is what specificity asks for. Naming one energy system, or one muscle, is not a score of how demanding the game is.',
      'Train those qualities so they can be used in competition. How to get faster, stronger, or fitter, and how to recover, comes in the later lessons.',
    ],
  },
  {
    id: 'later',
    kicker: 'Sport · performance',
    title: 'What comes next',
    paragraphs: [
      'This lesson stops at the demand profile. It does not teach how to get faster, stronger, or fitter, and it does not teach recovery programming.',
      'The later Sport performance topics, each as its own Learn and Quiz, are: getting faster (speed and acceleration); getting stronger and more powerful; lasting longer (endurance and energy systems); changing direction (agility and movement quality); and recovering well (rest, load, staying ready).',
    ],
  },
]

const SPECIFICITY_NAME = 'The principle’s name is specificity.'
const OTHER_PRINCIPLE = 'That is another training principle on the same list. This blank is specificity.'
const NEEDS_NAME = 'That is not the official name.'
const HEALTH_SPLIT = 'The two sets are split. This blank is the skill-related set.'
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
    hint: 'It is the first training principle, and it is not only about energy systems.',
    reveal:
      'Training must be specific to the sport concerned. Specificity also takes in muscle groups, fibre type, actions, environment, and duration. An athlete should identify the fitness components, the major muscles and joints required for a particular activity.',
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
    prompt: 'Type the name for the fitness that conditions the body or specific muscles to improve a skill.',
    official: 'skill-related fitness',
    aliases: [
      'skill-related fitness',
      'skill related fitness',
      'sports-related physical fitness',
      'sport-related fitness',
      'sports-related fitness',
      'sport related fitness',
    ],
    hint: 'The short name for the set is skill-related.',
    reveal:
      'Official wording is skill-related fitness: speed, coordination, reaction time, agility, balance, and power.',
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
    hint: 'The definition names starts, stops, and direction changes, with accuracy.',
    reveal:
      'Agility is the ability to perform quick starts, sudden stops, and direction changes with accuracy. A zig-zag run and the Illinois agility test are example measurements, not the official name.',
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
    hint: 'It is force divided by time.',
    reveal:
      'Power is the ability to produce maximum force in the shortest time. Strength, on the health-related list, is the maximal force in one trial. Later Sport performance modules will teach how to train them; this blank is only the name.',
    rejects: [
      { aliases: ['strength', 'muscular strength'], message: STRENGTH_NOT_POWER },
      { aliases: ['speed'], message: SPEED_NOT_POWER },
    ],
  },
  {
    kind: 'type',
    id: 'type-health',
    region: 'HEALTH',
    prompt: 'Which set is health-related physical fitness?',
    official: 'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
    aliases: ['cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition'],
    choices: [
      'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
      'speed, power, agility, balance, coordination, and reaction time',
      'specificity, progression, overload, and reversibility',
    ],
    hint: 'There are five official components on this list.',
    reveal:
      'Health-related physical fitness is cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition. Neuromuscular relaxation is only a parenthesis, not a sixth official component. The other lists in the choices are skill-related fitness, and part of the training-principles list.',
  },
  {
    kind: 'type',
    id: 'type-skill-set',
    region: 'SKILL',
    prompt: 'Which set is skill-related fitness?',
    official: 'speed, power, agility, balance, coordination, and reaction time',
    aliases: ['speed, power, agility, balance, coordination, and reaction time'],
    choices: [
      'speed, power, agility, balance, coordination, and reaction time',
      'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
      'the ATP-PC, glycolytic, and oxidative systems',
    ],
    hint: 'Six components, including reaction time and coordination, not the energy systems.',
    reveal:
      'Skill-related fitness is speed, coordination, reaction time, agility, balance, and power. The five-part list is health-related physical fitness. The three systems are energy systems, taught on a later card.',
  },
  {
    kind: 'type',
    id: 'type-atp-duration',
    region: 'ENERGY',
    prompt: 'For how long can the ATP-PC system sustain the muscles’ energy needs during all-out exercise?',
    official: '3 to 15 seconds',
    aliases: ['3 to 15 seconds'],
    choices: [
      '3 to 15 seconds',
      'longer than 30 seconds, as in a 400 or 800 metre run',
      'a prolonged sub-maximal effort, such as a marathon',
    ],
    hint: 'The immediate system’s stores in muscle are small.',
    reveal:
      'The ATP-PC system can sustain the muscles’ energy needs for only 3 to 15 seconds during all-out exercise. Efforts of less than 10 seconds use this system without generating a large amount of lactic acid. A 400 or 800 metre run is a typical example when anaerobic activity lasts longer than 30 seconds. Prolonged sub-maximal work is aerobic.',
  },
  {
    kind: 'type',
    id: 'type-oxidative',
    region: 'ENERGY',
    prompt: 'Which energy system is the long-term, oxygen-dependent system?',
    official: 'the oxidative system',
    aliases: ['the oxidative system'],
    choices: ['the oxidative system', 'the ATP-PC system', 'the glycolytic system'],
    hint: 'This system is also called aerobic.',
    reveal:
      'The oxidative system (aerobic, long-term) depends on oxygen and yields more energy than the ATP-PC and glycolytic systems. Official displayed wording is the oxidative system. ATP-PC and glycolytic are anaerobic.',
  },
  {
    kind: 'type',
    id: 'type-identify',
    region: 'SPECIFICITY',
    prompt: 'What should an athlete identify for a particular activity?',
    official: 'the fitness components, the major muscles and joints required',
    aliases: ['the fitness components, the major muscles and joints required'],
    choices: [
      'the fitness components, the major muscles and joints required',
      'only the ATP-PC system',
      'a single programme that every teammate follows the same way',
    ],
    hint: 'Name the fitness components, then two anatomical things to identify.',
    reveal:
      'An athlete should identify the fitness components, the major muscles and joints required for a particular activity. Specificity also includes energy systems, fibre type, actions, environment, and duration, but it is not only one energy system, and it is not one programme for an entire team.',
  },
  {
    kind: 'type',
    id: 'type-anaerobic-example',
    region: 'ENERGY',
    prompt: 'Which effort is a typical example when anaerobic activity lasts longer than 30 seconds?',
    official: 'a 400 or 800 metre run',
    aliases: ['a 400 or 800 metre run'],
    choices: ['a 400 or 800 metre run', 'an all-out effort of less than 10 seconds', 'a marathon'],
    hint: 'Two middle-distance track events are named together.',
    reveal:
      'If the exercise duration is longer than 30 seconds, the body generates a large amount of lactic acid; a 400 or 800 metre run is a typical example. An effort of less than 10 seconds is the ATP-PC contrast. A marathon is the contrast for prolonged, aerobic work. Do not treat these as percentage splits for a team sport.',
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
