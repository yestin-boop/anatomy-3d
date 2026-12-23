/**
 * Sport performance topic 1: the demands of the sport.
 * Menu groups, notes-locked copy, type-it versus tap-only choices.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { ACTION_LEARN, ACTION_QUIZ } from '../src/data/muscleActions.ts'
import {
  DEMANDS_LEARN,
  DEMANDS_QUIZ,
  DEMANDS_SOURCES,
  demandsTypeMatch,
  demandsTypeReject,
  type DemandsTypeStep,
} from '../src/data/sportDemands.ts'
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

function typeStep(id: string): DemandsTypeStep {
  const step = DEMANDS_QUIZ.find((item) => item.id === id)
  if (!step || step.kind !== 'type') throw new Error(`missing type step ${id}`)
  return step
}

const mainSrc = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
const sportBlock = mainSrc.slice(mainSrc.indexOf('id="sport-section"'), mainSrc.indexOf('id="rehab-section"'))
const rehabBlock = mainSrc.slice(mainSrc.indexOf('id="rehab-section"'), mainSrc.indexOf('id="drill-pane"'))
const movementAt = sportBlock.indexOf('data-region="anatomy-of-movement"')
const performanceAt = sportBlock.indexOf('data-region="sport-performance"')
const muscleAt = sportBlock.indexOf('id="btn-muscle-actions"')
const demandsAt = sportBlock.indexOf('id="btn-sport-demands"')

assert(movementAt > 0 && performanceAt > movementAt, 'Anatomy of movement is the first Sport group')
assert(muscleAt > movementAt && muscleAt < performanceAt, 'Muscle actions stays inside Anatomy of movement')
assert(demandsAt > performanceAt, 'the demands row sits in Sport performance')
assert(sportBlock.includes('>Anatomy of movement<') && sportBlock.includes('>Sport performance<'), 'both Sport group labels are present')
assert(sportBlock.includes('>Muscle actions<'), 'Muscle actions title is unchanged')
assert(
  sportBlock.includes('lit muscle · joint motion with the muscle on the limb'),
  'Muscle actions subtitle is unchanged',
)
assert(sportBlock.includes('>The demands of the sport<'), 'menu title is The demands of the sport')
assert(sportBlock.includes('what the game asks of the body'), 'menu subtitle is what the game asks of the body')
assert(
  sportBlock.includes('id="btn-sport-demands-learn"') && sportBlock.includes('id="btn-sport-demands-quiz"'),
  'the row has Learn and Quiz',
)
assert(
  mainSrc.includes("openCase('demands', 'learn')") && mainSrc.includes("openCase('demands', 'quiz')"),
  'Learn and Quiz open the demands case',
)
assert(
  mainSrc.includes('data-revision="demands-learn"') && mainSrc.includes('data-revision="demands-quiz"'),
  'revision marks use the demands ids',
)
assert(mainSrc.includes("state.caseKind = 'demands'") || mainSrc.includes("caseKind === 'demands'"), 'demands is its own case kind')
assert(mainSrc.includes('showDemands'), 'the case has a QA hook')
assert(mainSrc.includes('DEMANDS_SOURCES'), 'the sources line is wired into Learn')
assert(!rehabBlock.includes('btn-sport-demands'), 'the demands row is not in Rehab')
assert(!rehabBlock.includes('sport-performance') && !rehabBlock.includes('anatomy-of-movement'), 'Sport groups are not Rehab groups')
assert(rehabBlock.includes('data-region="prevention"') && rehabBlock.includes('>Injury prevention<'), 'Injury prevention stays in Prevention')
assert(rehabBlock.includes('data-region="ankle-foot"') && rehabBlock.includes('>Lateral ankle sprain<'), 'the ankle row stays')
assert(rehabBlock.includes('>High ankle sprain<') && rehabBlock.includes('>Lisfranc injury<'), 'high ankle and Lisfranc stay')
assert(rehabBlock.includes('>Achilles tendinopathy<'), 'Achilles stays')
assert(rehabBlock.includes('data-region="thigh"') && rehabBlock.includes('>Grade II hamstring strain<'), 'the hamstring row stays in Thigh')
assert(rehabBlock.includes('data-region="knee"') && rehabBlock.includes('>ACL rupture<'), 'ACL stays in Knee')
const rehabRegions = [...rehabBlock.matchAll(/data-region="([^"]+)"/g)].map((match) => match[1])
assert(
  rehabRegions.join('|') === 'prevention|ankle-foot|thigh|special-tests|knee',
  `Rehab groups are unchanged, got ${rehabRegions.join('|')}`,
)

const menuHeadings = [...mainSrc.slice(mainSrc.indexOf('id="menu-overlay"'), mainSrc.indexOf('id="view-panel"')).matchAll(/<h2>([^<]+)<\/h2>/g)].map(
  (match) => match[1],
)
assert(
  menuHeadings.join('|') === 'Explore|Sport|Rehab|Subject|Mode|Quick filters|Per session',
  `start menu keeps four lesson subjects, got ${menuHeadings.join('|')}`,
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
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('sportDemands') && !src.includes('The demands of the sport'), `${file} stays untouched`)
}
assert(ACTION_LEARN.length === 9 && ACTION_LEARN[0]?.title === 'Muscles pull on bones', 'Muscle actions Learn still opens on the same card')
assert(
  ACTION_QUIZ.length === 20 && ACTION_QUIZ[0]?.id === 'type-glut-med' && ACTION_QUIZ[ACTION_QUIZ.length - 1]?.id === 'tap-vastus-med',
  `Muscle actions quiz stays the same list, got ${ACTION_QUIZ.length} ending ${ACTION_QUIZ[ACTION_QUIZ.length - 1]?.id}`,
)

assert(DEMANDS_LEARN.length === 7, `learn has seven cards, got ${DEMANDS_LEARN.length}`)
assert(DEMANDS_LEARN[0]?.id === 'scenario' && DEMANDS_LEARN[0].title === 'What the game asks of the body', 'card 1 names the demand')
assert(DEMANDS_LEARN[0]?.kicker === 'Sport · performance', 'card 1 kicker is Sport · performance')
assert(
  DEMANDS_LEARN[5]?.id === 'together' && DEMANDS_LEARN[5].title === 'How to read a sport',
  'card 6 is the synthesis page',
)
const learnIds = DEMANDS_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'scenario,health,skill,energy,specificity,together,later',
  `learn order follows the brief, got ${learnIds}`,
)

const joined = DEMANDS_LEARN.map((card) => `${card.kicker} ${card.title} ${card.paragraphs.join(' ')}`).join('\n')
const required = [
  'Every sport asks something different of the body',
  'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
  'Neuromuscular relaxation is sometimes listed in parentheses',
  'Maximal oxygen uptake',
  'millilitres per kilogram per minute',
  'maximal force that a muscle or muscle group is able to generate in one trial',
  'repeated muscular contractions against resistance',
  'range of motion of a joint or group of joints',
  'fat, bones, muscles and water',
  'skill-related fitness',
  'sports-related physical fitness',
  'speed, coordination, reaction time, agility, balance, and power',
  'force divided by time',
  'ATP-PC system',
  '3 to 15 seconds',
  '400 or 800 metre run',
  'phosphocreatine',
  'creatine phosphate',
  'glycolytic system',
  'oxidative system',
  'only carbohydrates can be metabolized for energy without oxygen',
  'progression, overload, reversibility, tedium or variance, and individual differences',
  'specific to the sport concerned',
  'Specific exercise elicits specific adaptations leading to specific training effects',
  'not a periodization calendar',
  'identify three things',
  'not a score of how demanding the game is',
  'getting faster (speed and acceleration)',
  'changing direction (agility and movement quality)',
  'recovering well (rest, load, staying ready)',
]
for (const phrase of required) assert(joined.includes(phrase), `learn keeps “${phrase}”`)
assert(!/needs analysis/i.test(joined), 'Learn copy does not mention needs analysis')
assert(!/floorball|innebandy|unihockey/i.test(joined), 'Learn copy stays generic')
assert(!/sports medicine australia|the bmj/i.test(joined), 'Learn copy does not add the prevention sources')
assert(!/phosphocreatine system/i.test(joined), 'ATP-PC is not renamed in Learn copy')
assert(!/\bVO2max\b|\b1RM\b|\bBMI\b/.test(joined), 'Learn copy does not display those abbreviations')
assert(!/\d+\s*%|percent/.test(joined), 'Learn copy does not invent a percentage')
assert(!/work:rest|60–85|60-85/.test(joined), 'training doses stay out of this module')
assert(!/SOAP|TOTAPS|Toolkit #3|plantarflexion|abduction/.test(joined), 'Learn copy does not reteach other modules')
assert(!/rest pose|3d model|lighting a muscle/i.test(joined), 'card 6 does not talk about the model')

assert(
  DEMANDS_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  `sources line is the locked sentence, got ${DEMANDS_SOURCES}`,
)
assert(!/sports medicine australia|the bmj|https?:|floorball/i.test(DEMANDS_SOURCES), 'sources stay on the locked line')

assert(DEMANDS_QUIZ.length === 10, `quiz is ten steps, got ${DEMANDS_QUIZ.length}`)
assert(DEMANDS_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(
  DEMANDS_QUIZ.slice(0, 4).every((step) => !step.choices || step.choices.length === 0),
  'Q1–Q4 are type-it only',
)
assert(
  DEMANDS_QUIZ.slice(4).every((step) => quizAnswerMode(step) === 'choice' && (step.choices?.length ?? 0) === 3),
  'Q5–Q10 are tap-only choice questions',
)
assert(DEMANDS_QUIZ.every((step) => !('focus' in step)), 'quiz steps do not carry a model focus')

const OFFICIAL: Record<string, string> = {
  'type-specificity': 'specificity',
  'type-skill': 'skill-related fitness',
  'type-agility': 'agility',
  'type-power': 'power',
  'type-health': 'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
  'type-skill-set': 'speed, power, agility, balance, coordination, and reaction time',
  'type-atp-duration': '3 to 15 seconds',
  'type-oxidative': 'the oxidative system',
  'type-identify': 'the fitness components, the major muscles and joints required',
  'type-anaerobic-example': 'a 400 or 800 metre run',
}
const PROMPTS: Record<string, string> = {
  'type-specificity': 'Type the training principle that says training must be specific to the sport concerned.',
  'type-skill': 'Type the name for the fitness that conditions the body or specific muscles to improve a skill.',
  'type-agility':
    'Type the skill-related component that is the ability to perform quick starts, sudden stops, and direction changes with accuracy.',
  'type-power': 'Type the skill-related component defined as the ability to produce maximum force in the shortest time.',
  'type-health': 'Which set is health-related physical fitness?',
  'type-skill-set': 'Which set is skill-related fitness?',
  'type-atp-duration':
    'For how long can the ATP-PC system sustain the muscles’ energy needs during all-out exercise?',
  'type-oxidative': 'Which energy system is the long-term, oxygen-dependent system?',
  'type-identify': 'What should an athlete identify for a particular activity?',
  'type-anaerobic-example':
    'Which effort is a typical example when anaerobic activity lasts longer than 30 seconds?',
}
for (const step of DEMANDS_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official is the mid-length lecture wording, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!/^(VO2max|1RM|ATP|CP|PC|HR|BMI|PNF)$/i.test(step.official), `${step.id} does not display an abbreviation`)
  assert(demandsTypeMatch(step, step.official), `${step.id} live-matches its official`)
  assert(!DEMANDS_QUIZ.some((other) => other.official === 'ATP-PC system' || other.official === 'the ATP-PC system'), 'ATP-PC is not a typable official')
}

const specificity = typeStep('type-specificity')
assert(
  specificity.aliases.join('|') === 'specificity|principle of specificity|the principle of specificity',
  'Q1 accepts only the three locked forms',
)
assert(demandsTypeMatch(specificity, 'principle of specificity'), 'principle of specificity live-matches')
assert(demandsTypeMatch(specificity, 'the principle of specificity'), 'the principle of specificity live-matches')
assert(!demandsTypeMatch(specificity, 'specific training', 'confirm'), 'specific training is not accepted')
assert(!demandsTypeMatch(specificity, 'training', 'confirm'), 'training alone is not accepted')
assert(demandsTypeReject(specificity, 'specific training')?.includes('specificity'), 'specific training reveals the principle name')
assert(demandsTypeReject(specificity, 'training')?.includes('specificity'), 'training alone reveals the principle name')
assert(
  demandsTypeReject(specificity, 'overload') ===
    'That is another training principle on the same list. This blank is specificity.',
  'overload stays another principle, without a course name',
)
assert(
  demandsTypeReject(specificity, 'progression') ===
    'That is another training principle on the same list. This blank is specificity.',
  'progression stays another principle',
)
assert(
  demandsTypeReject(specificity, 'reversibility') ===
    'That is another training principle on the same list. This blank is specificity.',
  'reversibility stays another principle',
)
assert(demandsTypeReject(specificity, 'needs analysis') === 'That is not the official name.', 'needs analysis is not an official name')
assert(specificity.hint === 'It is the first training principle, and it is not only about energy systems.', 'Q1 hint drops the course list')
assert(demandsTypeReject(specificity, 'specificity') === null, 'the official name is not a reject')

const skill = typeStep('type-skill')
assert(demandsTypeMatch(skill, 'skill-related fitness'), 'skill-related fitness live-matches')
assert(demandsTypeMatch(skill, 'skill related fitness'), 'the spaced skill name live-matches')
assert(demandsTypeMatch(skill, 'sport-related fitness'), 'sport-related fitness live-matches')
assert(demandsTypeMatch(skill, 'sports-related physical fitness'), 'sports-related physical fitness live-matches')
assert(demandsTypeMatch(skill, 'sports-related fitness'), 'sports-related fitness live-matches')
assert(demandsTypeMatch(skill, 'sport related fitness'), 'the spaced sport-related form live-matches')
assert(!demandsTypeMatch(skill, 'fitness', 'confirm'), 'fitness alone is not enough')
assert(!demandsTypeMatch(skill, 'health-related fitness', 'confirm'), 'health-related fitness is the other set')
assert(demandsTypeReject(skill, 'health-related fitness')?.includes('skill-related'), 'health-related reveals the split')
assert(demandsTypeReject(skill, 'fitness')?.includes('skill-related'), 'fitness alone reveals the split')
assert(skill.official === 'skill-related fitness', 'the displayed official stays skill-related fitness')

const agility = typeStep('type-agility')
assert(agility.aliases.join('|') === 'agility', 'agility has no extra alias')
assert(!demandsTypeMatch(agility, 'speed', 'confirm'), 'speed is not agility')
assert(demandsTypeReject(agility, 'speed')?.includes('agility'), 'speed reveals that this blank is agility')
assert(demandsTypeReject(agility, 'power')?.includes('shortest time'), 'power reveals its own definition')
assert(demandsTypeReject(agility, 'balance')?.includes('stability'), 'balance reveals its own definition')
assert(demandsTypeReject(agility, 'coordination')?.includes('different body parts'), 'coordination reveals its own definition')
assert(demandsTypeReject(agility, 'reaction time')?.includes('stimulus') || demandsTypeReject(agility, 'reaction time')?.includes('command'), 'reaction time reveals its own definition')

const power = typeStep('type-power')
assert(demandsTypeMatch(power, 'power'), 'power live-matches')
assert(demandsTypeMatch(power, 'muscular power'), 'muscular power live-matches')
assert(!demandsTypeMatch(power, 'strength', 'confirm'), 'strength is not power')
assert(!demandsTypeMatch(power, 'muscular strength', 'confirm'), 'muscular strength is not power')
assert(!demandsTypeMatch(power, 'speed', 'confirm'), 'speed alone is not power')
assert(demandsTypeReject(power, 'strength')?.includes('shortest time'), 'strength reveals the power contrast')
assert(demandsTypeReject(power, 'speed')?.includes('power'), 'speed reveals that this blank is power')

const LOCKED: Record<string, readonly string[]> = {
  'type-health': [
    'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
    'speed, power, agility, balance, coordination, and reaction time',
    'specificity, progression, overload, and reversibility',
  ],
  'type-skill-set': [
    'speed, power, agility, balance, coordination, and reaction time',
    'cardiorespiratory endurance, muscular strength, muscular endurance, flexibility, and body composition',
    'the ATP-PC, glycolytic, and oxidative systems',
  ],
  'type-atp-duration': [
    '3 to 15 seconds',
    'longer than 30 seconds, as in a 400 or 800 metre run',
    'a prolonged sub-maximal effort, such as a marathon',
  ],
  'type-oxidative': ['the oxidative system', 'the ATP-PC system', 'the glycolytic system'],
  'type-identify': [
    'the fitness components, the major muscles and joints required',
    'only the ATP-PC system',
    'a single programme that every teammate follows the same way',
  ],
  'type-anaerobic-example': ['a 400 or 800 metre run', 'an all-out effort of less than 10 seconds', 'a marathon'],
}
for (const [id, choices] of Object.entries(LOCKED)) {
  const step = typeStep(id)
  assert(
    !!step.choices && step.choices.length === choices.length && step.choices.every((choice, index) => choice === choices[index]),
    `${id} uses the locked list, got ${(step.choices ?? []).join(' | ')}`,
  )
  assert(quizAnswerMode(step) === 'choice', `${id} is tap-only`)
  const official = gradeTypeChoice(step.official, step.official, null)
  assert(official.ok === true && official.fill === step.official, `${id} official tap succeeds`)
  const distractor = choices.find((choice) => choice !== step.official)!
  const wrong = gradeTypeChoice(distractor, step.official, demandsTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
  assert(!demandsTypeMatch(step, distractor, 'confirm'), `${id} does not accept the distractor as typed`)
}

const oxidative = typeStep('type-oxidative')
assert(oxidative.official === 'the oxidative system', 'Q8 official is the oxidative system')
assert(!oxidative.aliases.some((alias) => /atp-pc/i.test(alias)), 'Q8 does not accept ATP-PC as the official')

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('demands', 'learn')
const quizId = revisionId('demands', 'quiz')
revision = noteRevision(revision, learnId, 2, DEMANDS_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished demands Learn offers Continue')
revision = noteRevision(revision, learnId, DEMANDS_LEARN.length - 1, DEMANDS_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, DEMANDS_QUIZ.length, DEMANDS_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'actions-learn').label === 'Learn', 'a Muscle actions mark is unchanged')
assert(activityFace(revision, 'ankle-learn').label === 'Learn', 'a Rehab mark is unchanged')

const learner = [
  joined,
  DEMANDS_SOURCES,
  ...DEMANDS_QUIZ.flatMap((step) => [
    step.prompt,
    step.hint,
    step.reveal,
    step.official,
    ...(step.choices ?? []),
    ...(step.rejects ?? []).flatMap((reject) => [reject.message, ...reject.aliases]),
  ]),
].join('\n')
for (const banned of ['HPHS', 'ILO-4', 'LT1', 'course outline', 'Lecture 2', 'Lecture 3', 'the lecture', 'lecture']) {
  assert(!learner.toLowerCase().includes(banned.toLowerCase()), `learner copy does not say “${banned}”`)
}
assert(typeStep('type-agility').hint === 'The definition names starts, stops, and direction changes, with accuracy.', 'Q3 hint drops the lecture')
assert(typeStep('type-power').hint === 'It is force divided by time.', 'Q4 hint says force divided by time')
assert(typeStep('type-health').hint === 'There are five official components on this list.', 'Q5 hint drops the revision list')
assert(typeStep('type-oxidative').hint === 'This system is also called aerobic.', 'Q8 hint drops the lecture')
assert(
  typeStep('type-identify').hint === 'Name the fitness components, then two anatomical things to identify.',
  'Q9 hint names the two anatomical things',
)
assert(typeStep('type-anaerobic-example').hint === 'Two middle-distance track events are named together.', 'Q10 hint drops the lecture')
assert(!/lecture|on the same slide/i.test(typeStep('type-atp-duration').reveal), 'Q7 reveal drops the lecture example')
assert(!/lecture|on the same slide/i.test(typeStep('type-anaerobic-example').reveal), 'Q10 reveal drops the lecture')
assert(
  mainSrc.includes("const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])"),
  'the book flag stays reusable, and this lesson stays on it',
)
assert(
  /if \(book\) \{\s*if \(scene\.isStudyCase\(\)\) scene\.exitStudyCase\(\)/.test(mainSrc) &&
    /await scene\.enterStudyCase\(\)/.test(mainSrc),
  'a book case exits any study pose and does not start the model itself',
)
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
assert(css.includes('html.book-read .stage'), 'book view hides the stage')
assert(css.includes('max-width: 40rem'), 'the reading column stays within 40rem')
assert(css.includes('html.book-read .target-word .tw-mark.tw-caret::after'), 'book type-it keeps a leading caret')
assert(!css.includes('page-curl') && !css.includes('drop-cap'), 'the book view is typography, not a prop')

console.log(`${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
