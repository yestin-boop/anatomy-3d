/**
 * Sport performance topic 4: lasting longer.
 * Book view, ten quiz items, two type-it names, VO2max never a displayed official.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { sanitizeTypedInput } from '../src/input/quizKeyboard.ts'
import { ACTION_LEARN, ACTION_QUIZ } from '../src/data/muscleActions.ts'
import { DEMANDS_LEARN, DEMANDS_QUIZ, DEMANDS_SOURCES } from '../src/data/sportDemands.ts'
import { FASTER_LEARN, FASTER_QUIZ, FASTER_SOURCES } from '../src/data/sportFaster.ts'
import { STRONGER_LEARN, STRONGER_QUIZ, STRONGER_SOURCES } from '../src/data/sportStronger.ts'
import {
  LASTING_LEARN,
  LASTING_QUIZ,
  LASTING_SOURCES,
  lastingTypeMatch,
  lastingTypeReject,
  type LastingTypeStep,
} from '../src/data/sportLasting.ts'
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

function typeStep(id: string): LastingTypeStep {
  const step = LASTING_QUIZ.find((item) => item.id === id)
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
const muscleAt = sportBlock.indexOf('id="btn-muscle-actions"')

assert(
  muscleAt > 0 && demandsAt > muscleAt && fasterAt > demandsAt && strongerAt > fasterAt && lastingAt > strongerAt,
  'Lasting longer is the fourth Sport performance row',
)
assert(performanceAt > 0 && lastingAt > performanceAt, 'the row sits in Sport performance')
assert(sportBlock.includes('>The demands of the sport<'), 'The demands of the sport title is unchanged')
assert(sportBlock.includes('what the game asks of the body'), 'the demands subtitle is unchanged')
assert(sportBlock.includes('>Getting faster<'), 'Getting faster title is unchanged')
assert(sportBlock.includes('speed and acceleration'), 'the faster subtitle is unchanged')
assert(sportBlock.includes('>Getting stronger and more powerful<'), 'Getting stronger title is unchanged')
assert(sportBlock.includes('strength and power'), 'the stronger subtitle is unchanged')
assert(sportBlock.includes('>Lasting longer<'), 'menu title is Lasting longer')
assert(sportBlock.includes('endurance and energy systems'), 'menu subtitle is endurance and energy systems')
assert(!sportBlock.includes('endurance and work to rest'), 'the subtitle is not tightened to work to rest')
assert(sportBlock.includes('>Muscle actions<'), 'Muscle actions title is unchanged')
assert(
  sportBlock.includes('lit muscle · joint motion with the muscle on the limb'),
  'Muscle actions subtitle is unchanged',
)
assert(
  sportBlock.includes('id="btn-sport-lasting-learn"') && sportBlock.includes('id="btn-sport-lasting-quiz"'),
  'the row has Learn and Quiz',
)
assert(
  mainSrc.includes("openCase('lasting', 'learn')") && mainSrc.includes("openCase('lasting', 'quiz')"),
  'Learn and Quiz open the lasting case',
)
assert(
  mainSrc.includes('data-revision="lasting-learn"') && mainSrc.includes('data-revision="lasting-quiz"'),
  'revision marks use the lasting ids',
)
assert(mainSrc.includes("caseKind === 'lasting'"), 'lasting is its own case kind')
assert(mainSrc.includes('showLasting'), 'the case has a QA hook')
assert(mainSrc.includes('LASTING_SOURCES'), 'the sources line is wired into Learn')
assert(!rehabBlock.includes('btn-sport-lasting') && !rehabBlock.includes('Lasting longer'), 'the row is not in Rehab')
assert(rehabBlock.includes('>Injury prevention<') && rehabBlock.includes('>ACL rupture<'), 'Rehab rows stay')

const titles = [...sportBlock.matchAll(/<span class="mode-title">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  titles.slice(0, 5).join('|') ===
    'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer',
  `sport catalog order keeps Lasting longer fourth, got ${titles.join('|')}`,
)
const subs = [...sportBlock.matchAll(/<span class="mode-sub">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  subs.slice(0, 5).join('|') ===
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems',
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
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('sportLasting') && !src.includes('Lasting longer'), `${file} stays untouched`)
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

assert(LASTING_LEARN.length === 7, `learn has seven cards, got ${LASTING_LEARN.length}`)
const learnIds = LASTING_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'after-stronger,cardio,vo2,aerobic-dose,muscular-endurance,anaerobic-dose,later',
  `learn order follows the brief, got ${learnIds}`,
)
assert(LASTING_LEARN[0]?.title === 'After getting stronger' && LASTING_LEARN[0].kicker === 'Sport · performance', 'card 1 is the bridge')
assert(LASTING_LEARN[3]?.title === 'Target heart rate and duration', 'card 4 is the aerobic dose')
assert(LASTING_LEARN[5]?.title === 'Work to rest', 'card 6 is the anaerobic dose')
assert(LASTING_LEARN[6]?.title === 'What this lesson does not teach', 'card 7 closes the lesson')
assert(
  LASTING_LEARN.every((card) => !/named muscles produce joint motion|rest pose|3d model|lighting a muscle/i.test(card.paragraphs.join(' '))),
  'Learn has no prose muscle reminder and does not talk about the model',
)

const joined = LASTING_LEARN.map((card) => `${card.kicker} ${card.title} ${card.paragraphs.join(' ')}`).join('\n')
const required = [
  'Every sport asks something different of the body',
  'cardiorespiratory endurance and muscular endurance',
  'the ATP-PC system, the glycolytic system, and the oxidative system',
  'millilitres per kilogram per minute',
  '30 to 40 millilitres per kilogram per minute',
  '50 to 60 millilitres per kilogram per minute',
  'higher than 70 millilitres per kilogram per minute',
  'tidal volume of the lungs',
  '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
  'repeated muscular contractions against resistance',
  '1-minute sit-up test',
  'flexed-arm hang',
  'minimum work-to-rest ratio is 1:3 or above',
  'about 1 to 2 minutes',
  'work-to-rest ratio of about 1:2',
  'changing direction (agility and movement quality)',
  'recovering well (rest, load, staying ready)',
]
for (const phrase of required) assert(joined.includes(phrase), `learn keeps “${phrase}”`)
assert(!/needs analysis/i.test(joined), 'Learn copy does not mention needs analysis')
assert(!/floorball|innebandy|unihockey/i.test(joined), 'Learn copy stays generic')
assert(!/source-gap/i.test(joined), 'Learn copy does not say source-gap')
assert(!/unlimited|substrates are used up/i.test(joined), 'Learn does not official the unlimited-substrates line')
assert(!/220\s*-?\s*age|25 to 75|25-to-75/i.test(joined), 'Learn keeps 220-age and the 25-to-75 decline out')
assert(!/fat burn|hardcore|very light/i.test(joined), 'Learn does not official training-zone labels')

assert(
  LASTING_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  `sources line is the locked sentence, got ${LASTING_SOURCES}`,
)
assert(
  !/sports medicine australia|the bmj|clinical sports medicine|https?:|HPHS/i.test(LASTING_SOURCES),
  'sources stay on the locked line',
)
assert(!joined.includes('Sources:'), 'the sources sentence is not pasted into a Learn paragraph')

assert(LASTING_QUIZ.length === 10, `quiz is ten steps, got ${LASTING_QUIZ.length}`)
assert(LASTING_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(LASTING_QUIZ.every((step) => !('focus' in step)), 'quiz steps do not carry a model focus')
const typeIds = ['type-muscular-endurance', 'type-oxygen-uptake']
const choiceIds = [
  'type-cardio',
  'type-unit',
  'type-comparison',
  'type-aerobic',
  'type-aerobic-dose',
  'type-atp-pc-ratio',
  'type-glycolysis-dose',
  'type-endurance-measures',
]
assert(
  typeIds.every((id) => quizAnswerMode(typeStep(id)) === 'type'),
  'only muscular endurance and maximal oxygen uptake are type-it',
)
assert(
  choiceIds.every((id) => quizAnswerMode(typeStep(id)) === 'choice' && (typeStep(id).choices?.length ?? 0) === 3),
  'the other eight items are tap-only choices',
)
assert(quizAnswerMode(typeStep('type-cardio')) === 'choice', 'cardiorespiratory endurance stays tap-only')

const OFFICIAL: Record<string, string> = {
  'type-muscular-endurance': 'muscular endurance',
  'type-oxygen-uptake': 'maximal oxygen uptake',
  'type-cardio': 'cardiorespiratory endurance',
  'type-unit': 'millilitres per kilogram per minute',
  'type-comparison':
    '30 to 40 millilitres per kilogram per minute for non-athletes, 50 to 60 for athletes, and maybe higher than 70 for elite marathon runners',
  'type-aerobic': 'participation in prolonged periods of sub-maximal exercises',
  'type-aerobic-dose': '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
  'type-atp-pc-ratio': 'a minimum work-to-rest ratio of 1:3 or above',
  'type-glycolysis-dose': 'about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2',
  'type-endurance-measures': 'a 1-minute sit-up test and a flexed-arm hang',
}
const PROMPTS: Record<string, string> = {
  'type-muscular-endurance':
    'Type the health-related component that is the ability of a muscle or a group of muscles to perform repeated muscular contractions against resistance.',
  'type-oxygen-uptake':
    'Type the mid-length name of the widely accepted standard measure for reflecting cardiorespiratory fitness, also used as the indicator for measuring oxygen intake.',
  'type-cardio':
    'Which health-related component is the cardiovascular and respiratory systems functioning together, especially during exercise or work, so that adequate oxygen is supplied to the working muscles to produce energy?',
  'type-unit': 'What is a common measuring unit of maximal oxygen uptake?',
  'type-comparison': 'Which comparison figures are given for maximal oxygen uptake?',
  'type-aerobic': 'What is aerobic training?',
  'type-aerobic-dose': 'To improve oxygen uptake, what should the target heart rate and duration be?',
  'type-atp-pc-ratio': 'To improve the ATP-PC system, what is the minimum work-to-rest ratio?',
  'type-glycolysis-dose':
    'To improve the anaerobic glycolysis system, how long should the work last, and what is the work-to-rest ratio?',
  'type-endurance-measures': 'Which measurements are named for muscular endurance?',
}
const quizIds = LASTING_QUIZ.map((step) => step.id).join(',')
assert(
  quizIds ===
    'type-muscular-endurance,type-oxygen-uptake,type-cardio,type-unit,type-comparison,type-aerobic,type-aerobic-dose,type-atp-pc-ratio,type-glycolysis-dose,type-endurance-measures',
  `quiz order is Q1–Q10, got ${quizIds}`,
)
const ABBREV = /VO2\s*max|VO₂max|\bHR\b|HRmax|ml\s*\/\s*kg\s*\/\s*min/i
for (const step of LASTING_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official stays locked, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!ABBREV.test(step.official), `${step.id} displayed official is not an abbreviation`)
  assert(!/3 to 15|less than 10 seconds/.test(step.official), `${step.id} does not re-official the earlier duration`)
  assert(!/short, the rest should be long, and the training intensity must be high/.test(step.official), `${step.id} does not re-official the qualitative ATP-PC sentence`)
  assert(!/chinning|push-ups/.test(step.official), `${step.id} does not official chinning and push-ups`)
  assert(
    !['the ATP-PC system', 'the glycolytic system', 'the oxidative system'].includes(step.official),
    `${step.id} does not make an energy-system name the official`,
  )
  for (const choice of step.choices ?? []) {
    assert(!ABBREV.test(choice), `${step.id} choice does not display an abbreviation: ${choice}`)
    assert(!/220|fat burn|hardcore|very light/i.test(choice), `${step.id} choice stays off zones and 220-age`)
  }
}

const endurance = typeStep('type-muscular-endurance')
assert(endurance.aliases.join('|') === 'muscular endurance|muscle endurance', 'Q1 accepts muscular endurance and muscle endurance')
assert(endurance.official === 'muscular endurance', 'Q1 displayed official stays muscular endurance')
assert(lastingTypeMatch(endurance, 'muscular endurance'), 'muscular endurance live-matches')
assert(lastingTypeMatch(endurance, 'muscle endurance'), 'muscle endurance live-matches')
assert(!lastingTypeMatch(endurance, 'endurance', 'confirm'), 'bare endurance is not accepted on confirm')
assert(!lastingTypeMatch(endurance, 'endurance', 'live'), 'bare endurance is not accepted live')
assert(!lastingTypeMatch(endurance, 'cardiorespiratory endurance', 'confirm'), 'cardiorespiratory endurance is not this blank')
assert(!lastingTypeMatch(endurance, 'muscular strength', 'confirm'), 'muscular strength is not this blank')
assert(!lastingTypeMatch(endurance, 'strength', 'confirm'), 'bare strength is not this blank')
assert(!lastingTypeMatch(endurance, 'chinning', 'confirm'), 'chinning is not this blank')
assert(!lastingTypeMatch(endurance, 'push-ups', 'confirm'), 'push-ups are not this blank')
assert(!lastingTypeMatch(endurance, 'flexed-arm hang', 'confirm'), 'the hang is not this blank')
assert(
  lastingTypeReject(endurance, 'endurance')?.includes('cardiorespiratory endurance or muscular endurance'),
  'bare endurance reveals the ambiguity',
)
assert(lastingTypeReject(endurance, 'endurance')?.includes('This blank is muscular endurance'), 'the endurance reveal names this blank')
assert(lastingTypeReject(endurance, 'cardiorespiratory endurance')?.includes('supply oxygen'), 'the cardio reject names the other component')
assert(lastingTypeReject(endurance, 'strength')?.includes('one trial'), 'strength reveals maximal force')
assert(lastingTypeReject(endurance, 'muscle endurance') === null, 'the muscle endurance alias is not a reject')
assert(lastingTypeReject(endurance, 'musc', 'live') === null, 'a prefix of muscular endurance is not rejected')

const uptake = typeStep('type-oxygen-uptake')
assert(uptake.official === 'maximal oxygen uptake', 'Q2 displayed official stays maximal oxygen uptake')
assert(!ABBREV.test(uptake.official), 'Q2 never displays the abbreviation')
for (const alias of ['maximal oxygen uptake', 'maximal oxygen consumption', 'maximum oxygen uptake', 'maximum oxygen consumption', 'VO2max', 'VO2 max', 'VO₂max', 'vo2max']) {
  assert(lastingTypeMatch(uptake, alias, 'confirm'), `Q2 confirm-accepts ${alias}`)
  assert(lastingTypeMatch(uptake, alias, 'live'), `Q2 live-accepts ${alias}`)
}
assert(lastingTypeMatch(uptake, sanitizeTypedInput('VO₂max'), 'confirm'), 'a sanitized subscript abbreviation still matches')
assert(sanitizeTypedInput('VO₂max') === 'vo2max', 'the quiz field keeps the digit in VO₂max')
assert(!lastingTypeMatch(uptake, 'cardiorespiratory endurance', 'confirm'), 'the component is not the measure')
assert(!lastingTypeMatch(uptake, 'millilitres per kilogram per minute', 'confirm'), 'the unit is not the name')
assert(!lastingTypeMatch(uptake, 'maximum heart rate', 'confirm'), 'maximum heart rate is not this blank')
assert(!lastingTypeMatch(uptake, 'oxygen', 'confirm'), 'oxygen alone is not this blank')
assert(lastingTypeReject(uptake, 'VO2max') === null, 'the abbreviation is accepted, not rejected')
assert(lastingTypeReject(uptake, 'cardiorespiratory endurance')?.includes('not the standard measure'), 'the component reveal stays on the measure')
assert(lastingTypeReject(uptake, 'millilitres per kilogram per minute')?.includes('measuring unit'), 'the unit reveal stays a unit')
assert(lastingTypeReject(uptake, 'maximum heart rate')?.includes('aerobic training target'), 'heart rate reveals the aerobic target')
assert(lastingTypeReject(uptake, 'maximal oxygen', 'live') === null, 'a prefix of the mid-length name is not rejected')

const LOCKED: Record<string, readonly string[]> = {
  'type-cardio': ['cardiorespiratory endurance', 'muscular endurance', 'muscular strength'],
  'type-unit': ['millilitres per kilogram per minute', 'percent of maximum heart rate', 'repetitions in one minute'],
  'type-comparison': [
    '30 to 40 millilitres per kilogram per minute for non-athletes, 50 to 60 for athletes, and maybe higher than 70 for elite marathon runners',
    '50 to 60 millilitres per kilogram per minute for non-athletes, 30 to 40 for athletes, and maybe higher than 70 for elite marathon runners',
    '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
  ],
  'type-aerobic': [
    'participation in prolonged periods of sub-maximal exercises',
    'short all-out exercise efforts',
    'the maximal force a muscle or muscle group is able to generate in one trial',
  ],
  'type-aerobic-dose': [
    '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
    'a minimum work-to-rest ratio of 1:3 or above',
    'about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2',
  ],
  'type-atp-pc-ratio': [
    'a minimum work-to-rest ratio of 1:3 or above',
    'a work-to-rest ratio of about 1:2',
    '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
  ],
  'type-glycolysis-dose': [
    'about 1 to 2 minutes of work, and a work-to-rest ratio of about 1:2',
    'a minimum work-to-rest ratio of 1:3 or above, with work as short as 3 to 15 seconds',
    '60 to 85 percent of the maximum heart rate, with a duration of at least 30 minutes',
  ],
  'type-endurance-measures': [
    'a 1-minute sit-up test and a flexed-arm hang',
    'a one-repetition maximum and a handgrip test',
    'a 50 metre sprint',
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
  const wrong = gradeTypeChoice(distractor, step.official, lastingTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
}
assert(
  typeStep('type-glycolysis-dose').official !== '3 to 15 seconds' &&
    !typeStep('type-atp-pc-ratio').official.includes('3 to 15'),
  '3 to 15 seconds is not this module’s quiz official',
)

const row = sportBlock.slice(sportBlock.indexOf('id="btn-sport-lasting"'))
const learner = [
  joined,
  LASTING_SOURCES,
  row,
  'Lasting longer',
  'endurance and energy systems',
  ...LASTING_QUIZ.flatMap((step) => [
    step.prompt,
    step.hint,
    step.reveal,
    step.official,
    ...(step.choices ?? []),
    ...(step.rejects ?? []).map((reject) => reject.message),
  ]),
].join('\n')
for (const banned of ['HPHS', 'ILO-4', 'LT1', 'course outline', 'Lecture 2', 'Lecture 3', 'as the lecture', 'according to the lecture']) {
  assert(!learner.toLowerCase().includes(banned.toLowerCase()), `learner copy does not say “${banned}”`)
}
assert(
  !/floorball|needs analysis|source-gap|sports medicine australia|the bmj|clinical sports medicine/i.test(learner),
  'learner copy stays off the locked exclusions',
)
assert(!/220\s*-?\s*age|25 to 75|25-to-75|unlimited until all energy substrates/i.test(learner), 'locked-out age and substrate lines stay out of learner copy')
assert(!ABBREV.test(LASTING_QUIZ.map((step) => step.official).join('\n')), 'no displayed official uses a short abbreviation')
assert(
  !LASTING_QUIZ.flatMap((step) => step.choices ?? []).some((choice) => ABBREV.test(choice)),
  'no choice displays a short abbreviation',
)

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('lasting', 'learn')
const quizId = revisionId('lasting', 'quiz')
revision = noteRevision(revision, learnId, 2, LASTING_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished Learn offers Continue')
revision = noteRevision(revision, learnId, LASTING_LEARN.length - 1, LASTING_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, LASTING_QUIZ.length, LASTING_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'stronger-learn').label === 'Learn', 'a stronger mark is unchanged')
assert(activityFace(revision, 'faster-learn').label === 'Learn', 'a faster mark is unchanged')
assert(activityFace(revision, 'demands-learn').label === 'Learn', 'a demands mark is unchanged')
assert(activityFace(revision, 'actions-learn').label === 'Learn', 'a Muscle actions mark is unchanged')

assert(
  mainSrc.includes("const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])"),
  'Learn and Quiz for this module use the shared book flag',
)
assert(mainSrc.includes("if (kind === 'lasting') return 'Lasting longer'"), 'the book mast names this lesson')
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
