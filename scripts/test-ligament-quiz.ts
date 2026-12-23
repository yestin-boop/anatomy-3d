/**
 * Ligaments drill: every packed ligament, short names type-it, long names tap choices.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
import { ligamentPromptClearance } from '../src/scene/framing.ts'
import { attachmentAnswerMode, promptMode } from '../src/data/hipAttachments.ts'
import {
  ligamentMeaning,
  ligamentQuizItems,
  packedLigaments,
} from '../src/data/ligamentQuiz.ts'
import { TISSUE } from '../src/data/tissue.ts'
import { getTissueView } from '../src/data/viewInfo.ts'
import { quizContextLabel, startButtonLabel } from '../src/ui/quizHud.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const main = readFileSync(path.join(root, 'src/main.ts'), 'utf8')
const scene = readFileSync(path.join(root, 'src/scene/ThoraxScene.ts'), 'utf8')

const packed = packedLigaments()
const items = ligamentQuizItems()
assert.equal(items.length, packed.length)
assert.equal(items.length, 24, 'every packed ligament is in the drill')
assert.ok(!TISSUE.filter((row) => row.kind !== 'ligament').some((row) => items.some((item) => item.id === row.id)))

const ids = items.map((item) => item.id)
for (const id of [
  'atfl',
  'cfl',
  'ptfl',
  'aitfl',
  'pitfl',
  'trans_tibfib',
  'deltoid_ligament',
  'cervical_ligament',
  'interosseous_talocalcaneal',
  'posterior_talocalcaneal',
  'medial_talocalcaneal',
  'long_plantar',
  'spring_ligament',
  'bifurcate',
  'dorsal_tarsometatarsal',
  'plantar_tarsometatarsal',
  'cuneometatarsal_interosseous',
  'acl',
  'pcl',
  'lcl',
  'ischiofemoral',
  'iliofemoral_descending',
  'transverse_acetabular',
  'sacrospinous',
]) {
  assert.ok(ids.includes(id), id)
}

const names = new Set(items.map((item) => item.displayName))
for (const item of items) {
  const info = getTissueView(item.id)
  const card = [info?.description, info?.attachments, info?.features].join(' ')
  assert.equal(item.displayName, TISSUE.find((row) => row.id === item.id)?.displayName)
  assert.ok(item.hint.length > 20, item.id + ' hint')
  assert.ok(card.includes(item.hint), item.id + ' hint is not from the View card')
  assert.ok(!/\b(EXSC|KINE|mal30|zhip)\b/i.test(item.hint + ' ' + item.displayName))
  assert.equal(promptMode(item.prompt), attachmentAnswerMode(item.displayName))
  assert.equal(item.prompt.ask, 'ligament')
  assert.equal(item.prompt.official, item.displayName)
  assert.ok(item.meshNames.some((name) => name.endsWith('_l')) && item.meshNames.some((name) => name.endsWith('_r')))
  if (attachmentAnswerMode(item.displayName) === 'type') {
    assert.ok(item.displayName.length <= 22, item.displayName)
    assert.equal(item.prompt.choices, undefined)
  } else {
    assert.ok(item.displayName.length > 22, item.displayName)
    const choices = item.prompt.choices ?? []
    assert.ok(choices.includes(item.displayName))
    assert.ok(choices.length >= 3)
    for (const choice of choices) assert.ok(names.has(choice), choice)
  }
}

assert.equal(
  items.find((item) => item.id === 'deltoid_ligament')!.hint,
  'It resists eversion and lateral displacement of the talus.',
)
assert.equal(
  items.find((item) => item.id === 'iliofemoral_descending')!.hint,
  'It is the strongest ligament of the hip and limits extension.',
)
assert.ok(!items.find((item) => item.id === 'deltoid_ligament')!.hint.toLowerCase().includes('deltoid'))
assert.ok(!items.find((item) => item.id === 'iliofemoral_descending')!.hint.toLowerCase().includes('iliofemoral'))

assert.deepEqual(
  ligamentPromptClearance({
    canvasBottom: 900,
    promptTop: 520,
    promptBottom: 860,
    promptLeft: 340,
    promptRight: 1100,
    bandTop: 180,
    bandBottom: 720,
    bandLeft: 640,
    bandRight: 800,
    chromeBottom: 56,
  }),
  { lift: 0, bottom: 900 - 520 + 10 },
)
assert.deepEqual(
  ligamentPromptClearance({
    canvasBottom: 900,
    promptTop: 500,
    promptBottom: 860,
    promptLeft: 340,
    promptRight: 1100,
    bandTop: 300,
    bandBottom: 520,
    bandLeft: 640,
    bandRight: 800,
    chromeBottom: 56,
  }),
  { lift: 30, bottom: 0 },
)
assert.deepEqual(
  ligamentPromptClearance({
    canvasBottom: 900,
    promptTop: 640,
    promptBottom: 860,
    promptLeft: 340,
    promptRight: 1100,
    bandTop: 280,
    bandBottom: 560,
    bandLeft: 640,
    bandRight: 800,
    chromeBottom: 56,
  }),
  { lift: 0, bottom: 0 },
)

assert.equal(promptMode(items.find((item) => item.id === 'deltoid_ligament')!.prompt), 'type')
assert.equal(promptMode(items.find((item) => item.id === 'iliofemoral_descending')!.prompt), 'choice')
assert.equal(promptMode(items.find((item) => item.id === 'transverse_acetabular')!.prompt), 'choice')
assert.equal(items.find((item) => item.id === 'transverse_acetabular')!.view, 'medial')
assert.equal(
  items.find((item) => item.id === 'iliofemoral_descending')!.displayName,
  'iliofemoral ligament, descending part',
)

const meaning = ligamentMeaning('atfl')
assert.ok(getTissueView('atfl')!.description.includes(meaning))

assert.ok(main.includes('data-subject="ligaments"'), 'Ligaments drill card')
assert.ok(main.includes('id="subject-ligaments"'))
assert.ok(main.includes("setSubjectAsync('ligaments')"))
assert.ok(main.includes("state.subject === 'ligaments'"))
assert.ok(scene.includes("subject === 'ligaments'"))
assert.ok(scene.includes('quizLigamentPaint'))
assert.ok(main.includes('quizLigamentPaint'))
assert.ok(scene.includes('await this.ensureLigamentsLoaded()'))
const ligamentLoad = scene.slice(
  scene.indexOf('private async loadLigamentsInternal'),
  scene.indexOf('private async loadTendonsInternal'),
)
assert.equal(ligamentLoad.includes('tendons/manifest'), false)
assert.equal(ligamentLoad.includes('tissue/manifest'), false)
assert.ok(scene.includes('this.ensureTendonsLoaded()'))
assert.ok(main.includes("setSubjectAsync('attachments')"))
assert.ok(scene.includes("setSubjectAsync(subject: 'bones' | 'muscles' | 'attachments' | 'ligaments' | 'landmarks')"))
assert.ok(scene.includes("if (subject === 'attachments') await this.ensureAttachmentsLoaded()"))
assert.ok(scene.includes("if (subject === 'landmarks') await this.ensureLandmarksLoaded()"))
const firstLoad = scene.slice(scene.indexOf('async load('), scene.indexOf('private async ingestGlb'))
assert.equal(firstLoad.includes('muscles/manifest'), false, 'first screen does not fetch the muscle manifest')
assert.equal(firstLoad.includes('attachments/manifest'), false, 'first screen does not fetch the attachment manifest')
assert.equal(firstLoad.includes('landmarks/manifest'), false, 'first screen does not fetch the landmark manifest')
const landmarkLoad = scene.slice(
  scene.indexOf('private async loadLandmarksInternal'),
  scene.indexOf('private inflateLoadedLigaments'),
)
assert.equal(landmarkLoad.includes('attachments/manifest'), false, 'landmarks drill does not load attachment films')
const attachmentLoad = scene.slice(
  scene.indexOf('private async loadAttachmentsInternal'),
  scene.indexOf('private async loadLandmarksInternal'),
)
assert.equal(attachmentLoad.includes('landmarks/manifest'), false, 'attachments drill does not load landmark discs')
const enterView = scene.slice(scene.indexOf('async enterView'), scene.indexOf('exitView'))
assert.equal(enterView.includes('ensureAttachmentsLoaded'), false, 'opening View does not wait on attachment films')
assert.equal(enterView.includes('ensureLandmarksLoaded'), false, 'opening View does not wait on landmark discs')
const setViewSelection = scene.slice(scene.indexOf('  setViewSelection('), scene.indexOf('  /** One WebGL plus label pass'))
assert.ok(setViewSelection.includes('ensureViewDrawnOrigins'), 'a muscle selection loads the attachment films it draws')
assert.ok(
  setViewSelection.indexOf('ensureViewDrawnOrigins') < setViewSelection.lastIndexOf('placeStoredSelectionMarkers'),
  'footprint labels are placed again after the attachment meshes exist',
)
assert.ok(scene.includes('placeFootprintLabel'), 'packed footprint labels stay on the attachment patches')
assert.ok(enterView.includes('ensureMusclesLoaded'))
assert.ok(enterView.includes('ensureTissueLoaded'))
assert.equal(scene.includes('Warm muscles'), false)
assert.equal(startButtonLabel(24, 'ligaments'), 'Start · 24 ligaments')
assert.equal(startButtonLabel(1, 'ligaments'), 'Start · 1 ligament')
assert.equal(
  quizContextLabel({ viewing: false, subject: 'ligaments', activity: 'see' }),
  'Ligaments · see it',
)
assert.equal(
  quizContextLabel({ viewing: false, subject: 'ligaments', activity: 'hint' }),
  'Ligaments · hint',
)
assert.equal(
  quizContextLabel({ viewing: false, subject: 'ligaments', activity: 'memory' }),
  'Ligaments · memory',
)

console.log('ligament quiz: ok', items.length, 'ligaments')
