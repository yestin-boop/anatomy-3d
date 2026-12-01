/**
 * Sport performance topic 6: recovering well.
 * Maintainer note: official facts follow HPHS4059 Lecture 3 (Principles of
 * Training, PDF pages 45–49, and the Age slide on PDF page 6 for the
 * 25-to-75 contrast only). Lecture 2 does not carry these officials.
 * HPHS4107 Lesson 2 is a cross-reference to the live Injury prevention
 * module and is not re-asked. Learners never see course codes.
 * No mesh. The book-read flag hides the stage for the whole Learn and Quiz.
 * No prose muscle reminder and no quiet rest-pose reminder.
 * Typable officials are reversibility and individual differences only.
 * Progression and overload are named on the staying-ready card only.
 * They are not typable or displayed officials.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch.ts'

export type RecoveringLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
}

export type RecoveringTypeStep = {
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

export type RecoveringQuizStep = RecoveringTypeStep

export const RECOVERING_SOURCES =
  'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.'

export const RECOVERING_LEARN: readonly RecoveringLearnCard[] = [
  {
    id: 'after-changing',
    kicker: 'After changing direction',
    title: 'The last of these lessons',
    paragraphs: [
      'You\'ve already seen what the sport asks of the body, how to get faster, how to get stronger and more powerful, how to last longer, and how changing direction uses balance, coordination, and agility. This last Sport performance lesson is about recovering well \u2014 rest, load, and staying ready.',
      'Injury prevention already taught that rest is training, that overuse can come from repetitive loading without sufficient recovery, and that looking at training load means looking at volume, intensity, and frequency. This lesson does not reteach that quiz. It adds what happens when training is reduced or stopped, why people do not all respond the same way, and why a programme needs variety as well as rest.',
    ],
  },
  {
    id: 'reversibility',
    kicker: 'When the work drops away',
    title: 'Reversibility',
    paragraphs: [
      'Training adaptations are not permanent. The principle of reversibility is that performance can regress if the training intensity is reduced or the training is stopped. Significant decreases in cardiorespiratory and strength performance are obvious after inactivity for an extended period.',
      'Rest is still part of training, as Injury prevention already taught. Reversibility is about what happens when the work itself is reduced or stopped, not about taking the rest that training also needs.',
    ],
  },
  {
    id: 'detraining',
    kicker: 'After training stops',
    title: 'Seven weeks is not the same as ageing',
    paragraphs: [
      'For example, after detraining for seven weeks, the stroke volume and cardiac output will decrease by up to 30%, and the maximum oxygen consumption will decrease by 27%. In general, only by continuous training can an individual maintain a high standard of performance throughout the year.',
      'That seven-week drop is about detraining \u2014 fitness falling when training is reduced or stopped. It is not the same as the slower change that can come with age. From 25 to 75 years of age, maximal oxygen uptake can decline steadily. Do not treat those two stories as one number.',
    ],
  },
  {
    id: 'tedium',
    kicker: 'Keeping the work sustainable',
    title: 'Tedium and variance',
    paragraphs: [
      'To stay ready, the work itself also has to stay interesting enough to keep doing. The principle of tedium / variance is that, to avoid boredom and staleness, a variety of training methods should be adopted to achieve the same goal during the course of any training programme. Variance of training can arouse an athlete\'s interest and motivation, resulting in a positive psychological effect.',
      'A simple illustration: a school cross-country team might take a session in the swimming pool as a break from the usual routine, while still training the aerobic systems. That is an illustration of variety, not a prescribed monthly plan, and not a recovery protocol to copy.',
    ],
  },
  {
    id: 'individual',
    kicker: 'Not everyone responds the same way',
    title: 'Individual differences',
    paragraphs: [
      'It is essential that a coach is fully aware of how their athletes react to different types of training methods. An exercise that is of benefit to an individual may not be so good for another. The possible reasons include differences in initial fitness level, injury, diet, lifestyle, and genetics.',
      'A coach should never insist that all athletes of the same team train the same way or with the same exercise intensity. Two teammates returning to training \u2014 one after an injury, one after a heavy competition period \u2014 may need two different training plans because of their differences in physical fitness. That is an illustration, not a named programme to copy.',
    ],
  },
  {
    id: 'together',
    kicker: 'Putting it together',
    title: 'Staying ready',
    paragraphs: [
      'To get fitter, the work has to be demanding enough, and then it has to progress \u2014 Getting stronger and more powerful already said that without naming the principles. The names are overload and progression. When adaptations occur as a result of training, an individual should experience a certain degree of stress or discomfort; overloaded training increases the stress, and the body as a whole will function more efficiently. Once the body has adapted the current training, the training intensity can progress up to the next level, where further improvements and adaptations can take place. The workload should be increased only when some adaptations have occurred, so the body is not put under too much stress too soon.',
      'Training still has to match the sport \u2014 that is specificity, which you already met earlier. Recovering well is how you stay ready after that. Rest remains part of training. Load is still volume, intensity, and frequency. Performance can regress if the work is reduced or stopped. People do not all respond the same way. Variety helps keep the work sustainable. Staying ready is continuous training that still leaves room for rest, not a weekly recipe and not a list of recovery protocols.',
    ],
  },
  {
    id: 'later',
    kicker: 'Sources',
    title: 'This is the last of these lessons',
    paragraphs: [
      'This is the last of the Sport performance lessons. It does not turn rest and load into a weekly plan, a sleep-hygiene protocol, or a programming course. The quiz that follows asks for the principle names and figures taught here, not for the Injury prevention quiz you have already taken, and not for a later load-management formula.',
    ],
  },
]

const SPECIFICITY_NOT_REVERSIBILITY =
  'Specificity is another training principle, already met earlier. This blank is reversibility.'
const OTHER_PRINCIPLE_NOT_REVERSIBILITY =
  'That is another training principle. This blank is reversibility.'
const VARIETY_NOT_REVERSIBILITY =
  'That is about variety in a programme. This blank is reversibility.'
const INDIVIDUAL_NOT_REVERSIBILITY =
  'That is why people do not all respond the same way. This blank is reversibility.'
const REST_NOT_REVERSIBILITY =
  'Rest as part of training was already taught in Injury prevention. This blank is reversibility.'
const DETRAINING_NOT_REVERSIBILITY =
  'The principle name, not the example of stopping training.'
const NOT_THIS_NAME = 'That is not the principle name for this blank. This blank is reversibility.'

const SPECIFICITY_NOT_INDIVIDUAL =
  'Specificity is another training principle, already met earlier. This blank is individual differences.'
const REVERSIBILITY_NOT_INDIVIDUAL =
  'Reversibility is what happens when training is reduced or stopped. This blank is individual differences.'
const OTHER_PRINCIPLE_NOT_INDIVIDUAL =
  'That is another training principle. This blank is individual differences.'
const VARIETY_NOT_INDIVIDUAL =
  'That is about variety in a programme. This blank is individual differences.'
const GENETICS_NOT_INDIVIDUAL =
  'Genetics is one named reason, not the principle name. This blank is individual differences.'
const FITNESS_NOT_INDIVIDUAL =
  'Initial fitness level is one named reason, not the principle name. This blank is individual differences.'
const REST_NOT_INDIVIDUAL =
  'Rest as part of training was already taught in Injury prevention. This blank is individual differences.'
const NOT_THE_INDIVIDUAL_NAME =
  'That is not the principle name for this blank. This blank is individual differences.'

export const RECOVERING_QUIZ: readonly RecoveringQuizStep[] = [
  {
    kind: 'type',
    id: 'type-reversibility',
    region: 'NAME IT',
    prompt:
      'The principle that performance can regress if the training intensity is reduced or the training is stopped is called ____.',
    official: 'reversibility',
    aliases: ['reversibility', 'principle of reversibility', 'the principle of reversibility'],
    hint: 'It is the principle name for what happens when training is reduced or stopped, not the name for rest as part of training.',
    reveal:
      'Reversibility: performance can regress if the training intensity is reduced or the training is stopped.',
    rejects: [
      { aliases: ['specificity'], message: SPECIFICITY_NOT_REVERSIBILITY },
      { aliases: ['progression'], message: OTHER_PRINCIPLE_NOT_REVERSIBILITY },
      { aliases: ['overload'], message: OTHER_PRINCIPLE_NOT_REVERSIBILITY },
      { aliases: ['tedium', 'variance', 'tedium / variance'], message: VARIETY_NOT_REVERSIBILITY },
      {
        aliases: ['individual differences', 'principle of individual differences', 'the principle of individual differences'],
        message: INDIVIDUAL_NOT_REVERSIBILITY,
      },
      { aliases: ['rest is training'], message: REST_NOT_REVERSIBILITY },
      { aliases: ['detraining'], message: DETRAINING_NOT_REVERSIBILITY },
      { aliases: ['needs analysis'], message: NOT_THIS_NAME },
      { aliases: ['220 age'], message: NOT_THIS_NAME },
    ],
  },
  {
    kind: 'type',
    id: 'type-seven-weeks',
    region: 'SEVEN WEEKS',
    prompt: 'After detraining for seven weeks, which of these is the official change?',
    official:
      'stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%',
    aliases: [
      'stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%',
    ],
    choices: [
      'stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%',
      'stroke volume and cardiac output decrease by 27%, and maximum oxygen consumption decreases by up to 30%',
      'from 25 to 75 years of age, maximal oxygen uptake declines steadily',
    ],
    hint: 'The official figure is seven weeks, with an up-to-30% drop in stroke volume and cardiac output, and a 27% drop in maximum oxygen consumption.',
    reveal:
      'After detraining for seven weeks, stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%. That is detraining, not the slower 25-to-75 age-related decline.',
  },
  {
    kind: 'type',
    id: 'type-individual',
    region: 'NAME IT',
    prompt:
      'The principle that an exercise of benefit to one person may not be so good for another, so a coach should not insist that everyone on the same team train the same way, is called ____.',
    official: 'individual differences',
    aliases: ['individual differences', 'principle of individual differences', 'the principle of individual differences'],
    hint: 'It is the principle name for why people do not all respond to training in the same way.',
    reveal:
      'Individual differences: an exercise that benefits one person may not be so good for another, and a coach should never insist that all teammates train the same way or at the same intensity.',
    rejects: [
      { aliases: ['specificity'], message: SPECIFICITY_NOT_INDIVIDUAL },
      { aliases: ['reversibility', 'principle of reversibility', 'the principle of reversibility'], message: REVERSIBILITY_NOT_INDIVIDUAL },
      { aliases: ['progression'], message: OTHER_PRINCIPLE_NOT_INDIVIDUAL },
      { aliases: ['overload'], message: OTHER_PRINCIPLE_NOT_INDIVIDUAL },
      { aliases: ['tedium', 'variance', 'tedium / variance'], message: VARIETY_NOT_INDIVIDUAL },
      { aliases: ['genetics'], message: GENETICS_NOT_INDIVIDUAL },
      { aliases: ['fitness level', 'initial fitness level'], message: FITNESS_NOT_INDIVIDUAL },
      { aliases: ['rest is training'], message: REST_NOT_INDIVIDUAL },
      { aliases: ['needs analysis'], message: NOT_THE_INDIVIDUAL_NAME },
      { aliases: ['detraining'], message: NOT_THE_INDIVIDUAL_NAME },
    ],
  },
  {
    kind: 'type',
    id: 'type-reasons',
    region: 'REASONS',
    prompt:
      'The possible reasons an exercise that benefits one person may not be so good for another include differences in ____.',
    official: 'initial fitness level, injury, diet, lifestyle, and genetics',
    aliases: ['initial fitness level, injury, diet, lifestyle, and genetics'],
    choices: [
      'initial fitness level, injury, diet, lifestyle, and genetics',
      'volume, intensity, and frequency',
      'boredom and staleness only',
    ],
    hint: 'The official reasons are initial fitness level, injury, diet, lifestyle, and genetics.',
    reveal: 'The possible reasons include differences in initial fitness level, injury, diet, lifestyle, and genetics.',
  },
  {
    kind: 'type',
    id: 'type-never',
    region: 'COACH',
    prompt: 'A coach should never ____.',
    official: 'insist that all athletes of the same team train the same way or with the same exercise intensity',
    aliases: ['insist that all athletes of the same team train the same way or with the same exercise intensity'],
    choices: [
      'insist that all athletes of the same team train the same way or with the same exercise intensity',
      'adopt a variety of training methods to achieve the same goal during the course of a training programme',
      'treat rest as part of training',
    ],
    hint: 'People on the same team do not all need the same plan or the same intensity.',
    reveal:
      'A coach should never insist that all athletes of the same team train the same way or with the same exercise intensity.',
  },
  {
    kind: 'type',
    id: 'type-tedium',
    region: 'VARIETY',
    prompt: 'The principle of tedium / variance says that, to avoid boredom and staleness, ____.',
    official:
      'a variety of training methods should be adopted to achieve the same goal during the course of any training programme',
    aliases: [
      'a variety of training methods should be adopted to achieve the same goal during the course of any training programme',
    ],
    choices: [
      'a variety of training methods should be adopted to achieve the same goal during the course of any training programme',
      'all athletes of the same team should train the same way and at the same intensity',
      'the same method should be repeated in every session so the work stays specific',
    ],
    hint: 'Variety of methods, same goal, so the work does not go stale.',
    reveal:
      'To avoid boredom and staleness, a variety of training methods should be adopted to achieve the same goal during the course of any training programme.',
  },
  {
    kind: 'type',
    id: 'type-continuous',
    region: 'CONTINUOUS',
    prompt: 'In general, how can an individual maintain a high standard of performance throughout the year?',
    official:
      'only by continuous training can an individual maintain a high standard of performance throughout the year',
    aliases: [
      'only by continuous training can an individual maintain a high standard of performance throughout the year',
    ],
    choices: [
      'only by continuous training can an individual maintain a high standard of performance throughout the year',
      'by stopping training for seven weeks',
      'by insisting that every teammate train the same way',
    ],
    hint: 'Staying ready depends on continuous training, not on a weekly recipe.',
    reveal:
      'In general, only by continuous training can an individual maintain a high standard of performance throughout the year. Rest remains part of that training.',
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

export function recoveringTypeMatch(
  step: RecoveringTypeStep,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

export function recoveringTypeReject(
  step: RecoveringTypeStep,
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
