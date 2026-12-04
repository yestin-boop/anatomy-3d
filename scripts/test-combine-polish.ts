/**
 * Combined tree: course-language stays out of learner copy, Muscle actions
 * teaches the two quiz muscles, and the Start label follows the session size.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import * as achilles from '../src/data/achillesTendinopathy.ts'
import * as acl from '../src/data/aclRupture.ts'
import * as ankle from '../src/data/ankleSprain.ts'
import * as hamstring from '../src/data/hamstringStrain.ts'
import * as highAnkle from '../src/data/highAnkleSprain.ts'
import * as prevention from '../src/data/injuryPrevention.ts'
import * as lisfranc from '../src/data/lisfrancInjury.ts'
import * as actions from '../src/data/muscleActions.ts'
import * as changing from '../src/data/sportChanging.ts'
import * as demands from '../src/data/sportDemands.ts'
import * as faster from '../src/data/sportFaster.ts'
import * as lasting from '../src/data/sportLasting.ts'
import * as recovering from '../src/data/sportRecovering.ts'
import * as stronger from '../src/data/sportStronger.ts'
import { choiceIsOfficial } from '../src/data/typeChoices.ts'
import { chromeForBookRead, CHROME_THEME } from '../src/ui/chromeTheme.ts'
import { bookCheckReady, bookShowsWrongMark } from '../src/ui/wordMarks.ts'
import { startButtonLabel } from '../src/ui/quizHud.ts'

let passed = 0
let failed = 0

function assert(ok: boolean, message: string): void {
  if (ok) {
    passed += 1
    return
  }
  failed += 1
  console.error(`FAIL  ${message}`)
}

const BANNED = [
  'HPHS4059',
  'HPHS4107',
  'HPHS4109',
  'HPHS',
  'ILO-4',
  'LT1',
  'course outline',
  'Lecture 2',
  'Lecture 3',
  'Lesson 2',
  'Lesson 5',
  'Toolkit #3',
  "Detective's Toolkit",
  'Detective’s Toolkit',
  'MCQ 25',
  'as the lecture',
  'according to the lecture',
]

function stringsOf(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value)
    return
  }
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (const item of value) stringsOf(item, out)
    return
  }
  for (const item of Object.values(value)) stringsOf(item, out)
}

const catalogs = {
  prevention,
  acl,
  lisfranc,
  actions,
  achilles,
  ankle,
  hamstring,
  highAnkle,
  demands,
  faster,
  stronger,
  lasting,
  changing,
  recovering,
}

for (const [name, mod] of Object.entries(catalogs)) {
  const lines: string[] = []
  stringsOf(mod, lines)
  const joined = lines.join('\n')
  for (const token of BANNED) {
    assert(!joined.includes(token), `${name} learner copy has no “${token}”`)
  }
}

const mainSrc = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
const mainLearner = mainSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
for (const token of BANNED) {
  assert(!mainLearner.includes(token), `main learner copy has no “${token}”`)
}

assert(
  mainSrc.includes('warm-up, load, rest is training'),
  'Injury prevention subtitle is the locked line',
)
assert(prevention.PREVENTION_LEARN.length === 7, 'prevention Learn stays seven cards')
assert(prevention.PREVENTION_QUIZ.length === 10, 'prevention Quiz stays ten items')

const aclLearn = acl.ACL_LEARN.map((card) => card.paragraphs.join(' ')).join('\n')
const aclQuiz = acl.ACL_QUIZ.map((step) => `${step.prompt} ${'hint' in step ? step.hint : ''} ${'reveal' in step ? step.reveal : ''}`).join('\n')
assert(!aclLearn.includes('Lesson 5') && !aclQuiz.includes('Lesson 5'), 'ACL Learn and Quiz do not say Lesson 5')
assert(aclQuiz.includes('What is a complete tear of the ACL called?'), 'ACL grade prompt is grammatical')
assert(aclLearn.includes('Grade 3, complete torn'), 'ACL Learn keeps the classification wording')

const lisfrancSources = `${lisfranc.LISFRANC_SOURCE_LEAD} ${lisfranc.LISFRANC_SOURCE_TAIL}`
assert(!lisfrancSources.includes('HPHS4107') && !lisfrancSources.includes('MCQ 25'), 'Lisfranc sources drop the course slot')
assert(lisfrancSources.includes('The lecture has no Lisfranc section'), 'Lisfranc still says the lecture is silent')
assert(
  lisfrancSources.includes('Sports Medicine Australia 2007') && lisfrancSources.includes('Brukner & Khan'),
  'Lisfranc sources keep the book titles',
)

const hip = actions.ACTION_LEARN.find((card) => card.id === 'hip')
const thigh = actions.ACTION_LEARN.find((card) => card.id === 'thigh')
assert(
  (hip?.paragraphs.join(' ') ?? '').includes('Gluteus minimus lies deep to gluteus medius'),
  'Learn teaches gluteus minimus before the quiz',
)
assert(
  (thigh?.paragraphs.join(' ') ?? '').includes('Vastus medialis is the inner-thigh quadriceps'),
  'Learn teaches vastus medialis before the quiz',
)
assert(actions.ACTION_LEARN.length === 9, 'Muscle actions Learn stays nine cards')
assert(thigh?.focus.cue === 'kick', 'the thigh card still plays the kick')
const glutMed = actions.ACTION_QUIZ.find((step) => step.id === 'type-glut-med')
assert(
  glutMed && 'hint' in glutMed && glutMed.hint === 'Gluteus medius abducts the hip.',
  'the gluteus medius hint keeps the fact and drops the course code',
)
assert(actions.ACTION_QUIZ.some((step) => step.id === 'tap-glut-min'), 'the minimus quiz item stays')
assert(actions.ACTION_QUIZ.some((step) => step.id === 'tap-vastus-med'), 'the vastus medialis quiz item stays')

assert(startButtonLabel(12, 'bones', 53) === 'Start · 12 of 53 bones', 'Start names the session and the pool')
assert(startButtonLabel(1, 'bones', 53) === 'Start · 1 of 53 bones', 'a one-item session still names the pool')
assert(startButtonLabel(53, 'bones', 53) === 'Start · 53 bones', 'a full pool keeps the short label')
assert(startButtonLabel(12) === 'Start · 12 bones', 'the old call shape stays')
assert(startButtonLabel(1, 'muscles') === 'Start · 1 muscle', 'one muscle stays singular')
assert(mainSrc.includes('updatePoolCount()'), 'the session chip refreshes Start')

assert(choiceIsOfficial('Grade 3', 'Grade 3'), 'the official chip matches its wording')
assert(!choiceIsOfficial('Grade 1', 'Grade 3'), 'a wrong chip is not the official')
assert(mainSrc.includes("classList.add('is-shown')"), 'a shown answer marks the official chip')
assert(mainSrc.includes('checkBtn.disabled'), 'Check can be quiet on a partial row')
assert(mainSrc.includes('Finish the word, then check.'), 'a partial submit says to finish the word')
assert(bookCheckReady(0, 13, false) === false, 'an empty book-read row keeps Check quiet')
assert(bookCheckReady(3, 13, false) === false, 'a partial such as spe keeps Check quiet')
assert(bookShowsWrongMark(false) === false, 'a partial book-read row is not a graded miss')
assert(bookCheckReady(11, 13, true) === true, 'a finished shorter word can still check')
assert(bookShowsWrongMark(true) === true, 'a finished wrong word can show the miss mark')
assert(bookCheckReady(13, 13, false) === true, 'a full letter count can check')
assert(mainSrc.includes('bookCheckReady'), 'book-read Check uses the finished-word rule')
assert(mainSrc.includes('bookShowsWrongMark'), 'book-read withholds the miss mark on a partial')
assert(
  chromeForBookRead().themeColor === CHROME_THEME.catalogLight && chromeForBookRead().colorScheme === 'light',
  'book-read paints the light sheet, not the lab ground',
)
assert(mainSrc.includes('chromeForBookRead'), 'book-read theme follows the sheet')
assert(mainSrc.includes("classList.remove('is-choice')"), 'a drill clears a leftover choice mode')
assert(mainSrc.includes("'neutral'"), 'a find-the-ligament step can stay unlit')
assert(mainSrc.includes('class="menu-sticky"'), 'the title and tabs sit above the scroller')
assert(mainSrc.includes('class="view-help"'), 'View help can collapse')

const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
assert(!css.includes('.tw-blank::before'), 'book-read does not paint the old blank glyph')
assert(css.includes('html.book-read .target-word .tw-mark::before'), 'book-read underscores use the shared marks')
assert(css.includes('html.book-read.room-lab'), 'book-read cream wins over the lab room')
assert(/html\.book-read \.stage \{[^}]*visibility:\s*hidden/.test(css), 'book-read hides the canvas without taking it out of the document')
assert(!/html\.book-read \.stage,/.test(css), 'the book canvas is not grouped into display:none')
assert(/html\.book-read,\s*html\.book-read\.room-lab[\s\S]*?min-height:\s*100dvh/.test(css), 'book-read fills a tall viewport')
assert(/html\.book-read #app \{[\s\S]*?min-height:\s*100dvh/.test(css), 'the book column covers the viewport')
assert(/html\.book-read\.room-lab body \{[\s\S]*?color-scheme:\s*light/.test(css), 'book-read stays a light sheet')
assert(css.includes('.check-btn:disabled'), 'a quiet Check has a disabled style')
assert(css.includes('.type-choice.is-shown'), 'the official choice has a shown style')
assert(/\.side-views\s*\{[^}]*display:\s*none/.test(css), 'side canvases stay hidden')

const sportLessons = [demands, faster, stronger, lasting, changing, recovering]
assert(sportLessons.length === 6, 'six Sport performance lessons stay in the tree')

if (failed) {
  console.error(`${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`${passed} passed`)
