import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BONE_LANDMARKS } from '../src/data/boneLandmarks.ts'
import { matchAttachmentPrompt, ATTACHMENT_TYPE_MAX_CHARS } from '../src/data/hipAttachments.ts'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let passed = 0, failed = 0
function assert(cond: unknown, msg: string): void {
  if (cond) { passed += 1; return }
  failed += 1; console.error(`FAIL  ${msg}`)
}
assert(BONE_LANDMARKS.length === 99, `expected 99 landmarks, got ${BONE_LANDMARKS.length}`)
const names = BONE_LANDMARKS.flatMap((r) => [...r.meshNames])
assert(names.length === 198 && new Set(names).size === 198, '198 unique landmark meshes')
const manifest = JSON.parse(readFileSync(join(root, 'public/models/extra/landmarks/manifest.json'), 'utf8')) as string[]
assert(manifest.length === 198, 'manifest lists 198 files')
for (const row of BONE_LANDMARKS) {
  assert(row.meshNames.length === 2 && row.meshNames[0]!.endsWith('_l') && row.meshNames[1]!.endsWith('_r'), `${row.id} both sides`)
  assert(row.prompt.ask === 'landmark' && row.prompt.official === row.name, `${row.id} prompt`)
  assert(matchAttachmentPrompt(row.prompt, row.name), `${row.id} matches itself`)
  if (row.name.length > ATTACHMENT_TYPE_MAX_CHARS) {
    assert(row.prompt.choices?.includes(row.name) === true, `${row.id} choices include official`)
  } else {
    assert(row.prompt.choices == null, `${row.id} stays type-it`)
  }
  for (const mesh of row.meshNames) {
    assert(existsSync(join(root, `public/models/extra/landmarks/${mesh}.glb`)), `${mesh} exists`)
    assert(manifest.includes(`/models/extra/landmarks/${mesh}.glb`), `${mesh} in manifest`)
  }
  for (const bone of row.boneMeshes) {
    assert(existsSync(join(root, `public/models/extra/${bone}.glb`)), `${row.id} bone ${bone} exists`)
  }
}
for (const id of ['landmark_spine_of_scapula','landmark_acromion','landmark_coracoid_process','landmark_greater_trochanter','landmark_ischial_tuberosity','landmark_tibial_tuberosity','landmark_deltoid_tuberosity']) {
  assert(BONE_LANDMARKS.some((r) => r.id === id), `${id} present`)
}
const scene = readFileSync(join(root, 'src/scene/ThoraxScene.ts'), 'utf8')
assert(scene.includes("if (subject === 'landmarks') await this.ensureLandmarksLoaded()"), 'landmark drill loads landmark discs')
assert(!scene.includes("subject === 'attachments' || subject === 'landmarks') await this.ensureOriginsLoaded()"), 'landmark drill does not share the attachment pack load')
if (failed > 0) { console.error(`\n${failed} failed, ${passed} passed`); process.exit(1) }
console.log(`bone landmarks: ${passed} passed`)
