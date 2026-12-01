/**
 * Sport performance topic 5: changing direction.
 * Book view, seven quiz items, type-it only for balance and coordination.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { ACTION_LEARN, ACTION_QUIZ } from '../src/data/muscleActions.ts'
import { DEMANDS_LEARN, DEMANDS_QUIZ, DEMANDS_SOURCES } from '../src/data/sportDemands.ts'
import { FASTER_LEARN, FASTER_QUIZ, FASTER_SOURCES } from '../src/data/sportFaster.ts'
import { STRONGER_LEARN, STRONGER_QUIZ, STRONGER_SOURCES } from '../src/data/sportStronger.ts'
import { LASTING_LEARN, LASTING_QUIZ, LASTING_SOURCES } from '../src/data/sportLasting.ts'
import {
  CHANGING_LEARN,
  CHANGING_QUIZ,
  CHANGING_SOURCES,
  changingTypeMatch,
  changingTypeReject,
  type ChangingTypeStep,
} from '../src/data/sportChanging.ts'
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

function typeStep(id: string): ChangingTypeStep {
  const step = CHANGING_QUIZ.find((item) => item.id === id)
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
const muscleAt = sportBlock.indexOf('id="btn-muscle-actions"')

assert(
  muscleAt > 0 &&
    demandsAt > muscleAt &&
    fasterAt > demandsAt &&
    strongerAt > fasterAt &&
    lastingAt > strongerAt &&
    changingAt > lastingAt,
  'Changing direction is the fifth Sport performance row',
)
assert(performanceAt > 0 && changingAt > performanceAt, 'the row sits in Sport performance')
assert(sportBlock.includes('>The demands of the sport<'), 'The demands of the sport title is unchanged')
assert(sportBlock.includes('what the game asks of the body'), 'the demands subtitle is unchanged')
assert(sportBlock.includes('>Getting faster<'), 'Getting faster title is unchanged')
assert(sportBlock.includes('speed and acceleration'), 'the faster subtitle is unchanged')
assert(sportBlock.includes('>Getting stronger and more powerful<'), 'Getting stronger title is unchanged')
assert(sportBlock.includes('strength and power'), 'the stronger subtitle is unchanged')
assert(sportBlock.includes('>Lasting longer<'), 'Lasting longer title is unchanged')
assert(sportBlock.includes('endurance and energy systems'), 'the lasting subtitle is unchanged')
assert(sportBlock.includes('>Changing direction<'), 'menu title is Changing direction')
assert(sportBlock.includes('agility and movement quality'), 'menu subtitle is agility and movement quality')
assert(!sportBlock.includes('agility, balance, and coordination'), 'the subtitle is not tightened')
assert(sportBlock.includes('>Muscle actions<'), 'Muscle actions title is unchanged')
assert(
  sportBlock.includes('lit muscle · joint motion with the muscle on the limb'),
  'Muscle actions subtitle is unchanged',
)
assert(
  sportBlock.includes('id="btn-sport-changing-learn"') && sportBlock.includes('id="btn-sport-changing-quiz"'),
  'the row has Learn and Quiz',
)
assert(
  mainSrc.includes("openCase('changing', 'learn')") && mainSrc.includes("openCase('changing', 'quiz')"),
  'Learn and Quiz open the changing case',
)
assert(
  mainSrc.includes('data-revision="changing-learn"') && mainSrc.includes('data-revision="changing-quiz"'),
  'revision marks use the changing ids',
)
assert(mainSrc.includes("caseKind === 'changing'"), 'changing is its own case kind')
assert(mainSrc.includes('showChanging'), 'the case has a QA hook')
assert(mainSrc.includes('CHANGING_SOURCES'), 'the sources line is wired into Learn')
assert(!rehabBlock.includes('btn-sport-changing') && !rehabBlock.includes('Changing direction'), 'the row is not in Rehab')
assert(rehabBlock.includes('>Injury prevention<') && rehabBlock.includes('>ACL rupture<'), 'Rehab rows stay')

const titles = [...sportBlock.matchAll(/<span class="mode-title">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  titles.slice(0, 6).join('|') ===
    'Muscle actions|The demands of the sport|Getting faster|Getting stronger and more powerful|Lasting longer|Changing direction',
  `sport catalog order keeps Changing direction fifth, got ${titles.join('|')}`,
)
const subs = [...sportBlock.matchAll(/<span class="mode-sub">([^<]+)<\/span>/g)].map((match) => match[1])
assert(
  subs.slice(0, 6).join('|') ===
    'lit muscle · joint motion with the muscle on the limb|what the game asks of the body|speed and acceleration|strength and power|endurance and energy systems|agility and movement quality',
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
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('sportChanging') && !src.includes('Changing direction'), `${file} stays untouched`)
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
assert(
  LASTING_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning. Title only.',
  'the lasting sources line is unchanged',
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

assert(CHANGING_LEARN.length === 7, `learn has seven cards, got ${CHANGING_LEARN.length}`)
const learnIds = CHANGING_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'after-lasting,agility-apply,balance,coordination,distinction,together,later',
  `learn order follows the brief, got ${learnIds}`,
)
assert(CHANGING_LEARN[0]?.title === 'After lasting longer' && CHANGING_LEARN[0].kicker === 'Sport · performance', 'card 1 is the bridge')
assert(CHANGING_LEARN[4]?.id === 'distinction' && CHANGING_LEARN[4].kicker === 'A later distinction', 'card 5 stays one further-reading card')
assert(CHANGING_LEARN[4]?.title === 'A response to a stimulus', 'card 5 is the later distinction')
assert(CHANGING_LEARN[6]?.title === 'What this lesson does not teach', 'card 7 closes the lesson')
assert(
  CHANGING_LEARN.every((card) => !/named muscles produce joint motion|rest pose|3d model|lighting a muscle|quiet stance/i.test(card.paragraphs.join(' '))),
  'Learn has no prose muscle reminder and does not talk about the model',
)

const joined = CHANGING_LEARN.map((card) => `${card.kicker} ${card.title} ${card.paragraphs.join(' ')}`).join('\n')
const required = [
  'already named agility',
  'It does not ask you to type agility again',
  'balance and coordination',
  'movement quality',
  'not an official lecture name',
  'zig-zag run and the Illinois agility test',
  'not a second official name',
  'reaction time',
  'the centre of mass above the base of support',
  'maintain balance with body movement',
  'stand on one leg with the eyes closed',
  'stabilometer',
  'alternate wall toss test',
  'dribble and toss drill',
  'further reading',
  'change-of-direction speed',
  'recovering well (rest, load, staying ready)',
]
for (const phrase of required) assert(joined.includes(phrase), `learn keeps “${phrase}”`)
assert(!/needs analysis/i.test(joined), 'Learn copy does not mention needs analysis')
assert(!/floorball|innebandy|unihockey/i.test(joined), 'Learn copy stays generic')
assert(!/source-gap/i.test(joined), 'Learn copy does not say source-gap')
assert(!/sheppard|young|journal|nimphius/i.test(joined), 'Learn copy leaves the citation to the Sources line')
assert(!/ruler drop|electronic apparatus/i.test(joined), 'reaction-time tests stay out of Learn')

assert(
  CHANGING_SOURCES ===
    'Sources: ACSM’s Health-Related Physical Fitness Assessment Manual; NSCA’s Essentials of Strength Training and Conditioning; Sheppard and Young, Journal of Sports Sciences (2006). Title only.',
  `sources line is the locked sentence, got ${CHANGING_SOURCES}`,
)
assert(!/Young, Rayner|Nimphius|Sports Medicine — Open|clinical sports medicine/i.test(CHANGING_SOURCES), 'the sources line does not add the later papers')
assert(!joined.includes('Sources:'), 'the sources sentence is not pasted into a Learn paragraph')

assert(CHANGING_QUIZ.length === 7, `quiz is seven steps, got ${CHANGING_QUIZ.length}`)
assert(CHANGING_QUIZ.every((step) => step.kind === 'type'), 'there is no structure-tap question')
assert(CHANGING_QUIZ.every((step) => !('focus' in step)), 'quiz steps do not carry a model focus')
const typeIds = ['type-balance', 'type-coordination']
const choiceIds = [
  'type-static-balance',
  'type-dynamic-balance',
  'type-balance-measures',
  'type-coordination-measures',
  'type-agility-measures',
]
assert(
  typeIds.every((id) => quizAnswerMode(typeStep(id)) === 'type'),
  'only balance and coordination are type-it',
)
assert(
  choiceIds.every((id) => quizAnswerMode(typeStep(id)) === 'choice' && (typeStep(id).choices?.length ?? 0) === 3),
  'the other five items are tap-only choices',
)
assert(
  CHANGING_QUIZ.every((step) => step.official !== 'agility' && !step.aliases.includes('agility')),
  'this module has no typable agility blank',
)

const OFFICIAL: Record<string, string> = {
  'type-balance': 'balance',
  'type-coordination': 'coordination',
  'type-static-balance': 'the ability to retain the centre of mass above the base of support in a stationary position',
  'type-dynamic-balance': 'the ability to maintain balance with body movement',
  'type-balance-measures': 'a stand on one leg with the eyes closed, and a stand on a stabilometer',
  'type-coordination-measures': 'an alternate wall toss test and a dribble and toss drill',
  'type-agility-measures': 'a zig-zag run and the Illinois agility test',
}
const PROMPTS: Record<string, string> = {
  'type-balance': 'Type the skill-related component that is controlling body parts to maintain stability.',
  'type-coordination': 'Type the skill-related component that is controlling different body parts to perform a movement.',
  'type-static-balance': 'What is static balance?',
  'type-dynamic-balance': 'What is dynamic balance?',
  'type-balance-measures': 'Which measurements are named for balance?',
  'type-coordination-measures': 'Which measurements are named for coordination?',
  'type-agility-measures':
    'Which measurements are named for agility, and are not a second official name for the component?',
}
const quizIds = CHANGING_QUIZ.map((step) => step.id).join(',')
assert(
  quizIds ===
    'type-balance,type-coordination,type-static-balance,type-dynamic-balance,type-balance-measures,type-coordination-measures,type-agility-measures',
  `quiz order is Q1–Q7, got ${quizIds}`,
)
const NOT_OFFICIAL = /^(movement quality|change of direction|change-of-direction speed|change of direction speed|cod)$/i
for (const step of CHANGING_QUIZ) {
  assert(step.official === OFFICIAL[step.id], `${step.id} official stays locked, got ${step.official}`)
  assert(step.prompt === PROMPTS[step.id], `${step.id} prompt stays locked`)
  assert(!NOT_OFFICIAL.test(step.official), `${step.id} displayed official is not a banned name`)
  assert(step.official !== 'agility', `${step.id} does not official agility`)
  assert(!/\bcenter\b/i.test(step.official), `${step.id} official does not display center`)
  for (const choice of step.choices ?? []) {
    assert(!NOT_OFFICIAL.test(choice), `${step.id} choice is not a banned official: ${choice}`)
    assert(!/\bcenter\b/i.test(choice), `${step.id} choice does not display center`)
  }
}
assert(typeStep('type-static-balance').official.includes('centre'), 'the static-balance official displays centre')
assert(
  typeStep('type-agility-measures').prompt.includes('not a second official name') &&
    typeStep('type-agility-measures').reveal.includes('not a second official name'),
  'Q7 states that the tests are measurements, not a second official name',
)

const balance = typeStep('type-balance')
assert(balance.official === 'balance', 'Q1 displays balance')
assert(changingTypeMatch(balance, 'balance'), 'balance live-matches')
assert(changingTypeMatch(balance, 'balance', 'confirm'), 'balance confirm-matches')
for (const typed of ['agility', 'coordination', 'static balance', 'dynamic balance', 'movement quality', 'COD', 'change of direction', 'change-of-direction speed']) {
  assert(!changingTypeMatch(balance, typed, 'confirm'), `Q1 does not accept ${typed}`)
  assert(changingTypeReject(balance, typed), `Q1 rejects ${typed}`)
}
assert(changingTypeReject(balance, 'agility')?.includes('The demands of the sport'), 'agility on Q1 points back to The demands of the sport')
assert(changingTypeReject(balance, 'coordination')?.includes('different body parts'), 'coordination on Q1 names the other component')
assert(changingTypeReject(balance, 'static balance')?.includes('two named types'), 'a type name is not the component')
assert(changingTypeReject(balance, 'movement quality')?.includes('not official names'), 'movement quality is not an official')
assert(changingTypeReject(balance, 'COD')?.includes('not official names'), 'COD is not an official')
assert(changingTypeReject(balance, 'balance') === null, 'the balance official is not a reject')

const coordination = typeStep('type-coordination')
assert(coordination.official === 'coordination', 'Q2 displays coordination')
assert(changingTypeMatch(coordination, 'coordination', 'confirm'), 'coordination confirm-matches')
for (const typed of ['agility', 'balance', 'movement quality', 'COD', 'change of direction', 'change-of-direction speed', 'alternate wall toss test']) {
  assert(!changingTypeMatch(coordination, typed, 'confirm'), `Q2 does not accept ${typed}`)
  assert(changingTypeReject(coordination, typed), `Q2 rejects ${typed}`)
}
assert(changingTypeReject(coordination, 'agility')?.includes('The demands of the sport'), 'agility on Q2 points back to The demands of the sport')
assert(changingTypeReject(coordination, 'balance')?.includes('maintain stability'), 'balance on Q2 names the other component')
assert(changingTypeReject(coordination, 'alternate wall toss test')?.includes('measurements'), 'a test name is not the component')
assert(changingTypeReject(coordination, 'coordination') === null, 'the coordination official is not a reject')

const LOCKED: Record<string, readonly string[]> = {
  'type-static-balance': [
    'the ability to retain the centre of mass above the base of support in a stationary position',
    'the ability to maintain balance with body movement',
    'the ability to perform quick starts, sudden stops, and direction changes with accuracy',
  ],
  'type-dynamic-balance': [
    'the ability to maintain balance with body movement',
    'the ability to retain the centre of mass above the base of support in a stationary position',
    'controlling different body parts to perform a movement',
  ],
  'type-balance-measures': [
    'a stand on one leg with the eyes closed, and a stand on a stabilometer',
    'an alternate wall toss test and a dribble and toss drill',
    'a zig-zag run and the Illinois agility test',
  ],
  'type-coordination-measures': [
    'an alternate wall toss test and a dribble and toss drill',
    'a stand on one leg with the eyes closed, and a stand on a stabilometer',
    'a 50 metre sprint',
  ],
  'type-agility-measures': [
    'a zig-zag run and the Illinois agility test',
    'a stand on one leg with the eyes closed, and a stand on a stabilometer',
    'an alternate wall toss test and a dribble and toss drill',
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
  const wrong = gradeTypeChoice(distractor, step.official, changingTypeReject(step, distractor, 'confirm'))
  assert(wrong.ok === false, `${id} distractor tap fails`)
}

const row = sportBlock.slice(sportBlock.indexOf('id="btn-sport-changing"'))
const learner = [
  joined,
  CHANGING_SOURCES,
  row,
  'Changing direction',
  'agility and movement quality',
  ...CHANGING_QUIZ.flatMap((step) => [
    step.prompt,
    step.hint,
    step.reveal,
    step.official,
    ...(step.choices ?? []),
    ...(step.rejects ?? []).map((reject) => reject.message),
  ]),
].join('\n')
for (const banned of ['HPHS', 'ILO-4', 'LT1', 'course outline', 'Lecture 2', 'Lecture 3', 'as the lecture', 'according to the lecture', 'source-gap']) {
  assert(!learner.toLowerCase().includes(banned.toLowerCase()), `learner copy does not say “${banned}”`)
}
assert(
  !/floorball|needs analysis|source-gap|sports medicine australia|the bmj|clinical sports medicine|nimphius|ruler drop|electronic apparatus/i.test(learner),
  'learner copy stays off the locked exclusions',
)
assert(!/10\s*m|3\.3\s*m|4\.877|3\.05|16′|16'|prone start|wobble board/i.test(learner), 'course distances and extra protocols stay out')
assert(!CHANGING_QUIZ.some((step) => /reaction time|ruler drop|electronic apparatus/i.test(step.official)), 'reaction time is not a displayed official')
assert(
  !CHANGING_QUIZ.some((step) => NOT_OFFICIAL.test(step.official) || step.aliases.some((alias) => NOT_OFFICIAL.test(alias))),
  'banned names are never typable or displayed officials',
)

let revision: RevisionState = { done: [], resume: null }
const learnId = revisionId('changing', 'learn')
const quizId = revisionId('changing', 'quiz')
revision = noteRevision(revision, learnId, 2, CHANGING_LEARN.length, 'learn')
assert(activityFace(revision, learnId).label === 'Continue', 'an unfinished Learn offers Continue')
revision = noteRevision(revision, learnId, CHANGING_LEARN.length - 1, CHANGING_LEARN.length, 'learn')
assert(activityFace(revision, learnId).done, 'the last Learn card marks the module finished')
revision = noteRevision(revision, quizId, CHANGING_QUIZ.length, CHANGING_QUIZ.length, 'quiz')
assert(activityFace(revision, quizId).done, 'finishing the quiz marks it done')
assert(activityFace(revision, 'lasting-learn').label === 'Learn', 'a lasting mark is unchanged')
assert(activityFace(revision, 'stronger-learn').label === 'Learn', 'a stronger mark is unchanged')
assert(activityFace(revision, 'actions-learn').label === 'Learn', 'a Muscle actions mark is unchanged')

assert(
  mainSrc.includes("const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])"),
  'Learn and Quiz for this module use the shared book flag',
)
assert(mainSrc.includes("if (kind === 'changing') return 'Changing direction'"), 'the book mast names this lesson')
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
