/**
 * Sport performance topic 3: getting stronger and more powerful.
 * Book view, ten quiz items, power never typable, 1RM never a displayed official.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { ACTION_LEARN, ACTION_QUIZ } from '../src/data/muscleActions.ts'
import { DEMANDS_LEARN, DEMANDS_QUIZ, DEMANDS_SOURCES } from '../src/data/sportDemands.ts'
import { FASTER_LEARN, FASTER_QUIZ, FASTER_SOURCES } from '../src/data/sportFaster.ts'
import {
  STRONGER_CARD6_CLOSE,
  STRONGER_LEARN,
  STRONGER_QUIZ,
  STRONGER_SOURCES,
  strongerTypeMatch,
  strongerTypeReject,
  type StrongerTypeStep,
} from '../src/data/sportStronger.ts'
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

function typeStep(id: string): StrongerTypeStep {
  const step = STRONGER_QUIZ.find((item) => item.id === id)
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
const muscleAt = sportBlock.indexOf('id="btn-muscle-actions"')

assert(
  muscleAt > 0 && demandsAt > muscleAt && fasterAt > demandsAt && strongerAt > fasterAt,
  'Getting stronger is the third Sport performance row',
)
assert(performanceAt > 0 && strongerAt > performanceAt, 'the row sits in Sport performance')
assert(sportBlock.includes('>The demands of the sport<'), 'The demands of the sport title is unchanged')
assert(sportBlock.includes('what the game asks of the body'), 'the demands subtitle is unchanged')
assert(sportBlock.includes('>Getting faster<'), 'Getting faster title is unchanged')
assert(sportBlock.includes('speed and acceleration'), 'the faster subtitle is unchanged')
assert(sportBlock.includes('>Getting stronger and more powerful<'), 'menu title is Getting stronger and more powerful')
assert(sportBlock.includes('strength and power'), 'menu subtitle is strength and power')
assert(sportBlock.includes('>Muscle actions<'), 'Muscle actions title is unchanged')
assert(
  sportBlock.includes('lit muscle · joint motion with the muscle on the limb'),
  'Muscle actions subtitle is unchanged',
)
assert(
  sportBlock.includes('id="btn-sport-stronger-learn"') && sportBlock.includes('id="btn-sport-stronger-quiz"'),
  'the row has Learn and Quiz',
)
assert(
  mainSrc.includes("openCase('stronger', 'learn')") && mainSrc.includes("openCase('stronger', 'quiz')"),
  'Learn and Quiz open the stronger case',
)
assert(
  mainSrc.includes('data-revision="stronger-learn"') && mainSrc.includes('data-revision="stronger-quiz"'),
  'revision marks use the stronger ids',
)
assert(mainSrc.includes("caseKind === 'stronger'"), 'stronger is its own case kind')
assert(mainSrc.includes('showStronger'), 'the case has a QA hook')
assert(mainSrc.includes('STRONGER_SOURCES'), 'the sources line is wired into Learn')
assert(!rehabBlock.includes('btn-sport-stronger') && !rehabBlock.includes('Getting stronger'), 'the row is not in Rehab')
assert(rehabBlock.includes('>Injury prevention<') && rehabBlock.includes('>ACL rupture<'), 'Rehab rows stay')

const titles = [...sportBlock.matchAll(/<span class="mode-title">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  titles.slice(0, 4).join('|') === 'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful',
  `sport catalog order is movement, demands, faster, then this row, got ${titles.join('|')}`,
)
const subs = [...sportBlock.matchAll(/<span class="mode-sub">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  subs.slice(0, 4).join('|') ===
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power',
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
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('sportStronger'), `${file} stays untouched`)
}
assert(ACTION_LEARN.length === 9 && ACTION_QUIZ.length === 20, 'Muscle actions catalog length is unchanged')
assert(DEMANDS_LEARN.length === 7 && DEMANDS_QUIZ.length === 10, 'The demands of the sport catalog length is unchanged')
assert(DEMANDS_LEARN[0]?.title === 'What the game asks of the body', 'demands Learn still opens on the same card')
assert(FASTER_LEARN.length === 7 && FASTER_QUIZ.length === 9, 'Getting faster catalog length is unchanged')
assert(FASTER_LEARN[0]?.title === 'After the demand profile', 'Getting faster still opens on the same card')
assert(
  FASTER_SOURCES.startsWith('Sources: NSCA’s Essentials of Strength Training and Conditioning'),
  'the faster sources line is unchanged',
)
assert(
  DEMANDS_SOURCES.startsWith('Sources: ACSM’s Health-Related Physical Fitness Assessment Manual'),
  'the demands sources line is unchanged',
)

assert(STRONGER_LEARN.length === 7, `learn has seven cards, got ${STRONGER_LEARN.length}`)
const learnIds = STRONGER_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'after-faster,strength,mixed-and-contrast,power-measures,fibres,together,later',
  `learn order follows the brief, got ${learnIds}`,
)
assert(
  STRONGER_LEARN[0]?.title === 'After the demand profile, and after getting faster' &&
    STRONGER_LEARN[0].kicker === 'Sport · performance',
  'card 1 is the bridge',
)
assert(STRONGER_LEARN[4]?.id === 'fibres' && STRONGER_LEARN[4].title === 'Fast-twitch and slow-twitch fibres', 'card 5 stays the fibre card')
assert(
  STRONGER_LEARN[4]?.paragraphs.join(' ').includes('type IIx and type IIa') &&
    STRONGER_LEARN[4].paragraphs.join(' ').includes('identified as type I'),
  'card 5 keeps the lecture fibre names',
)
assert(!/IIb|type II b/i.test(STRONGER_LEARN[4]?.paragraphs.join(' ') ?? ''), 'card 5 does not import type IIb')
assert(STRONGER_LEARN[5]?.title === 'How to think about getting stronger and more powerful', 'card 6 is the synthesis page')
assert(STRONGER_LEARN[5]?.paragraphs.at(-1) === STRONGER_CARD6_CLOSE, 'card 6 closes on the locked qualitative paragraph')
assert(
  STRONGER_LEARN[5]?.paragraphs[1]?.includes('Anatomy of movement already teaches how named muscles produce joint motion'),
  'the muscle reminder stays in prose on card 6',
)
assert(
  STRONGER_LEARN.filter((card) => card.id !== 'together').every((card) => !/named muscles produce joint motion/i.test(card.paragraphs.join(' '))),
  'the muscle reminder sentence is on card 6',
)

const joined = STRONGER_LEARN.map((card) => `${card.kicker} ${card.title} ${card.paragraphs.join(' ')}`).join('\n')
const required = [
  'Every sport asks something different of the body',
  'Muscular strength is the maximal force that a muscle or muscle group is able to generate in one trial',
  'one-repetition maximum',
  'handgrip test',
  'both muscle strength and endurance',
  'powerlifting, not a marathon',
  'maximum force in the shortest time',
  'vertical jump',
  'standing long jump',
  'throwing an implement or hitting a ball',
  'ATP-PC system',
  'type IIx and type IIa',
  'primarily determined by heredity',
  'similar in the arms and the legs',
  'demanding enough, and then it has to progress',
  'lasting longer (endurance and energy systems, including work-to-rest guidance)',
]
for (const phrase of required) assert(joined.includes(phrase), `learn keeps “${phrase}”`)
assert(!/needs analysis/i.test(joined), 'Learn copy does not mention needs analysis')
assert(!/floorball|innebandy|unihockey/i.test(joined), 'Learn copy stays generic')
assert(!/rest pose|3d model|lighting a muscle/i.test(joined), 'Learn copy does not talk about the model')
assert(!/source-gap/i.test(joined), 'Learn copy does not say source-gap')
assert(!/\boverload\b|\bprogression\b|\breversibility\b/i.test(joined), 'Learn copy does not official the training-principle names')
assert(!/\bIIb\b/.test(joined), 'Learn copy does not display type IIb')

assert(
  STRONGER_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  `sources line is the locked sentence, got ${STRONGER_SOURCES}`,
)
assert(
  !/sports medicine australia|the bmj|clinical sports medicine|https?:|HPHS/i.test(STRONGER_SOURCES),
  'sources stay on the locked line',
)

assert(STRONGER_QUIZ.length === 10, `quiz is ten steps, got ${STRONGER_QUIZ.length}`)
assert(STRONGER_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(STRONGER_QUIZ.every((step) => !('focus' in step)), 'quiz steps do not carry a model focus')
const typeIds = ['type-strength', 'type-powerlifting']
const choiceIds = [
  'type-one-rep',
  'type-handgrip',
  'type-mixed',
  'type-power-define',
  'type-power-measures',
  'type-fibres',
  'type-heredity',
  'type-distribution',
]
assert(
  typeIds.every((id) => quizAnswerMode(typeStep(id)) === 'type'),
  'only muscular strength and powerlifting are type-it',
)
assert(
  choiceIds.every((id) => quizAnswerMode(typeStep(id)) === 'choice' && (typeStep(id).choices?.length ?? 0) === 3),
  'the other eight items are tap-only choices',
)

const OFFICIAL: Record<string, string> = {
  'type-strength': 'muscular strength',
  'type-powerlifting': 'powerlifting',
  'type-one-rep': 'one-repetition maximum',
  'type-handgrip': 'handgrip test',
  'type-mixed': 'both muscle strength and endurance',
  'type-power-define': 'maximum force in the shortest time',
  'type-power-measures': 'vertical jump, standing long jump, and throwing an implement or hitting a ball',
  'type-fibres': 'type I, type IIa, and type IIx',
  'type-heredity': 'heredity, but it can also be affected by training',
  'type-distribution': 'not identical in all the muscles of the body, but similar in the arms and the legs',
}
const PROMPTS: Record<string, string> = {
  'type-strength':
    'Type the health-related component that is the maximal force a muscle or muscle group is able to generate in one trial.',
  'type-powerlifting': 'Type the kind of exercise that focuses on muscular strength, as contrasted with a marathon.',
  'type-one-rep': 'Which measurement of muscular strength is named for a single repetition?',
  'type-handgrip': 'Which test is a common item for measuring the arm’s muscular strength?',
  'type-mixed': 'Chinning and push-ups include which qualities?',
  'type-power-define': 'Power is the ability to produce which of the following?',
  'type-power-measures': 'Which set is named as measurements of power?',
  'type-fibres': 'Which three human skeletal muscle fibre types are named in this lesson?',
  'type-heredity': 'The distribution of fast-twitch and slow-twitch muscle fibres is primarily determined by what?',
  'type-distribution': 'How is the percentage of slow and fast fibres described across the body’s muscles?',
}
const quizIds = STRONGER_QUIZ.map((step) => step.id).join(',')
assert(
  quizIds ===
    'type-strength,type-powerlifting,type-one-rep,type-handgrip,type-mixed,type-power-define,type-power-measures,type-fibres,type-heredity,type-distribution',
  `quiz order is Q1–Q10, got ${quizIds}`,
)
for (const step of STRONGER_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official stays locked, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!/\b1\s*RM\b/i.test(step.official), `${step.id} displayed official is not 1RM`)
  assert(step.official.trim().toLowerCase() !== 'power', `${step.id} official is not the typable name power`)
  assert(
    !step.aliases.some((alias) => alias.trim().toLowerCase() === 'power'),
    `${step.id} does not accept power`,
  )
  assert(!strongerTypeMatch(step, 'power', 'confirm'), `${step.id} does not confirm-accept power`)
  assert(!strongerTypeMatch(step, 'power', 'live'), `${step.id} does not live-accept power`)
  for (const choice of step.choices ?? []) {
    assert(!/\b1\s*RM\b/i.test(choice), `${step.id} choice does not display 1RM: ${choice}`)
    assert(!/\bIIb\b/.test(choice), `${step.id} choice does not display type IIb`)
  }
}

const strength = typeStep('type-strength')
assert(strength.aliases.join('|') === 'muscular strength|muscle strength|strength', 'Q1 accepts the three strength forms')
assert(strength.official === 'muscular strength', 'Q1 displayed official stays muscular strength')
assert(strongerTypeMatch(strength, 'muscular strength'), 'muscular strength live-matches')
assert(strongerTypeMatch(strength, 'muscle strength'), 'muscle strength live-matches')
assert(strongerTypeMatch(strength, 'strength'), 'bare strength live-matches')
assert(!strongerTypeMatch(strength, 'power', 'confirm'), 'power is not muscular strength')
assert(!strongerTypeMatch(strength, '1RM', 'confirm'), '1RM is not the Q1 official')
assert(!strongerTypeMatch(strength, 'one-repetition maximum', 'confirm'), 'the measurement is not the Q1 official')
assert(!strongerTypeMatch(strength, 'muscular endurance', 'confirm'), 'muscular endurance is not this blank')
assert(!strongerTypeMatch(strength, 'handgrip test', 'confirm'), 'handgrip test is not this blank')
assert(!strongerTypeMatch(strength, 'powerlifting', 'confirm'), 'powerlifting is not this blank')
assert(strongerTypeReject(strength, 'power')?.includes('shortest time'), 'power reveals the different quality')
assert(strongerTypeReject(strength, 'power')?.includes('This blank is muscular strength'), 'the power reveal names this blank')
assert(strongerTypeReject(strength, '1RM')?.includes('abbreviation'), '1RM reveals that it is an abbreviation')
assert(strongerTypeReject(strength, '1RM')?.includes('not the official name'), '1RM is not marked official')
assert(strongerTypeReject(strength, 'one-repetition maximum')?.includes('measurement'), 'one-repetition maximum reveals a measurement')
assert(strongerTypeReject(strength, 'handgrip test')?.includes('measurement'), 'handgrip test reveals a measurement')
assert(strongerTypeReject(strength, 'muscular endurance')?.includes('repeated contractions'), 'endurance reveals the contrast')
assert(strongerTypeReject(strength, 'strength') === null, 'the bare alias is not a reject')

const lifting = typeStep('type-powerlifting')
assert(lifting.aliases.join('|') === 'powerlifting|power lifting', 'powerlifting accepts the spaced form')
assert(strongerTypeMatch(lifting, 'powerlifting'), 'powerlifting live-matches')
assert(strongerTypeMatch(lifting, 'power lifting'), 'power lifting live-matches')
assert(!strongerTypeMatch(lifting, 'power', 'confirm'), 'power is not powerlifting')
assert(!strongerTypeMatch(lifting, '1RM', 'confirm'), '1RM is not powerlifting')
assert(!strongerTypeMatch(lifting, 'one-repetition maximum', 'confirm'), 'the measurement is not this blank')
assert(!strongerTypeMatch(lifting, 'marathon', 'confirm'), 'a marathon is not this blank')
assert(!strongerTypeMatch(lifting, 'weightlifting', 'confirm'), 'weightlifting is not this blank')
assert(strongerTypeReject(lifting, 'power', 'confirm')?.includes('This blank is powerlifting'), 'power on this blank names powerlifting')
assert(strongerTypeReject(lifting, 'power', 'live') === null, 'typing toward powerlifting does not reject the prefix power')
assert(strongerTypeReject(lifting, 'marathon')?.includes('endurance contrast'), 'a marathon reveals the contrast')
assert(strongerTypeReject(lifting, '1RM')?.includes('not the official name'), '1RM on the lift blank stays a measurement')
assert(strongerTypeReject(lifting, 'weightlifting')?.includes('powerlifting'), 'weightlifting reveals the official name')

const oneRep = typeStep('type-one-rep')
assert(oneRep.official === 'one-repetition maximum', 'Q3 displayed official stays one-repetition maximum')
assert(quizAnswerMode(oneRep) === 'choice', 'Q3 is tap-only, so 1RM is not typed')
assert(oneRep.aliases.includes('1RM'), '1RM stays an alias on the measurement item')
assert(!oneRep.choices?.some((choice) => /\b1\s*RM\b/i.test(choice)), 'the choice list does not display 1RM')

const LOCKED: Record<string, readonly string[]> = {
  'type-one-rep': ['one-repetition maximum', 'vertical jump', 'throwing an implement or hitting a ball'],
  'type-handgrip': ['handgrip test', 'vertical jump', 'standing long jump'],
  'type-mixed': ['both muscle strength and endurance', 'muscular strength only', 'power only'],
  'type-power-define': [
    'maximum force in the shortest time',
    'maximal force in one trial',
    'repeated muscular contractions against resistance',
  ],
  'type-power-measures': [
    'vertical jump, standing long jump, and throwing an implement or hitting a ball',
    'one-repetition maximum and handgrip test',
    'chinning and push-ups',
  ],
  'type-fibres': [
    'type I, type IIa, and type IIx',
    'a slow-twitch type only, with no fast-twitch subtypes',
    'fast-twitch types only, with no slow-twitch type',
  ],
  'type-heredity': [
    'heredity, but it can also be affected by training',
    'training only, with no role for heredity',
    'heredity only, with no effect from training',
  ],
  'type-distribution': [
    'not identical in all the muscles of the body, but similar in the arms and the legs',
    'identical in all the muscles of the body',
    'completely different in the arms and the legs, with no similarity',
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
  const wrong = gradeTypeChoice(distractor, step.official, strongerTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
}

const row = sportBlock.slice(sportBlock.indexOf('id="btn-sport-stronger"'))
const learner = [
  joined,
  STRONGER_SOURCES,
  row,
  'Getting stronger and more powerful',
  'strength and power',
  ...STRONGER_QUIZ.flatMap((step) => [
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
assert(
  !/floorball|needs analysis|source-gap|sports medicine australia|the bmj|clinical sports medicine/i.test(learner),
  'learner copy stays off the locked exclusions',
)
assert(!/\boverload\b|\bprogression\b|\breversibility\b/i.test(learner), 'principle names stay out of learner copy')
assert(!/\bIIb\b/.test(learner), 'type IIb stays out of learner copy')

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('stronger', 'learn')
const quizId = revisionId('stronger', 'quiz')
revision = noteRevision(revision, learnId, 2, STRONGER_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished Learn offers Continue')
revision = noteRevision(revision, learnId, STRONGER_LEARN.length - 1, STRONGER_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, STRONGER_QUIZ.length, STRONGER_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'faster-learn').label === 'Learn', 'a faster mark is unchanged')
assert(activityFace(revision, 'demands-learn').label === 'Learn', 'a demands mark is unchanged')
assert(activityFace(revision, 'actions-learn').label === 'Learn', 'a Muscle actions mark is unchanged')

assert(
  mainSrc.includes("const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])"),
  'Learn and Quiz for this module use the shared book flag',
)
assert(mainSrc.includes("if (kind === 'stronger') return 'Getting stronger and more powerful'"), 'the book mast names this lesson')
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
