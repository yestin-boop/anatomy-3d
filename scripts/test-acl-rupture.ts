/**
 * ACL rupture. Knee group, notes-locked copy, type-it versus tap-only choices, right-ACL tap.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import {
  ACL_LEARN,
  ACL_QUIZ,
  ACL_SOURCE_LINKS,
  aclTypeMatch,
  aclTypeReject,
  classifyAclMesh,
  gradeAclTap,
  type AclTapStep,
  type AclTypeStep,
} from '../src/data/aclRupture.ts'
import { quizAnswerMode } from '../src/data/typeChoices.ts'
import { shouldResumeIdleSpinAfterControlsEnd } from '../src/scene/idleSpin.ts'
import { revisionId } from '../src/ui/revision.ts'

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

function typeStep(id: string): AclTypeStep {
  const step = ACL_QUIZ.find((item) => item.id === id)
  if (!step || step.kind !== 'type') throw new Error(`missing type step ${id}`)
  return step
}

function tapStep(id: string): AclTapStep {
  const step = ACL_QUIZ.find((item) => item.id === id)
  if (!step || step.kind !== 'tap') throw new Error(`missing tap step ${id}`)
  return step
}

const mainSrc = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
const preventionAt = mainSrc.indexOf('data-region="prevention"')
const ankleAt = mainSrc.indexOf('data-region="ankle-foot"')
const thighAt = mainSrc.indexOf('data-region="thigh"')
const kneeAt = mainSrc.indexOf('data-region="knee"')
const aclRow = mainSrc.indexOf('id="btn-acl-rupture-case"')
const hamRow = mainSrc.indexOf('id="btn-hamstring-case"')
assert(preventionAt > 0 && ankleAt > preventionAt && thighAt > ankleAt && kneeAt > thighAt, 'Knee follows Prevention, Ankle & foot, and Thigh')
assert(hamRow > thighAt && hamRow < kneeAt, 'the hamstring row stays in Thigh')
assert(aclRow > kneeAt, 'the ACL row sits in Knee')
assert(!mainSrc.slice(preventionAt, ankleAt).includes('btn-acl-rupture-case'), 'the ACL row is not under Prevention')
assert(!mainSrc.slice(ankleAt, thighAt).includes('btn-acl-rupture-case'), 'the ACL row is not under Ankle & foot')
assert(!mainSrc.slice(thighAt, kneeAt).includes('btn-acl-rupture-case'), 'the ACL row is not under Thigh')
assert(mainSrc.includes('>ACL rupture<'), 'menu title is ACL rupture')
assert(mainSrc.includes('soccer · cutting and landing'), 'menu subtitle is soccer · cutting and landing')
assert(mainSrc.includes('>Knee<'), 'the group label is Knee')
assert(mainSrc.includes('id="btn-acl-rupture-case-learn"') && mainSrc.includes('id="btn-acl-rupture-case-quiz"'), 'ACL has Learn and Quiz')
assert(mainSrc.includes("openCase('acl', 'learn')") && mainSrc.includes("openCase('acl', 'quiz')"), 'Learn and Quiz open the new case kind')
assert(mainSrc.includes('data-revision="acl-learn"') && mainSrc.includes('data-revision="acl-quiz"'), 'revision marks use the new ids')
assert(mainSrc.includes("state.caseKind = 'acl'"), 'ACL rupture is its own case kind')
assert(mainSrc.includes('enterKneeCase') && mainSrc.includes('showAcl'), 'the case has an enter path and a QA hook')
assert(!mainSrc.includes('id="btn-pcl"'), 'this pull request does not start a PCL row')
assert(mainSrc.includes('>Lateral ankle sprain<') && mainSrc.includes('>High ankle sprain<'), 'existing ankle rows stay')
assert(mainSrc.includes('>Lisfranc injury<') && mainSrc.includes('>Achilles tendinopathy<'), 'existing foot rows stay')
assert(mainSrc.includes('>Grade II hamstring strain<') && mainSrc.includes('>Injury prevention<'), 'existing prevention and thigh rows stay')

const kneeGroup = mainSrc.slice(kneeAt, mainSrc.indexOf('</section>', kneeAt))
const kneeRows = kneeGroup.match(/class="module-row"/g) ?? []
assert(kneeRows.length === 1, `Knee has one Learn/Quiz row, got ${kneeRows.length}`)

for (const file of [
  'injuryPrevention.ts',
  'ankleSprain.ts',
  'highAnkleSprain.ts',
  'lisfrancInjury.ts',
  'achillesTendinopathy.ts',
  'hamstringStrain.ts',
]) {
  const src = readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8')
  assert(!src.includes('aclRupture') && !src.includes('ACL rupture'), `${file} stays untouched`)
}

assert(ACL_LEARN.length === 8, `learn has eight cards, got ${ACL_LEARN.length}`)
assert(ACL_QUIZ.length === 10, `quiz has ten items, got ${ACL_QUIZ.length}`)
assert(ACL_LEARN.every((card) => card.motion === false), 'every card stays still')
assert(ACL_LEARN[0]?.kicker === 'Rehab · Knee' && ACL_LEARN[0].title === 'ACL rupture', 'card 1 names the injury')
assert(ACL_LEARN[0]?.paragraphs[0]?.includes('Anterior cruciate ligament (ACL) rupture'), 'card 1 names the injury')
assert(!ACL_LEARN[0]?.paragraphs[0]?.includes('Lesson 5'), 'card 1 does not name the lecture slot')
const learnIds = ACL_LEARN.map((card) => card.id).join(',')
assert(
  learnIds === 'scenario,anatomy,mechanism,risks,assessment,tests,prehab,triad',
  `learn order follows the brief, got ${learnIds}`,
)
const joined = ACL_LEARN.map((card) => `${card.title} ${card.paragraphs.join(' ')}`).join('\n')
assert(joined.includes('Grade 1, suffered mild damage') && joined.includes('Grade 2, partial torn') && joined.includes('Grade 3, complete torn'), 'grades keep the slide wording')
assert(joined.includes('not shown torn'), 'the packed mesh is not described as torn')
assert(joined.includes('not a named patient’s story') || joined.includes("not a named patient's story"), 'soccer stills are not a patient story')
assert(joined.includes('prevents the thigh bone from moving forwards'), 'the SMA sentence stays on Learn')
assert(joined.includes('not an official answer'), 'the SMA sentence is marked as a source, not an official')
assert(joined.includes('70–80%') && joined.includes('femoral adduction, knee abduction, and ankle eversion'), 'mechanism keeps the lecture labels')
assert(joined.includes('point of no return'), 'the later table is named')
assert(!joined.includes('hip flexion, hip adduction'), 'the point-of-no-return table is not dumped into the card')
assert(joined.includes('poor hamstring strength relative to quadriceps') && joined.includes('genetic predisposition'), 'risk lists stay with the lecture')
assert(joined.includes('Lachman test (most sensitive/specific)') && joined.includes('Anterior Drawer'), 'assessment names both tests')
assert(joined.includes('20°–30°') && joined.includes('educomonlinece.com'), 'Lachman keeps the figure and its credit')
assert(joined.includes('90°') && joined.includes('> 5 mm') && joined.includes('www.cpdo.com.au'), 'Anterior Drawer keeps the figure and its credit')
assert(joined.includes('soft end feel'), 'the slide 37 label stays')
assert(joined.includes('full knee extension range of motion'), 'prehab says range of motion')
assert(joined.includes('eliminate swelling') && joined.includes('regain 90% strength'), 'Melbourne pre-op goals stay, with the printed 90% figure')
assert(!joined.includes('week 18') && !joined.includes('Week 18'), 'the Aspetar week-18 list is not copied')
assert(joined.includes('unhappy triad') && joined.includes('medial meniscus'), 'the related injury stays on the last card')
assert(ACL_LEARN[1]?.paragraphs.some((p) => p.includes('Sports Medicine Australia’s ACL fact sheet')), 'card 2 cites the fact sheet')
const hrefs = ACL_SOURCE_LINKS.map((link) => link.href).join(' ')
assert(hrefs.includes('https://sma.org.au/resources/injury-fact-sheets/acl-injury-2/'), 'sources name the SMA fact sheet')
assert(hrefs.includes('https://melbourneaclguide.com/docs/ACL_Guide.pdf'), 'sources name the Melbourne guide')
assert(hrefs.includes('https://www.aspetar.com/en/professionals/aspetar-clinical-guidelines/acl-rehabilitation-protocol'), 'sources name the Aspetar protocol')
assert(ACL_SOURCE_LINKS.length === 3, 'the sources line names only those three items')
assert(!joined.includes('Brukner'), 'Brukner & Khan is not named on this case')

const quizIds = ACL_QUIZ.map((step) => step.id).join(',')
assert(
  quizIds === 'type-ligament,tap-acl,type-lachman,type-drawer,type-grade,type-mechanism,type-risk,type-prehab,type-ready,type-triad',
  `quiz order follows the brief, got ${quizIds}`,
)

const typeOnly = ['type-ligament', 'type-lachman', 'type-drawer', 'type-prehab']
for (const id of typeOnly) {
  const step = typeStep(id)
  assert(quizAnswerMode(step) === 'type', `${id} is type-it`)
  assert(!step.choices || step.choices.length === 0, `${id} has no choice list`)
}
const choiceIds = ['type-grade', 'type-mechanism', 'type-risk', 'type-ready', 'type-triad']
const lockedChoices: Record<string, readonly string[]> = {
  'type-grade': ['Grade 3', 'Grade 1', 'Grade 2'],
  'type-mechanism': [
    'non-contact (70-80%): deceleration, cutting, or landing with poor dynamic alignment',
    'contact only: a direct blow to the knee, often with a valgus force',
    'a sudden force to the outside of the planted knee (the unhappy triad mechanism)',
  ],
  'type-risk': ['poor hamstring strength relative to quadriceps', 'previous ACL injury', 'genetic predisposition'],
  'type-ready': [
    'less swelling, full knee extension range of motion, good quadriceps strength, and better movement control',
    'a Melbourne Return to Sport Score of 95 or more',
    'isokinetic strength already above 80% limb symmetry',
  ],
  'type-triad': [
    'anterior cruciate ligament, medial collateral ligament, and the medial meniscus',
    'anterior cruciate ligament, lateral collateral ligament, and the lateral meniscus',
    'posterior cruciate ligament, medial collateral ligament, and the patellar tendon',
  ],
}
for (const id of choiceIds) {
  const step = typeStep(id)
  assert(quizAnswerMode(step) === 'choice', `${id} is tap-only choice`)
  assert(JSON.stringify(step.choices) === JSON.stringify(lockedChoices[id]), `${id} keeps the locked list`)
  assert(step.choices?.[0] === step.official, `${id} official is the first stored choice, before display shuffle`)
  assert(!step.choices?.some((choice) => choice === 'ROM' || choice.includes(' ROM')), `${id} does not display ROM as an official`)
}
assert(quizAnswerMode(tapStep('tap-acl')) === 'tap', 'Q2 is a structure tap')

const ligament = typeStep('type-ligament')
assert(ligament.official === 'anterior cruciate ligament', 'Q1 official is the mid-length name')
assert(!ligament.official.includes('ACL'), 'ACL is not the displayed official')
assert(aclTypeMatch(ligament, 'anterior cruciate ligament'), 'the full name matches')
assert(aclTypeMatch(ligament, 'ACL', 'confirm'), 'ACL is accepted only as an alias')
assert(aclTypeMatch(ligament, 'anterior cruciate', 'confirm'), 'anterior cruciate is an alias')
assert(!aclTypeMatch(ligament, 'posterior cruciate ligament', 'confirm'), 'PCL is not the official')
assert(aclTypeReject(ligament, 'posterior cruciate ligament', 'confirm')?.includes('lecture list'), 'PCL reveals the other ligament')
assert(aclTypeReject(ligament, 'medial collateral ligament', 'confirm')?.includes('anterior cruciate ligament'), 'MCL stays off the official')
assert(aclTypeReject(ligament, 'lateral collateral ligament', 'confirm')?.includes('anterior cruciate ligament'), 'LCL stays off the official')

const lachman = typeStep('type-lachman')
assert(lachman.official === 'Lachman test', 'Lachman official is the mid-length name')
assert(aclTypeMatch(lachman, "Lachman's test", 'confirm') && aclTypeMatch(lachman, 'Lachman', 'confirm'), 'Lachman aliases stay')
assert(!aclTypeMatch(lachman, 'Anterior Drawer', 'confirm'), 'Anterior Drawer is not the Lachman official')
assert(aclTypeReject(lachman, 'Anterior Drawer test', 'confirm')?.includes('most sensitive'), 'Anterior Drawer is the contrast, not a success')

const drawer = typeStep('type-drawer')
assert(drawer.official === 'Anterior Drawer test', 'Anterior Drawer official is the mid-length name')
assert(aclTypeMatch(drawer, 'anterior drawer', 'confirm'), 'anterior drawer is an alias')

const prehab = typeStep('type-prehab')
assert(prehab.official === 'Prehabilitation', 'prehab official is Prehabilitation')
assert(aclTypeMatch(prehab, 'prehab', 'confirm') && aclTypeMatch(prehab, 'ACL prehab', 'confirm'), 'Prehab aliases stay')
assert(!prehab.choices, 'prehab is type-it, not a choice list')

const ready = typeStep('type-ready')
assert(ready.official.includes('range of motion') && !ready.official.includes('ROM'), 'Q9 official spells range of motion')
assert(!ready.choices?.some((choice) => choice.includes('90%')), 'the Melbourne 90% figure is not a typable official')

const smaInQuiz = ACL_QUIZ.some((step) => {
  if (step.kind !== 'type') return false
  const bag = [step.official, ...step.aliases, ...(step.choices ?? [])].join(' ')
  return bag.includes('prevents the thigh bone') || bag.includes('moving forwards')
})
assert(!smaInQuiz, 'the SMA function sentence is not an official quiz answer')

const tap = tapStep('tap-acl')
assert(tap.accept.length === 1 && tap.accept[0] === 'acl', 'the official tap is the ACL')
assert(gradeAclTap(tap, 'acl').ok, 'a right ACL tap succeeds')
assert(!gradeAclTap(tap, 'other-side').ok, 'the left ACL is not a success')
assert(gradeAclTap(tap, 'other-side').message === 'That is the other knee. This case is the right knee.', 'wrong-side copy stays')
assert(!gradeAclTap(tap, 'pcl').ok && !gradeAclTap(tap, 'lcl').ok, 'PCL and LCL taps fail')
assert(!gradeAclTap(tap, 'medial-meniscus').ok && !gradeAclTap(tap, 'lateral-meniscus').ok, 'either meniscus tap fails')
assert(classifyAclMesh('acl_r') === 'acl', 'acl_r is the official structure')
assert(classifyAclMesh('acl_l') === 'other-side', 'acl_l is the other knee')
assert(classifyAclMesh('pcl_r') === 'pcl', 'pcl_r is not the ACL')

assert(revisionId('acl', 'learn') === 'acl-learn' && revisionId('acl', 'quiz') === 'acl-quiz', 'revision ids match the buttons')
assert(
  !shouldResumeIdleSpinAfterControlsEnd({ disposed: false, viewMode: false, ankleCase: false, kneeCase: true, targetCount: 0 }),
  'the knee case does not resume the menu spin',
)

const attribution = readFileSync(new URL('../public/models/ATTRIBUTION.md', import.meta.url), 'utf8')
assert(attribution.includes('anterior cruciate ligament') && attribution.includes('CC BY-SA'), 'the packed ACL keeps its Open3D credit')
assert(!mainSrc.includes('acl_replacement') && !mainSrc.includes('inflateGeometry'), 'this case does not pack or inflate a replacement ACL')

if (failed > 0) {
  console.error(`${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`acl rupture: ${passed} passed`)
