/**
 * Sport performance topic 6: recovering well.
 * Book view, seven quiz items, type-it only for reversibility and individual differences.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { ACTION_LEARN, ACTION_QUIZ } from '../src/data/muscleActions.ts'
import { DEMANDS_LEARN, DEMANDS_QUIZ, DEMANDS_SOURCES } from '../src/data/sportDemands.ts'
import { FASTER_LEARN, FASTER_QUIZ, FASTER_SOURCES } from '../src/data/sportFaster.ts'
import { STRONGER_LEARN, STRONGER_QUIZ, STRONGER_SOURCES } from '../src/data/sportStronger.ts'
import { LASTING_LEARN, LASTING_QUIZ, LASTING_SOURCES } from '../src/data/sportLasting.ts'
import { CHANGING_LEARN, CHANGING_QUIZ, CHANGING_SOURCES } from '../src/data/sportChanging.ts'
import {
  RECOVERING_LEARN,
  RECOVERING_QUIZ,
  RECOVERING_SOURCES,
  recoveringTypeMatch,
  recoveringTypeReject,
  type RecoveringTypeStep,
} from '../src/data/sportRecovering.ts'
import { gradeTypeChoice, quizAnswerMode } from '../src/data/typeChoices.ts'
import { activityFace, noteRevision, revisionId, type RevisionState } from '../src/ui/revision.ts'

let passed = 0
let failed = 0

function assert(cond: unknown, msg: string): void {
  if (cond) {
    passed += 1
    return
  }
  failed += 1
  console.error(`FAIL  ${msg}`)
}

function typeStep(id: string): RecoveringTypeStep {
  const step = RECOVERING_QUIZ.find((item) => item.id === id)
  if (!step || step.kind !== 'type') throw new Error(`missing type step ${id}`)
  return step
}

const mainSrc = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
const sportBlock = mainSrc.slice(mainSrc.indexOf('id="sport-section"'), mainSrc.indexOf('id="rehab-section"'))
const rehabBlock = mainSrc.slice(mainSrc.indexOf('id="rehab-section"'), mainSrc.indexOf('id="drill-pane"'))
const performanceAt = sportBlock.indexOf('data-region="sport-performance"')
const demandsAt = sportBlock.indexOf('id="btn-sport-demands"')
const fasterAt = sportBlock.indexOf('id="btn-sport-faster"')
const strongerAt = sportBlock.indexOf('id="btn-sport-stronger"')
const lastingAt = sportBlock.indexOf('id="btn-sport-lasting"')
const changingAt = sportBlock.indexOf('id="btn-sport-changing"')
const recoveringAt = sportBlock.indexOf('id="btn-sport-recovering"')
const muscleAt = sportBlock.indexOf('id="btn-muscle-actions"')

assert(
  muscleAt > 0 &&
    demandsAt > muscleAt &&
    fasterAt > demandsAt &&
    strongerAt > fasterAt &&
    lastingAt > strongerAt &&
    changingAt > lastingAt &&
    recoveringAt > changingAt,
  'Recovering well is the sixth Sport performance row',
)
assert(performanceAt > 0 && recoveringAt > performanceAt, 'the row sits in Sport performance')
assert(sportBlock.includes('>The demands of the sport<'), 'The demands of the sport title is unchanged')
assert(sportBlock.includes('what the game asks of the body'), 'the demands subtitle is unchanged')
assert(sportBlock.includes('>Getting faster<'), 'Getting faster title is unchanged')
assert(sportBlock.includes('speed and acceleration'), 'the faster subtitle is unchanged')
assert(sportBlock.includes('>Getting stronger and more powerful<'), 'Getting stronger title is unchanged')
assert(sportBlock.includes('strength and power'), 'the stronger subtitle is unchanged')
assert(sportBlock.includes('>Lasting longer<'), 'Lasting longer title is unchanged')
assert(sportBlock.includes('endurance and energy systems'), 'the lasting subtitle is unchanged')
assert(sportBlock.includes('>Changing direction<'), 'Changing direction title is unchanged')
assert(sportBlock.includes('agility and movement quality'), 'the changing subtitle is unchanged')
assert(sportBlock.includes('>Recovering well<'), 'menu title is Recovering well')
assert(sportBlock.includes('rest, load, staying ready'), 'menu subtitle is rest, load, staying ready')
assert(!sportBlock.includes('reversibility and staying ready'), 'the subtitle is not tightened')
assert(sportBlock.includes('>Muscle actions<'), 'Muscle actions title is unchanged')
assert(
  sportBlock.includes('lit muscle · joint motion with the muscle on the limb'),
  'Muscle actions subtitle is unchanged',
)
assert(
  sportBlock.includes('id="btn-sport-recovering-learn"') && sportBlock.includes('id="btn-sport-recovering-quiz"'),
  'the row has Learn and Quiz',
)
assert(
  mainSrc.includes("openCase('recovering', 'learn')") && mainSrc.includes("openCase('recovering', 'quiz')"),
  'Learn and Quiz open the recovering case',
)
assert(
  mainSrc.includes('data-revision="recovering-learn"') && mainSrc.includes('data-revision="recovering-quiz"'),
  'revision marks use the recovering ids',
)
assert(mainSrc.includes("caseKind === 'recovering'"), 'recovering is its own case kind')
assert(mainSrc.includes('showRecovering'), 'the case has a QA hook')
assert(mainSrc.includes('RECOVERING_SOURCES'), 'the sources line is wired into Learn')
assert(!rehabBlock.includes('btn-sport-recovering') && !rehabBlock.includes('Recovering well'), 'the row is not in Rehab')
assert(rehabBlock.includes('>Injury prevention<') && rehabBlock.includes('>ACL rupture<'), 'Rehab rows stay')

const titles = [...sportBlock.matchAll(/<span class="mode-title">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  titles.join('|') ===
    'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction|Recovering well',
  `sport catalog order is movement, then six performance rows, got ${titles.join('|')}`,
)
assert(titles.length === 7, `there is no seventh Sport performance row, got ${titles.length} sport titles`)
const subs = [...sportBlock.matchAll(/<span class="mode-sub">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  subs.join('|') ===
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality|rest, load, staying ready',
  `subtitles stay locked, got ${subs.join('|')}`,
)

for (const file of [
  'ankleSprain.ts',
  'highAnkleSprain.ts',
  'lisfrancInjury.ts',
  'achillesTendinopathy.ts',
  'hamstringStrain.ts',
  'injuryPrevention.ts',
  'aclRupture.ts',
  'muscleActions.ts',
  'sportDemands.ts',
  'sportFaster.ts',
  'sportStronger.ts',
  'sportLasting.ts',
  'sportChanging.ts',
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('sportRecovering'), `${file} stays untouched`)
}
assert(ACTION_LEARN.length === 9 && ACTION_QUIZ.length === 20, 'Muscle actions catalog length is unchanged')
assert(DEMANDS_LEARN.length === 7 && DEMANDS_QUIZ.length === 10, 'The demands of the sport catalog length is unchanged')
assert(DEMANDS_LEARN[0]?.title === 'What the game asks of the body', 'demands Learn still opens on the same card')
assert(FASTER_LEARN.length === 7 && FASTER_QUIZ.length === 9, 'Getting faster catalog length is unchanged')
assert(FASTER_LEARN[0]?.title === 'After the demand profile', 'Getting faster still opens on the same card')
assert(STRONGER_LEARN.length === 7 && STRONGER_QUIZ.length === 10, 'Getting stronger catalog length is unchanged')
assert(
  STRONGER_LEARN[0]?.title === 'After the demand profile, and after getting faster',
  'Getting stronger still opens on the same card',
)
assert(LASTING_LEARN.length === 7 && LASTING_QUIZ.length === 10, 'Lasting longer catalog length is unchanged')
assert(LASTING_LEARN[0]?.title === 'After getting stronger', 'Lasting longer still opens on the same card')
assert(CHANGING_LEARN.length === 7 && CHANGING_QUIZ.length === 7, 'Changing direction catalog length is unchanged')
assert(CHANGING_LEARN[0]?.title === 'After lasting longer', 'Changing direction still opens on the same card')
assert(
  LASTING_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  'the lasting sources line is unchanged',
)
assert(
  CHANGING_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning; Sheppard and Young, Journal of Sports Sciences (2006). Title only.',
  'the changing sources line is unchanged',
)
assert(
  FASTER_SOURCES.startsWith('Sources: NSCA’s Essentials of Strength Training and Conditioning'),
  'the faster sources line is unchanged',
)
assert(
  DEMANDS_SOURCES.startsWith('Sources: ACSM’s Health-Related Physical Fitness Assessment Manual'),
  'the demands sources line is unchanged',
)
assert(
  STRONGER_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  'the stronger sources line is unchanged',
)

assert(RECOVERING_LEARN.length === 7, `learn has seven cards, got ${RECOVERING_LEARN.length}`)
const learnIds = RECOVERING_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'after-changing,reversibility,detraining,tedium,individual,together,later',
  `learn order follows the brief, got ${learnIds}`,
)
assert(
  RECOVERING_LEARN[0]?.title === 'The last of these lessons' && RECOVERING_LEARN[0].kicker === 'After changing direction',
  'card 1 places the lesson after changing direction',
)
assert(RECOVERING_LEARN[1]?.title === 'Reversibility', 'card 2 names reversibility')
assert(RECOVERING_LEARN[2]?.title === 'Seven weeks is not the same as ageing', 'card 3 keeps the seven-week contrast')
assert(RECOVERING_LEARN[3]?.title === 'Tedium and variance', 'card 4 names tedium and variance')
assert(RECOVERING_LEARN[4]?.title === 'Individual differences', 'card 5 names individual differences')
assert(RECOVERING_LEARN[5]?.id === 'together' && RECOVERING_LEARN[5].title === 'Staying ready', 'card 6 is the synthesis')
assert(RECOVERING_LEARN[6]?.title === 'This is the last of these lessons', 'card 7 closes the set')
assert(
  RECOVERING_LEARN.every((card) => !/named muscles produce joint motion|rest pose|3d model|lighting a muscle|quiet stance|quiet rest/i.test(card.paragraphs.join(' '))),
  'Learn has no prose muscle reminder and does not talk about the model',
)

const joined = RECOVERING_LEARN.map((card) => `${card.kicker} ${card.title} ${card.paragraphs.join(' ')}`).join('\n')
const required = [
  "You've already seen what the sport asks of the body",
  'recovering well — rest, load, and staying ready',
  'rest is training',
  'volume, intensity, and frequency',
  'The principle of reversibility',
  'after detraining for seven weeks',
  'up to 30%',
  'decrease by 27%',
  'From 25 to 75 years of age',
  'tedium / variance',
  'swimming pool',
  'not a prescribed monthly plan',
  'initial fitness level, injury, diet, lifestyle, and genetics',
  'never insist that all athletes of the same team',
  'one after an injury, one after a heavy competition period',
  'The names are overload and progression',
  'This is the last of the Sport performance lessons',
]
for (const phrase of required) assert(joined.includes(phrase), `learn keeps “${phrase}”`)
assert(!/needs analysis/i.test(joined), 'Learn copy does not mention needs analysis')
assert(!/floorball|innebandy|unihockey/i.test(joined), 'Learn copy stays generic')
assert(!/source-gap/i.test(joined), 'Learn copy does not say source-gap')
assert(!/once a month/i.test(joined), 'Learn does not restore once a month')
assert(!/hong kong/i.test(joined), 'Learn does not restore Hong Kong')
assert(!/up to 27%/i.test(joined), '27% is not written as up to 27%')
assert(!/\bVO2max\b|\bVO₂max\b|\bSV\b|\bCO\b/i.test(joined), 'Learn spells out the seven-week measures')
const otherCards = RECOVERING_LEARN.filter((card) => card.id !== 'together')
  .map((card) => card.paragraphs.join(' '))
  .join('\n')
assert(!/\boverload\b|\bprogression\b/i.test(otherCards), 'progression and overload are named on card 6 only')
assert(/\boverload\b/.test(RECOVERING_LEARN[5]?.paragraphs.join(' ') ?? ''), 'card 6 names overload')
assert(/\bprogression\b/.test(RECOVERING_LEARN[5]?.paragraphs.join(' ') ?? ''), 'card 6 names progression')
assert(!/topic 7|seventh sport|what comes next/i.test(joined), 'card 7 does not preview another Sport performance row')

assert(
  RECOVERING_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  `sources line is the locked sentence, got ${RECOVERING_SOURCES}`,
)
assert(
  !/bmj|bjsm|soligard|gabbett|sports medicine australia|clinical sports medicine/i.test(RECOVERING_SOURCES),
  'the sources line does not add BMJ, BJSM, Soligard, or Gabbett',
)
assert(!joined.includes('Sources:'), 'the sources sentence is not pasted into a Learn paragraph')

assert(RECOVERING_QUIZ.length === 7, `quiz is seven steps, got ${RECOVERING_QUIZ.length}`)
assert(RECOVERING_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(RECOVERING_QUIZ.every((step) => !('focus' in step)), 'quiz steps do not carry a model focus')
const typeIds = ['type-reversibility', 'type-individual']
const choiceIds = ['type-seven-weeks', 'type-reasons', 'type-never', 'type-tedium', 'type-continuous']
assert(
  typeIds.every((id) => quizAnswerMode(typeStep(id)) === 'type' && !typeStep(id).choices),
  'only reversibility and individual differences are type-it',
)
assert(
  choiceIds.every((id) => quizAnswerMode(typeStep(id)) === 'choice' && (typeStep(id).choices?.length ?? 0) === 3),
  'the other five items are three-choice tap items',
)
assert(
  RECOVERING_QUIZ.every((step) => !['specificity', 'progression', 'overload', 'tedium', 'variance', 'tedium / variance'].includes(step.official)),
  'this module has no typable specificity, progression, overload, or tedium / variance blank',
)

const OFFICIAL: Record<string, string> = {
  'type-reversibility': 'reversibility',
  'type-seven-weeks':
    'stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%',
  'type-individual': 'individual differences',
  'type-reasons': 'initial fitness level, injury, diet, lifestyle, and genetics',
  'type-never': 'insist that all athletes of the same team train the same way or with the same exercise intensity',
  'type-tedium':
    'a variety of training methods should be adopted to achieve the same goal during the course of any training programme',
  'type-continuous':
    'only by continuous training can an individual maintain a high standard of performance throughout the year',
}
const PROMPTS: Record<string, string> = {
  'type-reversibility':
    'The principle that performance can regress if the training intensity is reduced or the training is stopped is called ____.',
  'type-seven-weeks': 'After detraining for seven weeks, which of these is the official change?',
  'type-individual':
    'The principle that an exercise of benefit to one person may not be so good for another, so a coach should not insist that everyone on the same team train the same way, is called ____.',
  'type-reasons':
    'The possible reasons an exercise that benefits one person may not be so good for another include differences in ____.',
  'type-never': 'A coach should never ____.',
  'type-tedium': 'The principle of tedium / variance says that, to avoid boredom and staleness, ____.',
  'type-continuous': 'In general, how can an individual maintain a high standard of performance throughout the year?',
}
const quizIds = RECOVERING_QUIZ.map((step) => step.id).join(',')
assert(
  quizIds === 'type-reversibility,type-seven-weeks,type-individual,type-reasons,type-never,type-tedium,type-continuous',
  `quiz order is Q1–Q7, got ${quizIds}`,
)
for (const step of RECOVERING_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official stays locked, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!/\b(VO2max|VO₂max|SV|CO|ACWR|HR|HRmax|1RM)\b/.test(step.official), `${step.id} official is not an abbreviation`)
  assert(!/25 to 75|25-to-75|220-age|220 −|once a month|10%/.test(step.official), `${step.id} does not official a locked-out figure`)
}
assert(!/\bonly\b/i.test(typeStep('type-continuous').prompt), 'Q7 prompt does not already contain only')
assert(
  typeStep('type-seven-weeks').official.startsWith('stroke volume and cardiac output decrease by up to 30%') &&
    typeStep('type-seven-weeks').official.includes('maximum oxygen consumption decreases by 27%') &&
    !typeStep('type-seven-weeks').official.includes('up to 27%'),
  'up to 30% attaches only to stroke volume and cardiac output',
)

const reversibility = typeStep('type-reversibility')
assert(reversibility.official === 'reversibility', 'Q1 displays reversibility')
for (const typed of ['reversibility', 'principle of reversibility', 'the principle of reversibility']) {
  assert(recoveringTypeMatch(reversibility, typed), `Q1 live-matches ${typed}`)
  assert(recoveringTypeMatch(reversibility, typed, 'confirm'), `Q1 confirm-matches ${typed}`)
}
for (const typed of ['detraining', 'specificity', 'progression', 'overload', 'tedium', 'variance', 'tedium / variance', 'individual differences']) {
  assert(!recoveringTypeMatch(reversibility, typed, 'confirm'), `Q1 does not accept ${typed}`)
  assert(recoveringTypeReject(reversibility, typed), `Q1 rejects ${typed}`)
}
assert(recoveringTypeReject(reversibility, 'detraining')?.includes('principle name'), 'detraining is example wording, not the principle')
assert(recoveringTypeReject(reversibility, 'specificity')?.includes('another training principle'), 'specificity on Q1 points to another principle')
assert(recoveringTypeReject(reversibility, 'reversibility') === null, 'the reversibility official is not a reject')
assert(recoveringTypeReject(reversibility, '220-age'), 'Q1 rejects the heart-rate estimate')
assert(!recoveringTypeMatch(reversibility, '220-age', 'confirm'), 'Q1 does not accept the heart-rate estimate')

const individual = typeStep('type-individual')
assert(individual.official === 'individual differences', 'Q3 displays individual differences')
for (const typed of ['individual differences', 'principle of individual differences', 'the principle of individual differences']) {
  assert(recoveringTypeMatch(individual, typed), `Q3 live-matches ${typed}`)
  assert(recoveringTypeMatch(individual, typed, 'confirm'), `Q3 confirm-matches ${typed}`)
}
for (const typed of ['specificity', 'reversibility', 'progression', 'overload', 'tedium', 'variance', 'genetics', 'fitness level']) {
  assert(!recoveringTypeMatch(individual, typed, 'confirm'), `Q3 does not accept ${typed}`)
  assert(recoveringTypeReject(individual, typed), `Q3 rejects ${typed}`)
}
assert(recoveringTypeReject(individual, 'individual differences') === null, 'the individual-differences official is not a reject')

const LOCKED: Record<string, readonly string[]> = {
  'type-seven-weeks': [
    'stroke volume and cardiac output decrease by up to 30%, and maximum oxygen consumption decreases by 27%',
    'stroke volume and cardiac output decrease by 27%, and maximum oxygen consumption decreases by up to 30%',
    'from 25 to 75 years of age, maximal oxygen uptake declines steadily',
  ],
  'type-reasons': [
    'initial fitness level, injury, diet, lifestyle, and genetics',
    'volume, intensity, and frequency',
    'boredom and staleness only',
  ],
  'type-never': [
    'insist that all athletes of the same team train the same way or with the same exercise intensity',
    'adopt a variety of training methods to achieve the same goal during the course of a training programme',
    'treat rest as part of training',
  ],
  'type-tedium': [
    'a variety of training methods should be adopted to achieve the same goal during the course of any training programme',
    'all athletes of the same team should train the same way and at the same intensity',
    'the same method should be repeated in every session so the work stays specific',
  ],
  'type-continuous': [
    'only by continuous training can an individual maintain a high standard of performance throughout the year',
    'by stopping training for seven weeks',
    'by insisting that every teammate train the same way',
  ],
}
for (const [id, choices] of Object.entries(LOCKED)) {
  const step = typeStep(id)
  assert(
    !!step.choices && step.choices.length === choices.length && step.choices.every((choice, index) => choice === choices[index]),
    `${id} uses the locked list, got ${(step.choices ?? []).join(' | ')}`,
  )
  const official = gradeTypeChoice(step.official, step.official, null)
  assert(official.ok === true && official.fill === step.official, `${id} official tap succeeds`)
  const distractor = choices.find((choice) => choice !== step.official)!
  const wrong = gradeTypeChoice(distractor, step.official, recoveringTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
}
assert(
  typeStep('type-seven-weeks').choices?.some((choice) => choice.includes('25 to 75')) &&
    !typeStep('type-seven-weeks').official.includes('25 to 75'),
  'the 25-to-75 contrast is a Q2 distractor, not the official',
)

const row = sportBlock.slice(sportBlock.indexOf('id="btn-sport-recovering"'), sportBlock.indexOf('id="rehab-section"') === -1 ? undefined : sportBlock.length)
const learner = [
  joined,
  RECOVERING_SOURCES,
  row,
  'Recovering well',
  'rest, load, staying ready',
  ...RECOVERING_QUIZ.flatMap((step) => [
    step.prompt,
    step.hint,
    step.reveal,
    step.official,
    ...(step.choices ?? []),
    ...(step.rejects ?? []).map((reject) => reject.message),
  ]),
].join('\n')
for (const banned of [
  'HPHS',
  'ILO-4',
  'LT1',
  'course outline',
  'Lecture 2',
  'Lecture 3',
  'Toolkit #3',
  'source-gap',
  'ACWR',
  'acute:chronic',
  '10%',
  '220-age',
  '220 −',
  'Hong Kong',
  'BMJ',
  'BJSM',
  'Soligard',
  'Gabbett',
  'once a month',
]) {
  assert(!learner.toLowerCase().includes(banned.toLowerCase()), `learner copy does not say “${banned}”`)
}
assert(
  !RECOVERING_QUIZ.some((step) => /25 to 75|25-to-75|220-age|once a month|10%/.test(step.official)),
  'no displayed official is the age decline, a heart-rate estimate, once a month, or a weekly percentage rule',
)

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('recovering', 'learn')
const quizId = revisionId('recovering', 'quiz')
revision = noteRevision(revision, learnId, 2, RECOVERING_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished Learn offers Continue')
revision = noteRevision(revision, learnId, RECOVERING_LEARN.length - 1, RECOVERING_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, RECOVERING_QUIZ.length, RECOVERING_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'changing-learn').label === 'Learn', 'a changing mark is unchanged')
assert(activityFace(revision, 'actions-learn').label === 'Learn', 'a Muscle actions mark is unchanged')

assert(
  mainSrc.includes("const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])"),
  'Learn and Quiz for this module use the shared book flag',
)
assert(mainSrc.includes("if (kind === 'recovering') return 'Recovering well'"), 'the book mast names this lesson')
assert(css.includes('html.book-read .stage') && css.includes('max-width: 40rem'), 'the book view still hides the stage inside a 40rem column')
assert(css.includes('html.book-read .target-word .tw-blank.tw-caret::after'), 'type-it keeps a leading caret')
assert(css.includes('html.book-read .target-word .tw-blank::before'), 'type-it keeps an underscore per letter')
assert(!css.includes('page-curl') && !css.includes('drop-cap'), 'the book view stays typography')
const skipRule = mainSrc.slice(mainSrc.indexOf('function sportTypeItActive'), mainSrc.indexOf('function syncSkipButton'))
assert(skipRule.includes("state.caseKind !== 'actions'"), 'phone Skip shortening stays on Muscle actions')
assert(mainSrc.includes('if (touchQuiz) focusInputNow()'), 'phone type-it still focuses the native field')
assert(mainSrc.includes("hiddenInput.inputMode = typing ? 'text' : 'none'"), 'choice items still do not request a keyboard')

console.log(`${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
