/**
 * Lesson 2 injury prevention. Menu row, notes-locked copy, aliases, choices.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { MUSCLES } from '../src/data/muscles.ts'
import {
  PREVENTION_GLUTE_MESHES,
  PREVENTION_LEARN,
  PREVENTION_QUIZ,
  PREVENTION_SHOULDER_MESHES,
  PREVENTION_SOURCES,
  preventionTypeMatch,
  preventionTypeReject,
  type PreventionTypeStep,
} from '../src/data/injuryPrevention.ts'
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

function typeStep(id: string): PreventionTypeStep {
  const step = PREVENTION_QUIZ.find((item) => item.id === id)
  if (!step || step.kind !== 'type') throw new Error(`missing type step ${id}`)
  return step
}

const mainSrc = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
const preventionAt = mainSrc.indexOf('data-region="prevention"')
const ankleAt = mainSrc.indexOf('data-region="ankle-foot"')
const thighAt = mainSrc.indexOf('data-region="thigh"')
const preventionRow = mainSrc.indexOf('id="btn-prevention-case"')
const ankleRow = mainSrc.indexOf('id="btn-ankle-case"')
const highRow = mainSrc.indexOf('id="btn-high-ankle-case"')
const lisfrancRow = mainSrc.indexOf('id="btn-lisfranc-case"')
const achillesRow = mainSrc.indexOf('id="btn-achilles-case"')
const hamRow = mainSrc.indexOf('id="btn-hamstring-case"')

assert(preventionAt > 0 && ankleAt > preventionAt && thighAt > ankleAt, 'Prevention is the first Rehab group, before Ankle & foot and Thigh')
assert(preventionRow > preventionAt && preventionRow < ankleAt, 'the prevention row sits in the Prevention group')
assert(ankleRow > ankleAt && highRow > ankleRow && lisfrancRow > highRow && achillesRow > lisfrancRow && achillesRow < thighAt, 'existing Ankle & foot rows stay in order')
assert(hamRow > thighAt, 'the hamstring row stays in Thigh')
assert(!mainSrc.slice(ankleAt, thighAt).includes('btn-prevention-case'), 'the prevention row is not under Ankle & foot')
assert(!mainSrc.slice(thighAt).includes('id="btn-prevention-case"'), 'the prevention row is not under Thigh')
assert(mainSrc.includes('>Prevention<'), 'the group title is Prevention')
assert(mainSrc.includes('>Injury prevention<'), 'menu title is Injury prevention')
assert(mainSrc.includes('Lesson 2 · Toolkit #3'), 'menu subtitle names Lesson 2 and Toolkit #3')
assert(mainSrc.includes('id="btn-prevention-case-learn"') && mainSrc.includes('id="btn-prevention-case-quiz"'), 'Prevention has Learn and Quiz')
assert(mainSrc.includes("openCase('prevention', 'learn')") && mainSrc.includes("openCase('prevention', 'quiz')"), 'Learn and Quiz open the new case kind')
assert(mainSrc.includes('data-revision="prevention-learn"') && mainSrc.includes('data-revision="prevention-quiz"'), 'revision marks use the new ids')
assert(mainSrc.includes("state.caseKind = 'prevention'") || mainSrc.includes('caseKind === \'prevention\''), 'prevention is its own case kind')
assert(mainSrc.includes('showPrevention'), 'the case has a QA hook')
assert(!mainSrc.includes('btn-pcl'), 'this change does not start a PCL row')
assert(mainSrc.includes("sources.id = 'case-sources'"), 'Learn can show a sources line')

for (const file of ['ankleSprain.ts', 'highAnkleSprain.ts', 'lisfrancInjury.ts', 'achillesTendinopathy.ts', 'hamstringStrain.ts']) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('injuryPrevention') && !src.includes('Injury prevention'), `${file} stays untouched`)
}

assert(PREVENTION_LEARN.length === 7, `learn has seven cards, got ${PREVENTION_LEARN.length}`)
assert(PREVENTION_LEARN.every((card) => card.motion === false), 'every card stays still')
assert(PREVENTION_LEARN.every((card) => card.focus.cue === 'none'), 'no card plays a landing, pivot, or other cue')
assert(PREVENTION_LEARN[0]?.id === 'scenario' && PREVENTION_LEARN[0].title === 'Stopping injury before it happens', 'the module opens on the toolkit')
assert(PREVENTION_LEARN[0]?.kicker === 'Rehab · Prevention', 'the opening kicker is Rehab · Prevention')
assert(PREVENTION_LEARN[2]?.id === 'conditioning' && PREVENTION_LEARN[2].title === 'Strength and conditioning', 'card 3 is strength and conditioning')
const learnIds = PREVENTION_LEARN.map((card) => card.id).join(',')
assert(learnIds === 'scenario,warmup,conditioning,neuromuscular,listen,equipment,load', `learn order follows the brief, got ${learnIds}`)

const conditioning = PREVENTION_LEARN[2]!
assert(
  [...conditioning.focus.highlight].sort().join(',') === [...PREVENTION_GLUTE_MESHES].sort().join(','),
  'the conditioning card lights the packed glutes',
)
assert((conditioning.focus.quiet ?? []).length === PREVENTION_SHOULDER_MESHES.length, 'shoulders stay on the card, quieter')
assert(
  PREVENTION_LEARN.filter((card) => card.id !== 'conditioning').every((card) => card.focus.highlight.length === 0),
  'the other cards do not light a muscle',
)

const packed = new Set(MUSCLES.flatMap((muscle) => muscle.meshNames))
assert(PREVENTION_GLUTE_MESHES.length === 4 && PREVENTION_GLUTE_MESHES.every((name) => packed.has(name)), 'glute meshes are already packed')
assert(
  PREVENTION_SHOULDER_MESHES.length > 0 && PREVENTION_SHOULDER_MESHES.every((name) => packed.has(name)),
  'shoulder meshes are already packed',
)
assert(
  PREVENTION_GLUTE_MESHES.join(',') === 'glut_med_l,glut_med_r,glut_max_l,glut_max_r',
  'glutes are medius and maximus, both sides',
)

const joined = PREVENTION_LEARN.map((card) => `${card.title} ${card.paragraphs.join(' ')}`).join(' ')
assert(joined.includes('Toolkit #1 is the SOAP note, for the clinic'), 'SOAP is only located as the clinic toolkit')
assert(joined.includes('Toolkit #2 is the TOTAPS method, for the field'), 'TOTAPS is only located as the field toolkit')
assert(joined.includes('Toolkit #3 is Prevention'), 'this module is Toolkit #3')
assert(joined.includes('Stopping Crime Before It Happens'), 'the slide title is mentioned once')
assert(joined.includes('does not reteach SOAP or TOTAPS'), 'the module does not reteach the other toolkits')
assert(joined.includes('the most important job is prevention and safety'), 'the closing takeaway stays')
assert(joined.includes('foundational for prevention'), 'mechanism of injury stays foundational')
assert(joined.includes('proper warm-up and cool-down'), 'warm-up and cool-down stay paired')
assert(joined.includes('glutes for knees, and shoulders for stability'), 'strength and conditioning keeps the lecture emphasis')
assert(joined.includes('learning to land and pivot properly'), 'neuromuscular training keeps pivoting')
assert(joined.includes('rest is training'), 'listen to your body keeps the lecture gloss')
assert(joined.includes('good shoes, and protective gear'), 'equipment stays with the lecture pair')
assert(joined.includes('not a separate bullet on the Toolkit #3 slide'), 'load and recovery stay off the toolkit list')
assert(joined.includes('repetitive sub-maximal loading'), 'overuse stays the lecture definition')
assert(joined.includes('volume, intensity, frequency'), 'training load analysis keeps the three words')
assert(!/fifa|11\+|knäkontroll|knakontroll|nordic|clam shell|valgus|acute:chronic|atfl|orthotic/i.test(joined), 'the lesson does not invent a programme, a drill, or another case')
assert(!joined.toLowerCase().includes('these meshes'), 'the lesson does not talk about packing')
assert((joined.match(/Stopping Crime Before It Happens/g) ?? []).length === 1, 'the slide title is not the module name')

assert(PREVENTION_SOURCES.includes('Clinical Sports Medicine by Brukner & Khan'), 'sources name the book by title')
assert(PREVENTION_SOURCES.includes('Sports Medicine Australia'), 'sources name Sports Medicine Australia')
assert(PREVENTION_SOURCES.includes('The BMJ'), 'sources name The BMJ')
assert(!/https?:|chapter |trial|11\+/i.test(PREVENTION_SOURCES), 'sources are names only')
assert(mainSrc.includes('PREVENTION_SOURCES'), 'the sources line is wired into Learn')

assert(PREVENTION_QUIZ.length === 10, `quiz is ten steps, got ${PREVENTION_QUIZ.length}`)
assert(PREVENTION_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(
  PREVENTION_QUIZ.slice(0, 4).every((step) => !step.choices || step.choices.length === 0),
  'Q1–Q4 are type-it only',
)
assert(
  PREVENTION_QUIZ.slice(4).every((step) => quizAnswerMode(step) === 'choice' && (step.choices?.length ?? 0) === 3),
  'Q5–Q10 are tap-only choice questions',
)

const OFFICIAL: Record<string, string> = {
  'type-toolkit': 'injury prevention',
  'type-warmup': 'warm-up and cool-down',
  'type-conditioning': 'strength and conditioning',
  'type-neuromuscular': 'neuromuscular training',
  'type-emphasis': 'glutes for knees, shoulders for stability',
  'type-landing': 'learning to land and pivot properly',
  'type-rest': 'rest is training',
  'type-equipment': 'good shoes, protective gear',
  'type-load': 'volume, intensity, and frequency',
  'type-overuse': 'repetitive loading without sufficient recovery',
}
const PROMPTS: Record<string, string> = {
  'type-toolkit': 'Type the Lesson 2 toolkit this module is about.',
  'type-warmup': 'Type the first Toolkit #3 habit, the one that prepares for activity and finishes it.',
  'type-conditioning': 'Type the Toolkit #3 training that especially targets the glutes and the shoulders.',
  'type-neuromuscular': 'Type the Toolkit #3 training that teaches landing and pivoting.',
  'type-emphasis': 'What should strength and conditioning especially train, according to the lecture?',
  'type-landing': 'What does neuromuscular training teach the athlete?',
  'type-rest': 'What does the lecture say about rest?',
  'type-equipment': 'What does the lecture name as proper equipment?',
  'type-load': 'What does training load analysis focus on, in gradual-onset overuse cases?',
  'type-overuse': 'What is the overuse pattern the lecture describes?',
}
for (const step of PREVENTION_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official is the mid-length lecture wording, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!/^(S&C|NMT|ATFL|DF)$/i.test(step.official), `${step.id} does not display an abbreviation`)
  assert(preventionTypeMatch(step, step.official), `${step.id} live-matches its official`)
}

const toolkit = typeStep('type-toolkit')
assert(preventionTypeMatch(toolkit, 'prevention'), 'prevention is an alias')
assert(preventionTypeMatch(toolkit, 'toolkit #3'), 'toolkit #3 is an alias')
assert(preventionTypeMatch(toolkit, 'toolkit 3'), 'toolkit 3 is an alias')
assert(preventionTypeMatch(toolkit, 'toolkit three'), 'toolkit three is an alias')
assert(!preventionTypeMatch(toolkit, 'SOAP', 'confirm'), 'SOAP is not this toolkit')
assert(!preventionTypeMatch(toolkit, 'TOTAPS', 'confirm'), 'TOTAPS is not this toolkit')
assert(!preventionTypeMatch(toolkit, 'STOP', 'confirm'), 'STOP is not this toolkit')
assert(preventionTypeReject(toolkit, 'SOAP')?.includes('clinic note'), 'SOAP reveals the other tools')
assert(preventionTypeReject(toolkit, 'TOTAPS')?.includes('pitch-side'), 'TOTAPS reveals the other tools')
assert(preventionTypeReject(toolkit, 'STOP')?.includes('on-field safety'), 'STOP reveals the other tools')
assert(preventionTypeReject(toolkit, 'injury prevention') === null, 'the official name is not a reject')

const warmup = typeStep('type-warmup')
assert(preventionTypeMatch(warmup, 'warmup and cooldown'), 'warmup and cooldown live-matches')
assert(preventionTypeMatch(warmup, 'warm up and cool down'), 'the spaced pair live-matches')
assert(preventionTypeMatch(warmup, 'proper warm-up and cool-down'), 'the lecture bullet live-matches')
assert(preventionTypeMatch(warmup, 'proper warm-up / cool-down'), 'the slash form live-matches')
assert(!preventionTypeMatch(warmup, 'warm-up', 'confirm'), 'warm-up alone is not enough')
assert(!preventionTypeMatch(warmup, 'cool-down', 'confirm'), 'cool-down alone is not enough')
assert(preventionTypeReject(warmup, 'warm-up', 'confirm')?.includes('pairs'), 'warm-up alone reveals the pair')
assert(preventionTypeReject(warmup, 'warm-up', 'live') === null, 'typing warm-up does not flash wrong before cool-down')
assert(preventionTypeReject(warmup, 'cool-down')?.includes('pairs'), 'cool-down alone reveals the pair')

const conditioningStep = typeStep('type-conditioning')
assert(preventionTypeMatch(conditioningStep, 'strength & conditioning'), 'the ampersand form live-matches')
assert(preventionTypeMatch(conditioningStep, 'strength/conditioning'), 'the slash form live-matches')
assert(preventionTypeMatch(conditioningStep, 'S&C', 'confirm'), 'S&C is an alias only')
assert(conditioningStep.official !== 'S&C', 'S&C is not the official display')

const neuromuscular = typeStep('type-neuromuscular')
assert(preventionTypeMatch(neuromuscular, 'neuromuscular', 'confirm'), 'neuromuscular confirms')
assert(!preventionTypeMatch(neuromuscular, 'neuromuscular'), 'neuromuscular waits, because the official continues')
assert(preventionTypeMatch(neuromuscular, 'NMT', 'confirm'), 'NMT is an alias only')
assert(neuromuscular.official !== 'NMT', 'NMT is not the official display')

const LOCKED: Record<string, readonly string[]> = {
  'type-emphasis': [
    'glutes for knees, shoulders for stability',
    'learning to land and pivot properly',
    'good shoes, protective gear',
  ],
  'type-landing': [
    'learning to land and pivot properly',
    'glutes for knees, shoulders for stability',
    'warm-up and cool-down',
  ],
  'type-rest': ['rest is training', 'warm-up and cool-down', 'good shoes, protective gear'],
  'type-equipment': ['good shoes, protective gear', 'warm-up and cool-down', 'volume, intensity, and frequency'],
  'type-load': [
    'volume, intensity, and frequency',
    'learning to land and pivot properly',
    'listen to your body, rest is training',
  ],
  'type-overuse': [
    'repetitive loading without sufficient recovery',
    'a single high-force event with immediate symptoms',
    'force applied only at the injury site',
  ],
}
for (const [id, choices] of Object.entries(LOCKED)) {
  const step = typeStep(id)
  assert(
    !!step.choices && step.choices.length === choices.length && step.choices.every((choice, index) => choice === choices[index]),
    `${id} uses the locked list, got ${(step.choices ?? []).join(' | ')}`,
  )
  assert(quizAnswerMode(step) === 'choice', `${id} is tap-only`)
  const official = gradeTypeChoice(step.official, step.official, null)
  assert(official.ok === true && official.ok && official.fill === step.official, `${id} official tap succeeds`)
  const distractor = choices.find((choice) => choice !== step.official)!
  const wrong = gradeTypeChoice(distractor, step.official, preventionTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
  assert(!preventionTypeMatch(step, distractor, 'confirm'), `${id} does not accept the distractor as typed`)
}
const load = typeStep('type-load')
assert(!load.choices?.some((choice) => /biomechanic|equipment/i.test(choice)), 'Q9 does not use biomechanics or equipment as a distractor')
assert(load.reveal.includes('biomechanics and equipment'), 'the Q9 reveal still teaches the rest of the sentence')

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('prevention', 'learn')
const quizId = revisionId('prevention', 'quiz')
revision = noteRevision(revision, learnId, 2, PREVENTION_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished Prevention Learn offers Continue')
revision = noteRevision(revision, learnId, PREVENTION_LEARN.length - 1, PREVENTION_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, PREVENTION_QUIZ.length, PREVENTION_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'ankle-learn').label === 'Learn', 'an ankle mark is unchanged')

console.log(`${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
