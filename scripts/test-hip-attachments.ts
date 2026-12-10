/**
 * Hip origin footprints: the approved 16-mesh pack, English names, and
 * the same type-it / tap-only split the bone drill already uses.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  ATTACHMENT_TYPE_MAX_CHARS,
  HIP_ATTACHMENTS,
  ORIGIN_PAINT,
  attachmentAnswerMode,
  attachmentLearnerText,
  attachmentMeshNames,
  hipAttachmentById,
  matchAttachmentPrompt,
  originPaintForMesh,
} from '../src/data/hipAttachments.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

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

function glbJson(path: string): { accessors?: { type?: string; min?: number[]; max?: number[] }[]; nodes?: { name?: string }[] } {
  const buf = readFileSync(path)
  const jsonLen = buf.readUInt32LE(12)
  const raw = buf.subarray(20, 20 + jsonLen).toString('utf8')
  return JSON.parse(raw)
}

function positionBounds(path: string): { min: number[]; max: number[] } {
  const json = glbJson(path)
  const acc = json.accessors?.find((item) => item.type === 'VEC3' && item.min && item.max)
  if (!acc?.min || !acc.max) throw new Error(`no position bounds in ${path}`)
  return { min: acc.min, max: acc.max }
}

const EXPECTED: Record<string, { muscle: string; site: string }> = {
  iliacus: { muscle: 'iliacus', site: 'iliac fossa' },
  biceps_femoris_long: { muscle: 'long head of biceps femoris', site: 'ischial tuberosity' },
  semimembranosus: { muscle: 'semimembranosus', site: 'ischial tuberosity' },
  semitendinosus: { muscle: 'semitendinosus', site: 'ischial tuberosity' },
  sartorius: { muscle: 'sartorius', site: 'anterior superior iliac spine' },
  gluteus_maximus: { muscle: 'gluteus maximus', site: 'posterior ilium' },
  gluteus_medius: { muscle: 'gluteus medius', site: 'gluteal surface of ilium' },
  gluteus_minimus: { muscle: 'gluteus minimus', site: 'gluteal surface of ilium' },
}

assert(HIP_ATTACHMENTS.length === 8, `expected 8 attachments, got ${HIP_ATTACHMENTS.length}`)
assert(attachmentMeshNames().length === 16, 'expected 16 origin meshes')

const meshNames = attachmentMeshNames()
assert(new Set(meshNames).size === meshNames.length, 'origin mesh names must be unique')
for (const name of meshNames) {
  assert(/_l$|_r$/.test(name), `${name} should name a side`)
  assert(!/rectus|tfl|tensor|adductor|add_mag/i.test(name), `${name} is not an approved footprint`)
}

for (const [id, expected] of Object.entries(EXPECTED)) {
  const row = hipAttachmentById(id)
  assert(!!row, `missing ${id}`)
  if (!row) continue
  assert(row.muscleName === expected.muscle, `${id} muscle name`)
  assert(row.siteName === expected.site, `${id} site name`)
  assert(row.meshNames.length === 2, `${id} should have both sides`)
  assert(row.meshNames.some((name) => name.endsWith('_l')) && row.meshNames.some((name) => name.endsWith('_r')), `${id} sides`)
  assert(row.prompts.length === 2, `${id} asks muscle then site`)
  assert(row.prompts[0]?.ask === 'muscle' && row.prompts[0].official === expected.muscle, `${id} muscle prompt`)
  assert(row.prompts[1]?.ask === 'site' && row.prompts[1].official === expected.site, `${id} site prompt`)
  for (const item of row.prompts) {
    const mode = attachmentAnswerMode(item.official)
    assert(mode === (item.official.length > ATTACHMENT_TYPE_MAX_CHARS ? 'choice' : 'type'), `${item.official} type band`)
    if (mode === 'choice') {
      assert(item.choices?.includes(item.official) === true, `${item.official} is one of its choices`)
      assert((item.choices?.length ?? 0) >= 2, `${item.official} has distractors`)
    } else {
      assert(item.choices == null, `${item.official} stays type-it`)
    }
    assert(matchAttachmentPrompt(item, item.official), `${item.official} matches itself`)
  }
}

const longHead = hipAttachmentById('biceps_femoris_long')!
assert(matchAttachmentPrompt(longHead.prompts[0]!, 'biceps femoris') === false, 'biceps femoris alone is not the long head')
assert(matchAttachmentPrompt(longHead.prompts[1]!, 'ischial tuberosity'), 'tuberosity is type-it')

const glutMax = hipAttachmentById('gluteus_maximus')!
assert(glutMax.siteName === 'posterior ilium', 'gluteus maximus site')
assert(/sacrum/i.test(glutMax.limit ?? ''), 'gluteus maximus limit names the sacrum')
assert(!/sacrum/i.test(glutMax.siteName), 'the taught site is the ilium')

const learner = attachmentLearnerText()
assert(!/fossa iliaca|tuber ischiadicum|musculus|HPHS|AIIS|ASIS/i.test(learner), 'no Latin, course codes, or abbreviations')

const manifest = JSON.parse(readFileSync(join(root, 'public/models/extra/attachments/manifest.json'), 'utf8')) as string[]
assert(manifest.length === 16, 'manifest lists 16 files')
const manifestBases = manifest.map((path) => path.split('/').pop()?.replace(/\.glb$/, '') ?? '')
assert(
  manifestBases.every((name) => meshNames.includes(name)) && meshNames.every((name) => manifestBases.includes(name)),
  'manifest matches the catalog',
)

const hips = {
  l: positionBounds(join(root, 'public/models/extra/hip_l.glb')),
  r: positionBounds(join(root, 'public/models/extra/hip_r.glb')),
}
const margin = 20
for (const name of meshNames) {
  const side = name.endsWith('_r') ? 'r' : 'l'
  const box = positionBounds(join(root, `public/models/extra/attachments/${name}.glb`))
  const hip = hips[side]
  const overlaps =
    box.min[0] <= hip.max[0] + margin &&
    box.max[0] >= hip.min[0] - margin &&
    box.min[1] <= hip.max[1] + margin &&
    box.max[1] >= hip.min[1] - margin &&
    box.min[2] <= hip.max[2] + margin &&
    box.max[2] >= hip.min[2] - margin
  assert(overlaps, `${name} sits on the packed ${side} hip ${JSON.stringify(box)}`)
  const json = glbJson(join(root, `public/models/extra/attachments/${name}.glb`))
  assert(json.nodes?.[0]?.name === name, `${name} glb node name`)
}

const attribution = readFileSync(join(root, 'public/models/ATTRIBUTION.md'), 'utf8')
assert(attribution.includes('Hip origin footprints'), 'attribution section')
assert(/CC BY-SA 4\.0/.test(attribution), 'CC BY-SA credit')
assert(/adductor magnus/i.test(attribution) && /rectus femoris/i.test(attribution), 'exclusions are recorded')

const main = readFileSync(join(root, 'src/main.ts'), 'utf8')
assert(main.includes('data-subject="attachments"'), 'attachments drill card')
assert(main.includes('data-view-subject="attachments"'), 'attachments view filter')
assert(main.includes("scene.setSubject('attachments')"), 'drill uses the attachment subject')

const viewFilters = main.slice(main.indexOf('id="view-filters"'), main.indexOf('id="view-panel"'))
assert(!viewFilters.includes('data-look'), 'View has no X-ray / Solid toggle')
assert(main.includes('id="quiz-look"'), 'drills keep the X-ray / Solid toggle')
assert(main.includes('framePackedHipOrigins'), 'entering Attachments frames the hip origins')
for (const row of HIP_ATTACHMENTS) {
  assert(/^Origin of /i.test(row.summary), `${row.id} card says Origin`)
  assert(originPaintForMesh(row.meshNames[0]!).color === ORIGIN_PAINT.color, `${row.id} uses the origin hue`)
}
assert(ORIGIN_PAINT.color === 0x7e7bff && ORIGIN_PAINT.emissive === 0x2a2870, 'origin hue is violet')
const tokens = readFileSync(join(root, 'src/tokens.css'), 'utf8')
assert(tokens.includes('--pin-origin: #7E7BFF;'), 'origin pill is violet')
assert(tokens.includes('--pin-origin-ink: #12102A;'), 'origin ink is the violet dark')
assert(tokens.includes('--pin-insertion: #6ED0C6;'), 'insertion teal stays')
const scene = readFileSync(join(root, 'src/scene/ThoraxScene.ts'), 'utf8')
assert(scene.includes('polygonOffsetFactor = -16') && scene.includes('polygonOffsetUnits = -24'), 'origin polygon offset is -16 / -24')
assert(scene.includes('mat.side = THREE.FrontSide'), 'origin films are front faces only')
assert(!scene.includes('syncItDepthHelpers'), 'the mid-thigh depth helper is gone')
assert(!scene.includes('ghostForFootprint'), 'a selected muscle with a footprint stays highlighted')
assert(scene.includes("name === 'it_tract_l'") && scene.includes('mat.opacity = 1'), 'the IT tract is solid in Attachments browse')
assert(/Origin of semitendinosus on the ischial tuberosity/.test(hipAttachmentById('semitendinosus')!.summary), 'semitendinosus is marked as an origin')

if (failed > 0) {
  console.error(`\n${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`hip attachments: ${passed} passed`)
