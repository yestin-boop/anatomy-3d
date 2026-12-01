/**
 * Sport performance topic 2: getting faster.
 * Book view, nine quiz items, acceleration never official.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { ACTION_LEARN, ACTION_QUIZ } from '../src/data/muscleActions.ts'
import { DEMANDS_LEARN, DEMANDS_QUIZ, DEMANDS_SOURCES } from '../src/data/sportDemands.ts'
import {
  FASTER_LEARN,
  FASTER_QUIZ,
  FASTER_SOURCES,
  fasterTypeMatch,
  fasterTypeReject,
  type FasterTypeStep,
} from '../src/data/sportFaster.ts'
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

function typeStep(id: string): FasterTypeStep {
  const step = FASTER_QUIZ.find((item) => item.id === id)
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
const muscleAt = sportBlock.indexOf('id="btn-muscle-actions"')

assert(muscleAt > 0 && demandsAt > muscleAt && fasterAt > demandsAt, 'Getting faster is the second Sport performance row')
assert(performanceAt > 0 && demandsAt > performanceAt && fasterAt > performanceAt, 'both rows sit in Sport performance')
assert(sportBlock.includes('>The demands of the sport<'), 'The demands of the sport title is unchanged')
assert(sportBlock.includes('what the game asks of the body'), 'the demands subtitle is unchanged')
assert(sportBlock.includes('>Getting faster<'), 'menu title is Getting faster')
assert(sportBlock.includes('speed and acceleration'), 'menu subtitle is speed and acceleration')
assert(sportBlock.includes('>Muscle actions<'), 'Muscle actions title is unchanged')
assert(
  sportBlock.includes('lit muscle · joint motion with the muscle on the limb'),
  'Muscle actions subtitle is unchanged',
)
assert(
  sportBlock.includes('id="btn-sport-faster-learn"') && sportBlock.includes('id="btn-sport-faster-quiz"'),
  'the row has Learn and Quiz',
)
assert(
  mainSrc.includes("openCase('faster', 'learn')") && mainSrc.includes("openCase('faster', 'quiz')"),
  'Learn and Quiz open the faster case',
)
assert(
  mainSrc.includes('data-revision="faster-learn"') && mainSrc.includes('data-revision="faster-quiz"'),
  'revision marks use the faster ids',
)
assert(mainSrc.includes("caseKind === 'faster'"), 'faster is its own case kind')
assert(mainSrc.includes('showFaster'), 'the case has a QA hook')
assert(mainSrc.includes('FASTER_SOURCES'), 'the sources line is wired into Learn')
assert(!rehabBlock.includes('btn-sport-faster') && !rehabBlock.includes('Getting faster'), 'the row is not in Rehab')
assert(rehabBlock.includes('>Injury prevention<') && rehabBlock.includes('>ACL rupture<'), 'Rehab rows stay')

const titles = [...sportBlock.matchAll(/<span class="mode-title">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  titles.slice(0, 3).join('|') === 'Muscle actions|The demands of the sport|Getting faster',
  `Getting faster stays the second Sport performance row, got ${titles.join('|')}`,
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
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('sportFaster') && !src.includes('Getting faster'), `${file} stays untouched`)
}
assert(ACTION_LEARN.length === 9 && ACTION_QUIZ.length === 20, 'Muscle actions catalog length is unchanged')
assert(DEMANDS_LEARN.length === 7 && DEMANDS_QUIZ.length === 10, 'The demands of the sport catalog length is unchanged')
assert(DEMANDS_LEARN[0]?.title === 'What the game asks of the body', 'demands Learn still opens on the same card')
assert(
  DEMANDS_SOURCES.startsWith('Sources: ACSM’s Health-Related Physical Fitness Assessment Manual'),
  'the demands sources line is unchanged',
)

assert(FASTER_LEARN.length === 7, `learn has seven cards, got ${FASTER_LEARN.length}`)
const learnIds = FASTER_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'after-demands,speed,atp-pc,sprint-specificity,phases,together,later',
  `learn order follows the brief, got ${learnIds}`,
)
assert(FASTER_LEARN[0]?.title === 'After the demand profile' && FASTER_LEARN[0].kicker === 'Sport · performance', 'card 1 is the bridge')
assert(FASTER_LEARN[2]?.paragraphs.at(-1)?.startsWith('To improve the ATP-PC system, the duration of exercise should be short'), 'card 3 keeps the qualitative dose sentence')
assert(!FASTER_LEARN[2]?.paragraphs.join(' ').includes('the notes say'), 'card 3 drops the notes framing')
assert(FASTER_LEARN[4]?.kicker === 'A later distinction' && FASTER_LEARN[4].title === 'Acceleration and maximal velocity', 'card 5 is the later distinction')
assert(FASTER_LEARN[4]?.paragraphs.length === 3, 'card 5 stays the shortened three paragraphs')
assert(
  FASTER_LEARN[4]?.paragraphs[0]?.includes('Acceleration is not named as a separate official component'),
  'card 5 says acceleration is not an official component',
)
assert(
  !FASTER_LEARN[4]?.paragraphs.join(' ').includes('velocity curve') && !FASTER_LEARN[4]?.paragraphs.join(' ').includes('highly correlated'),
  'card 5 does not keep the longer draft sentences',
)
assert(FASTER_LEARN[5]?.title === 'How to think about getting faster', 'card 6 is the synthesis page')
assert(
  FASTER_LEARN[5]?.paragraphs.join(' ').includes('chief extensor of the flexed thigh in rising, climbing, and sprinting'),
  'the gluteus maximus reminder stays in prose on card 6',
)
assert(
  FASTER_LEARN.filter((card) => card.id !== 'together').every((card) => !/gluteus maximus|chief extensor/i.test(card.paragraphs.join(' '))),
  'the muscle reminder is only on card 6',
)

const joined = FASTER_LEARN.map((card) => `${card.kicker} ${card.title} ${card.paragraphs.join(' ')}`).join('\n')
const required = [
  'Every sport asks something different of the body',
  'Speed is the time required to travel from one location to another',
  'a 50 metre sprint',
  'ATP-PC system',
  'less than 10 seconds',
  'phosphocreatine (also called creatine phosphate)',
  '3 to 15 seconds',
  'specific anaerobic adaptations',
  'long-distance run',
  'not an official name to type in this lesson',
  'gluteus maximus',
  'getting stronger and more powerful',
  'lasting longer (endurance and energy systems, including work-to-rest guidance)',
]
for (const phrase of required) assert(joined.includes(phrase), `learn keeps “${phrase}”`)
assert(!/needs analysis/i.test(joined), 'Learn copy does not mention needs analysis')
assert(!/floorball|innebandy|unihockey/i.test(joined), 'Learn copy stays generic')
assert(!/phosphocreatine system/i.test(joined), 'ATP-PC is not renamed in Learn copy')
assert(!/rest pose|3d model|lighting a muscle/i.test(joined), 'Learn copy does not talk about the model')
assert(!/source-gap/i.test(joined), 'Learn copy does not say source-gap')

assert(
  FASTER_SOURCES ===
    'Sources: NSCA’s Essentials of Strength Training and Conditioning; Haugen, Seiler, Sandbakk, and Tønnessen, Sports Medicine — Open (2019). Title only.',
  `sources line is the locked sentence, got ${FASTER_SOURCES}`,
)
assert(!/ACSM|sports medicine australia|the bmj|https?:|HPHS/i.test(FASTER_SOURCES), 'sources stay on the locked line')

assert(FASTER_QUIZ.length === 9, `quiz is nine steps, got ${FASTER_QUIZ.length}`)
assert(FASTER_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(FASTER_QUIZ.every((step) => !('focus' in step)), 'quiz steps do not carry a model focus')
const typeIds = ['type-speed', 'type-sprinting']
const choiceIds = ['type-measure', 'type-atp-pc', 'type-adaptations', 'type-effort', 'type-lactic', 'type-improve', 'type-definition']
assert(
  typeIds.every((id) => quizAnswerMode(typeStep(id)) === 'type'),
  'only speed and sprinting are type-it',
)
assert(
  choiceIds.every((id) => quizAnswerMode(typeStep(id)) === 'choice' && (typeStep(id).choices?.length ?? 0) === 3),
  'the other seven items are tap-only choices',
)

const OFFICIAL: Record<string, string> = {
  'type-speed': 'speed',
  'type-measure': 'a 50 metre sprint',
  'type-atp-pc': 'the ATP-PC system',
  'type-sprinting': 'sprinting',
  'type-adaptations': 'specific anaerobic adaptations',
  'type-effort': 'short all-out exercise efforts',
  'type-lactic': 'the body will not generate a large amount of lactic acid',
  'type-improve': 'the duration of exercise should be short, the rest should be long, and the intensity must be high',
  'type-definition': 'the time required to travel from one location to another',
}
const PROMPTS: Record<string, string> = {
  'type-speed': 'Type the skill-related component that is the time required to travel from one location to another.',
  'type-measure': 'Which measurement is the example given for speed?',
  'type-atp-pc': 'If the exercise duration is less than 10 seconds, which system will the body use to supply energy?',
  'type-sprinting': 'Type the example of specific anaerobic training that brings about specific anaerobic adaptations.',
  'type-adaptations': 'What does specific anaerobic training such as sprinting bring about?',
  'type-effort': 'Anaerobic training of this kind involves which efforts?',
  'type-lactic': 'If the exercise duration is less than 10 seconds, what is true of lactic acid?',
  'type-improve': 'To improve the ATP-PC system, how should the work, rest, and intensity be set?',
  'type-definition': 'Which definition is speed?',
}
const quizIds = FASTER_QUIZ.map((step) => step.id).join(',')
assert(
  quizIds === 'type-speed,type-measure,type-atp-pc,type-sprinting,type-adaptations,type-effort,type-lactic,type-improve,type-definition',
  `quiz order is Q1–Q9, got ${quizIds}`,
)
for (const step of FASTER_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official stays locked, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!/accelerat|maximal velocity|maximum velocity/i.test(step.official), `${step.id} official is not acceleration or maximal velocity`)
  assert(
    !step.aliases.some((alias) => /^(acceleration|maximal velocity|maximum velocity)$/i.test(alias)),
    `${step.id} does not accept acceleration or maximal velocity`,
  )
  assert(!fasterTypeMatch(step, 'acceleration', 'confirm'), `${step.id} does not live-accept acceleration`)
  assert(!fasterTypeMatch(step, 'maximal velocity', 'confirm'), `${step.id} does not live-accept maximal velocity`)
}

const speed = typeStep('type-speed')
assert(speed.aliases.join('|') === 'speed', 'speed has no extra alias')
assert(fasterTypeMatch(speed, 'speed'), 'speed live-matches')
assert(fasterTypeReject(speed, 'acceleration')?.includes('later distinction'), 'acceleration reveals the later distinction')
assert(fasterTypeReject(speed, 'acceleration')?.includes('This blank is speed'), 'the acceleration reveal names this blank')
assert(fasterTypeReject(speed, 'agility')?.includes('direction changes'), 'agility reveals the speed-card definition')
assert(fasterTypeReject(speed, 'power')?.includes('shortest time'), 'power reveals the speed-card definition')
assert(fasterTypeReject(speed, 'reaction time')?.includes('stimulus'), 'reaction time reveals the speed-card definition')
assert(fasterTypeReject(speed, 'fitness')?.includes('speed'), 'fitness alone reveals the component name')
assert(fasterTypeReject(speed, 'skill-related fitness')?.includes('speed'), 'the set name is not this blank')
assert(fasterTypeReject(speed, 'speed') === null, 'the official name is not a reject')

const sprinting = typeStep('type-sprinting')
assert(sprinting.aliases.join('|') === 'sprinting|a sprint', 'sprinting accepts the short example, not the test')
assert(fasterTypeMatch(sprinting, 'sprinting'), 'sprinting live-matches')
assert(fasterTypeMatch(sprinting, 'a sprint'), 'a sprint live-matches')
assert(!fasterTypeMatch(sprinting, 'a 50 metre sprint', 'confirm'), 'the measurement example is not this blank')
assert(!fasterTypeMatch(sprinting, 'anaerobic training', 'confirm'), 'the kind of training is not this blank')
assert(!fasterTypeMatch(sprinting, 'speed', 'confirm'), 'speed is not sprinting')
assert(!fasterTypeMatch(sprinting, 'acceleration', 'confirm'), 'acceleration is not sprinting')
assert(fasterTypeReject(sprinting, 'a 50 metre sprint')?.includes('measurement example'), 'a 50 metre sprint reveals the difference')
assert(fasterTypeReject(sprinting, 'acceleration')?.includes('later distinction'), 'acceleration on the sprint blank stays a later distinction')
assert(fasterTypeReject(sprinting, 'acceleration')?.includes('This blank is sprinting'), 'the sprint blank names itself')
assert(fasterTypeReject(sprinting, 'a long-distance run')?.includes('aerobic'), 'a long-distance run reveals the aerobic example')
assert(fasterTypeReject(sprinting, 'maximal velocity')?.includes('later distinction'), 'maximal velocity is not typable')

const atp = typeStep('type-atp-pc')
assert(atp.official === 'the ATP-PC system', 'Q3 displayed official stays the ATP-PC system')
assert(quizAnswerMode(atp) === 'choice', 'Q3 is tap-only')
assert(
  atp.aliases.join('|') === 'the ATP-PC system|ATP-PC system|ATP-PC|ATP-PCr system|phosphocreatine system|creatine phosphate system',
  'phosphocreatine forms stay aliases only',
)
assert(!atp.choices?.includes('phosphocreatine system'), 'the choice list does not rename the official')

const LOCKED: Record<string, readonly string[]> = {
  'type-measure': ['a 50 metre sprint', 'a 400 or 800 metre run', 'a long-distance run'],
  'type-atp-pc': ['the ATP-PC system', 'the glycolytic system', 'the oxidative system'],
  'type-adaptations': [
    'specific anaerobic adaptations',
    'specific aerobic adaptations',
    'specific adaptations only in the energy systems, not in the muscle groups used',
  ],
  'type-effort': [
    'short all-out exercise efforts',
    'prolonged periods of sub-maximal exercise',
    'efforts longer than 30 seconds, such as a 400 or 800 metre run',
  ],
  'type-lactic': [
    'the body will not generate a large amount of lactic acid',
    'the body generates a large amount of lactic acid, as when the duration is longer than 30 seconds',
    'stores in muscle fibres last for many minutes without other systems',
  ],
  'type-improve': [
    'the duration of exercise should be short, the rest should be long, and the intensity must be high',
    'the duration of exercise should be long, the rest should be short, and the intensity must be low',
    'any duration is fine, because a 50 metre sprint is the official name of the component',
  ],
  'type-definition': [
    'the time required to travel from one location to another',
    'the time between receiving a command (stimulus) and initiating a corresponding action',
    'the ability to produce maximum force in the shortest time',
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
  const wrong = gradeTypeChoice(distractor, step.official, fasterTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
}

const learner = [
  joined,
  FASTER_SOURCES,
  'Getting faster',
  'speed and acceleration',
  ...FASTER_QUIZ.flatMap((step) => [
    step.prompt,
    step.hint,
    step.reveal,
    step.official,
    ...(step.choices ?? []),
    ...(step.rejects ?? []).flatMap((reject) => [reject.message, ...reject.aliases]),
    ...step.aliases,
  ]),
].join('\n')
for (const banned of ['HPHS', 'ILO-4', 'LT1', 'course outline', 'Lecture 2', 'Lecture 3']) {
  assert(!learner.toLowerCase().includes(banned.toLowerCase()), `learner copy does not say “${banned}”`)
}
for (const dose of ['1:3', '1:2', '1–2', '1-2 minutes', '60–85', '60-85', '60 to 85', 'heart rate']) {
  assert(!learner.toLowerCase().includes(dose.toLowerCase()), `this module withholds “${dose}”`)
}
assert(!/floorball|needs analysis|sports medicine australia|the bmj|\bACSM\b/i.test(learner), 'learner copy stays off the locked exclusions')

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('faster', 'learn')
const quizId = revisionId('faster', 'quiz')
revision = noteRevision(revision, learnId, 2, FASTER_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished Learn offers Continue')
revision = noteRevision(revision, learnId, FASTER_LEARN.length - 1, FASTER_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, FASTER_QUIZ.length, FASTER_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'demands-learn').label === 'Learn', 'a demands mark is unchanged')
assert(activityFace(revision, 'actions-learn').label === 'Learn', 'a Muscle actions mark is unchanged')

assert(
  mainSrc.includes("const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])"),
  'Learn and Quiz for this module stay on the shared book flag',
)
assert(mainSrc.includes("if (kind === 'faster') return 'Getting faster'"), 'the book mast names this lesson')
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
