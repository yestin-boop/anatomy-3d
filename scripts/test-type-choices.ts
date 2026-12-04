/**
 * Choices on long type-it items, and Sport live vs Enter for prefix aliases.
 * Run: npm test
 */
import { ACHILLES_QUIZ, achillesTypeMatch, achillesTypeReject, type AchillesTypeStep } from '../src/data/achillesTendinopathy.ts'
import { ANKLE_QUIZ, ankleTypeMatch, type AnkleTypeStep } from '../src/data/ankleSprain.ts'
import { type AnswerMatchMode } from '../src/data/answerMatch.ts'
import { HAMSTRING_QUIZ, hamstringTypeMatch, type HamTypeStep } from '../src/data/hamstringStrain.ts'
import { HIGH_ANKLE_QUIZ, highAnkleTypeMatch, highAnkleTypeReject, type HighAnkleTypeStep } from '../src/data/highAnkleSprain.ts'
import { LISFRANC_QUIZ, lisfrancTypeMatch, lisfrancTypeReject, type LisfrancTypeStep } from '../src/data/lisfrancInjury.ts'
import { PREVENTION_QUIZ, preventionTypeMatch, preventionTypeReject, type PreventionTypeStep } from '../src/data/injuryPrevention.ts'
import { ACTION_QUIZ, actionTypeMatch, type ActionTypeStep } from '../src/data/muscleActions.ts'
import {
  TYPE_CHOICE_WRONG,
  acceptsTypedInput,
  gradeTypeChoice,
  orderTypeChoices,
  quizAnswerMode,
} from '../src/data/typeChoices.ts'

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

type TypeStep = AchillesTypeStep | AnkleTypeStep | HamTypeStep | HighAnkleTypeStep | LisfrancTypeStep | ActionTypeStep | PreventionTypeStep

type CaseName = 'achilles' | 'ankle' | 'hamstring' | 'high-ankle' | 'lisfranc' | 'sport' | 'prevention'

const TYPE_ONLY = new Set([
  'achilles:type-injury',
  'achilles:type-tendon',
  'achilles:type-phase',
  'ankle:type-atfl',
  'ankle:type-cfl',
  'hamstring:type-semitend',
  'hamstring:type-grade',
  'hamstring:type-nordic',
  'hamstring:type-totaps-stop',
  'high-ankle:type-injury',
  'high-ankle:type-joint',
  'high-ankle:type-palpate',
  'high-ankle:type-squeeze',
  'lisfranc:type-injury',
  'lisfranc:type-joint',
  'lisfranc:type-palpate',
  'sport:type-glut-med',
  'sport:type-glut-max',
  'sport:type-iliopsoas',
  'sport:type-gastroc',
  'sport:type-tib-ant',
  'sport:type-biceps-fem',
  'sport:type-biceps',
  'sport:type-triceps',
  'sport:type-supra',
  'sport:type-brachialis',
  'prevention:type-neuromuscular',
])

const WITH_CHOICES = new Set([
  'achilles:type-overuse',
  'achilles:type-rupture',
  'achilles:type-thompson',
  'achilles:type-tendinosis',
  'achilles:type-return',
  'ankle:type-mechanism',
  'ankle:type-pathway',
  'hamstring:type-mechanism',
  'hamstring:type-palpate',
  'hamstring:type-totaps-stages',
  'high-ankle:type-mechanism',
  'high-ankle:type-squeeze-positive',
  'high-ankle:type-external-rotation',
  'high-ankle:type-phase-1',
  'high-ankle:type-phase-4',
  'lisfranc:type-mechanism',
  'lisfranc:type-energy',
  'lisfranc:type-tests',
  'lisfranc:type-piano',
  'lisfranc:type-compression',
  'lisfranc:type-nwb',
  'sport:type-rectus',
  'sport:type-lats',
  'sport:type-pec-major',
  'sport:type-serratus',
  'prevention:type-safety',
  'prevention:type-warmup',
  'prevention:type-conditioning',
  'prevention:type-emphasis',
  'prevention:type-landing',
  'prevention:type-rest',
  'prevention:type-equipment',
  'prevention:type-load',
  'prevention:type-overuse',
])

/** Official first, then the locked distractors. */
const LOCKED_CHOICES: Record<string, readonly string[]> = {
  'achilles:type-overuse': [
    'cumulative microtrauma from running and jumping',
    'sudden complete or partial tear',
    'chronic degeneration, no inflammation',
  ],
  'achilles:type-rupture': [
    'sudden complete or partial tear',
    'cumulative microtrauma from running and jumping',
    'chronic degeneration, no inflammation',
  ],
  'achilles:type-thompson': [
    'calf squeeze does not move the foot',
    'calf squeeze moves the foot',
    'sudden complete or partial tear',
  ],
  'achilles:type-tendinosis': [
    'chronic degeneration, no inflammation',
    'sudden overload',
    'short-term overuse',
  ],
  'achilles:type-return': [
    'minimal symptoms, and not daily morning stiffness',
    'daily morning stiffness still present',
    'still unable to take part in sport without difficulty',
  ],
  'ankle:type-mechanism': [
    'inversion and plantarflexion',
    'dorsiflexion, eversion, and tibial internal rotation',
    'axial load on a plantarflexed foot',
  ],
  'ankle:type-pathway': [
    'plyometrics, agility, and sport-specific training',
    'RICE, pain-free range of motion, and isometrics',
    'progressive weight-bearing, strengthening, and single-leg balance',
  ],
  'hamstring:type-mechanism': [
    'eccentric tensile overload',
    'concentric tensile overload',
    'direct compressive impact',
  ],
  'hamstring:type-palpate': [
    'away from the pain',
    'over the most painful site first',
    'skip ahead and go straight back to play',
  ],
  'hamstring:type-totaps-stages': [
    'Talk, Observe, Touch, Active movement, Passive movement, Skill test',
    'Talk, Observe, Touch, Skill test, Active movement, Passive movement',
    'Talk, Observe, Touch only',
  ],
  'high-ankle:type-mechanism': [
    'dorsiflexion, eversion, and tibial internal rotation',
    'inversion and plantarflexion',
    'axial load on a plantarflexed foot',
  ],
  'high-ankle:type-squeeze-positive': [
    'pain around the syndesmosis; fracture, contusion, and compartment syndrome ruled out',
    'no pain around the syndesmosis',
    'mid-calf squeeze is clear',
    'pain with external rotation of the foot, without a mid-calf squeeze',
  ],
  'high-ankle:type-external-rotation': [
    'pain with external rotation of the foot',
    'pain around the syndesmosis on a mid-calf squeeze',
    'pain with inversion and plantarflexion',
  ],
  'high-ankle:type-phase-1': [
    'non-weight bearing with crutches, then a CAM boot; avoid painful dorsiflexion and eversion',
    'jog-to-run, then cutting and pivoting',
    'full weight bearing and early cutting',
  ],
  'high-ankle:type-phase-4': [
    'jog-to-run, then cutting and pivoting',
    'non-weight bearing with crutches, then a CAM boot; avoid painful dorsiflexion and eversion',
    'control pain and swelling only, with no running',
  ],
  'lisfranc:type-mechanism': [
    'axial load on a plantarflexed foot',
    'inversion and plantarflexion',
    'dorsiflexion, eversion, and tibial internal rotation',
  ],
  'lisfranc:type-energy': [
    'low-energy ligamentous versus high-energy',
    'high-energy ligamentous versus low-energy bony',
    'low-energy bony versus high-energy ligamentous',
  ],
  'lisfranc:type-tests': ['Piano key test and Compression test', 'Piano key test', 'Compression test'],
  'lisfranc:type-piano': [
    'move the toes or metatarsals up and down',
    'compression across the width of the foot',
    'midfoot palpation',
  ],
  'lisfranc:type-compression': [
    'compression across the width of the foot',
    'move the toes or metatarsals up and down',
    'midfoot palpation',
  ],
  'lisfranc:type-nwb': [
    'non-weight-bearing until specialist review',
    'early weight-bearing in a CAM boot while waiting',
    'return to play if pain is only mild',
  ],
  'sport:type-rectus': [
    'knee extension and hip flexion',
    'internal rotation, adduction, and extension',
    'adduction, horizontal adduction, and medial rotation',
    'protraction and upward rotation',
  ],
  'sport:type-lats': [
    'internal rotation, adduction, and extension',
    'knee extension and hip flexion',
    'adduction, horizontal adduction, and medial rotation',
    'protraction and upward rotation',
  ],
  'sport:type-pec-major': [
    'adduction, horizontal adduction, and medial rotation',
    'knee extension and hip flexion',
    'internal rotation, adduction, and extension',
    'protraction and upward rotation',
  ],
  'sport:type-serratus': [
    'protraction and upward rotation',
    'knee extension and hip flexion',
    'internal rotation, adduction, and extension',
    'adduction, horizontal adduction, and medial rotation',
  ],
  'prevention:type-safety': ['prevention', 'a clinic note', 'a pitch-side assessment'],
  'prevention:type-warmup': ['warm-up and cool-down', 'strength and conditioning', 'neuromuscular training'],
  'prevention:type-conditioning': ['strength and conditioning', 'neuromuscular training', 'proper equipment'],
  'prevention:type-emphasis': [
    'glutes for knees, shoulders for stability',
    'learning to land and pivot properly',
    'good shoes, protective gear',
  ],
  'prevention:type-landing': [
    'learning to land and pivot properly',
    'glutes for knees, shoulders for stability',
    'warm-up and cool-down',
  ],
  'prevention:type-rest': ['rest is training', 'warm-up and cool-down', 'good shoes, protective gear'],
  'prevention:type-equipment': [
    'good shoes, protective gear',
    'warm-up and cool-down',
    'volume, intensity, and frequency',
  ],
  'prevention:type-load': [
    'volume, intensity, and frequency',
    'learning to land and pivot properly',
    'listen to your body, rest is training',
  ],
  'prevention:type-overuse': [
    'repetitive loading without sufficient recovery',
    'a single high-force event with immediate symptoms',
    'force applied only at the injury site',
  ],
}

const CHOICE_PROMPTS: Record<string, string> = {
  'achilles:type-overuse': 'What is the overuse mechanism for this tendon?',
  'achilles:type-rupture': 'What is a rupture of this tendon?',
  'achilles:type-thompson': 'What happens in Thompson’s test when this tendon is ruptured?',
  'achilles:type-tendinosis': 'What does the lecture note beside tendinosis?',
  'achilles:type-return': 'What is the return-to-sport status in this pathway?',
  'ankle:type-mechanism': 'What is the mechanism of this ankle sprain?',
  'ankle:type-pathway': 'What is the Phase 3 work in this Grade II ankle pathway?',
  'hamstring:type-mechanism': 'What is the force pattern of this sprint injury?',
  'hamstring:type-palpate': 'Where do you start palpation?',
  'hamstring:type-totaps-stages': 'Name the six TOTAPS stages.',
  'high-ankle:type-mechanism': 'What is the mechanism of a high ankle sprain?',
  'high-ankle:type-squeeze-positive': 'What makes a Squeeze test positive, and what must already be ruled out?',
  'high-ankle:type-external-rotation': 'What makes the External rotation test positive?',
  'high-ankle:type-phase-1': 'What are the Phase 1 precautions in this high-ankle pathway?',
  'high-ankle:type-phase-4': 'What is the Phase 4 work in this high-ankle pathway?',
  'lisfranc:type-mechanism': 'What is the mechanism of a Lisfranc injury?',
  'lisfranc:type-energy': 'Which two energy patterns do the notes distinguish for this injury?',
  'lisfranc:type-tests': 'Which two special tests do the notes name for this injury?',
  'lisfranc:type-piano': 'What is the shared idea of the Piano key test?',
  'lisfranc:type-compression': 'How do the sourced notes describe the Compression test?',
  'lisfranc:type-nwb': 'What is the safe first management step while this injury is being reviewed?',
  'sport:type-rectus': 'What does this muscle do at the knee and the hip?',
  'sport:type-lats': 'What does this muscle do at the shoulder?',
  'sport:type-pec-major': 'What does this muscle do at the shoulder?',
  'sport:type-serratus': 'What does this muscle do to the scapula?',
  'prevention:type-safety': 'What is the most important job, together with safety?',
  'prevention:type-warmup': 'Which habit prepares for activity and finishes it?',
  'prevention:type-conditioning': 'Which training especially targets the glutes and the shoulders?',
  'prevention:type-emphasis': 'What should strength and conditioning especially train?',
  'prevention:type-landing': 'What does neuromuscular training teach the athlete?',
  'prevention:type-rest': 'What is rest, when you listen to your body?',
  'prevention:type-equipment': 'What counts as proper equipment?',
  'prevention:type-load': 'What does training load analysis focus on, in gradual-onset overuse cases?',
  'prevention:type-overuse': 'What is the overuse pattern?',
}

const TYPE_IT_PROMPTS: Record<string, string> = {
  'achilles:type-injury': 'Type the overuse condition this case is about.',
  'achilles:type-tendon': 'Type the name of this tendon.',
  'achilles:type-phase': 'Type the first phase of this tendinopathy rehab pathway.',
  'ankle:type-atfl': 'Type the ligament this case says is likely involved.',
  'high-ankle:type-injury': 'Type the name of this sprain.',
  'high-ankle:type-squeeze': 'How do you perform the Squeeze test?',
  'lisfranc:type-injury': 'Type the name of this midfoot injury.',
  'lisfranc:type-palpate': 'Type the palpation the notes name for this injury.',
  'sport:type-glut-med': 'What does this muscle do at the hip?',
  'prevention:type-neuromuscular': 'Type the training that teaches landing and pivoting.',
}

function rejectMessage(name: CaseName, step: TypeStep, typed: string): string | null {
  if (name === 'achilles') return achillesTypeReject(step as AchillesTypeStep, typed)
  if (name === 'high-ankle') return highAnkleTypeReject(step as HighAnkleTypeStep, typed)
  if (name === 'lisfranc') return lisfrancTypeReject(step as LisfrancTypeStep, typed, 'confirm')
  if (name === 'prevention') return preventionTypeReject(step as PreventionTypeStep, typed, 'confirm')
  return null
}

function matches(name: CaseName, step: TypeStep, typed: string, mode: AnswerMatchMode): boolean {
  if (name === 'achilles') return achillesTypeMatch(step as AchillesTypeStep, typed, mode)
  if (name === 'ankle') return ankleTypeMatch(step as AnkleTypeStep, typed, mode)
  if (name === 'hamstring') return hamstringTypeMatch(step as HamTypeStep, typed, mode)
  if (name === 'high-ankle') return highAnkleTypeMatch(step as HighAnkleTypeStep, typed, mode)
  if (name === 'lisfranc') return lisfrancTypeMatch(step as LisfrancTypeStep, typed, mode)
  if (name === 'prevention') return preventionTypeMatch(step as PreventionTypeStep, typed, mode)
  return actionTypeMatch(step as ActionTypeStep, typed, mode)
}

const groups: { name: CaseName; steps: readonly { kind: string; id: string }[] }[] = [
  { name: 'achilles', steps: ACHILLES_QUIZ },
  { name: 'ankle', steps: ANKLE_QUIZ },
  { name: 'hamstring', steps: HAMSTRING_QUIZ },
  { name: 'high-ankle', steps: HIGH_ANKLE_QUIZ },
  { name: 'lisfranc', steps: LISFRANC_QUIZ },
  { name: 'sport', steps: ACTION_QUIZ },
  { name: 'prevention', steps: PREVENTION_QUIZ },
]

const seen = new Set<string>()
const officialSlots = new Set<number>()

for (const group of groups) {
  for (const raw of group.steps) {
    if (raw.kind !== 'type') continue
    const step = raw as TypeStep
    const key = `${group.name}:${step.id}`
    seen.add(key)
    const wantsChoices = WITH_CHOICES.has(key)
    const typeOnly = TYPE_ONLY.has(key)
    assert(wantsChoices !== typeOnly, `${key} is in exactly one locked list`)
    if (typeOnly) {
      assert(!step.choices || step.choices.length === 0, `${key} has no choice list`)
      assert(quizAnswerMode(step) === 'type', `${key} stays type-it`)
      assert(acceptsTypedInput('type'), `${key} still accepts typing`)
      if (TYPE_IT_PROMPTS[key]) assert(step.prompt === TYPE_IT_PROMPTS[key], `${key} prompt stays type-it: ${step.prompt}`)
      continue
    }
    const choices = step.choices ?? []
    assert(quizAnswerMode(step) === 'choice', `${key} is a choice question`)
    assert(!acceptsTypedInput(quizAnswerMode(step)), `${key} has no typing path`)
    assert(choices.length >= 3 && choices.length <= 4, `${key} has 3 or 4 choices, got ${choices.length}`)
    assert(choices.includes(step.official), `${key} choices include the official wording`)
    assert(new Set(choices).size === choices.length, `${key} choices are unique`)
    const locked = LOCKED_CHOICES[key]
    assert(
      !!locked && choices.length === locked.length && choices.every((choice, index) => choice === locked[index]),
      `${key} uses the locked list, got ${choices.join(' | ')}`,
    )
    assert(step.prompt === CHOICE_PROMPTS[key], `${key} prompt is “${step.prompt}”`)
    assert(
      !step.prompt.startsWith('Type the') && !step.prompt.startsWith('Type '),
      `${key} prompt is not a type-it instruction`,
    )
    const ordered = orderTypeChoices(step.id, choices, step.official)
    assert(ordered.length === choices.length, `${key} shuffle keeps every choice`)
    assert(new Set(ordered).size === choices.length, `${key} shuffle does not duplicate`)
    assert(ordered[0] !== step.official, `${key} does not pin the official choice first`)
    officialSlots.add(ordered.indexOf(step.official))
    assert(matches(group.name, step, step.official, 'live'), `${key} official wording still matches`)
    for (const choice of choices) {
      if (choice === step.official) {
        const graded = gradeTypeChoice(choice, step.official, null)
        assert(graded.ok && graded.ok && graded.fill === step.official, `${key} official tap fills the official wording`)
        continue
      }
      assert(!matches(group.name, step, choice, 'confirm'), `${key} does not accept the distractor “${choice}”`)
      const reject = rejectMessage(group.name, step, choice)
      const graded = gradeTypeChoice(choice, step.official, reject)
      assert(!graded.ok, `${key} distractor tap is wrong`)
      if (!graded.ok) {
        assert(graded.message === (reject ?? TYPE_CHOICE_WRONG), `${key} distractor “${choice}” uses the reject or the plain wrong line`)
      }
    }
  }
}

for (const key of TYPE_ONLY) assert(seen.has(key), `${key} still exists`)
for (const key of WITH_CHOICES) assert(seen.has(key), `${key} still exists`)
assert(seen.size === TYPE_ONLY.size + WITH_CHOICES.size, 'every type-it item is type-it only or has choices')
assert(officialSlots.size > 1, 'the official choice is not stuck in one slot')

const tendinosis = ACHILLES_QUIZ.find((step) => step.id === 'type-tendinosis') as AchillesTypeStep
assert(tendinosis.choices?.includes('sudden overload') === true, 'tendinosis offers the tendinitis overload label')
assert(tendinosis.choices?.includes('short-term overuse') === true, 'tendinosis offers the tendinitis overuse label')
assert(achillesTypeMatch(tendinosis, 'long-term repetitive strain'), 'tendinosis still accepts the lecture alias while typing')
assert(achillesTypeMatch(tendinosis, 'tiny tears'), 'tendinosis still accepts tiny tears')
assert(achillesTypeMatch(tendinosis, 'chronic degeneration', 'confirm'), 'tendinosis still confirms the short alias')
assert(!achillesTypeMatch(tendinosis, 'chronic degeneration'), 'the short tendinosis alias still waits for Enter')
const overload = gradeTypeChoice('sudden overload', tendinosis.official, achillesTypeReject(tendinosis, 'sudden overload'))
assert(!overload.ok && overload.ok === false && /tendinitis/i.test(overload.message), 'sudden overload uses the tendinitis contrast')

const tendon = ACHILLES_QUIZ.find((step) => step.id === 'type-tendon') as AchillesTypeStep
assert(!tendon.choices, 'Achilles tendon stays type-it only')

const serratus = ACTION_QUIZ.find((step) => step.id === 'type-serratus') as ActionTypeStep
assert(serratus.choices?.includes(serratus.official) === true, 'serratus choices include the official phrase')
assert(!actionTypeMatch(serratus, 'protraction'), 'live protraction does not finish serratus')
assert(actionTypeMatch(serratus, 'protraction', 'confirm'), 'Enter still accepts serratus protraction')
assert(actionTypeMatch(serratus, 'protraction and upward rotation'), 'the serratus official auto-succeeds')
assert(actionTypeMatch(serratus, 'prevents scapular winging'), 'serratus still accepts the winging alias while typing')

const lats = ACTION_QUIZ.find((step) => step.id === 'type-lats') as ActionTypeStep
assert(!actionTypeMatch(lats, 'internal rotation'), 'live internal rotation does not finish lats')
assert(actionTypeMatch(lats, 'internal rotation', 'confirm'), 'Enter still accepts lats internal rotation')
assert(actionTypeMatch(lats, lats.official), 'the lats official auto-succeeds')

const pec = ACTION_QUIZ.find((step) => step.id === 'type-pec-major') as ActionTypeStep
assert(!actionTypeMatch(pec, 'adduction'), 'live adduction does not finish pec major')
assert(actionTypeMatch(pec, 'adduction', 'confirm'), 'Enter still accepts pec major adduction')
assert(actionTypeMatch(pec, pec.official), 'the pec major official auto-succeeds')

const glutMed = ACTION_QUIZ.find((step) => step.id === 'type-glut-med') as ActionTypeStep
assert(!glutMed.choices, 'abduction stays type-it only')
assert(actionTypeMatch(glutMed, 'abduction'), 'abduction still auto-succeeds while typing')

if (failed > 0) {
  console.error(`${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`${passed} passed`)
