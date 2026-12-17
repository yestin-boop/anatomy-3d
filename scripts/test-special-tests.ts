import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SPECIAL_TESTS, SPECIAL_VIEW_MODES, specialPoseAt } from '../src/data/specialTests.ts'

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

const EXPECTED = [
  'lachman',
  'anterior-drawer-knee',
  'valgus-0',
  'valgus-30',
  'mcmurray',
  'apley-compression',
  'thessaly',
  'patellar-grind',
  'ober',
  'hoffa',
  'anterior-drawer-ankle',
  'talar-tilt',
  'medial-talar-tilt',
  'squeeze',
  'external-rotation',
  'thompson',
  'windlass',
  'silfverskiold',
  'piano-key',
  'lisfranc-compression',
]
assert(SPECIAL_TESTS.length === EXPECTED.length, `expected ${EXPECTED.length} tests, got ${SPECIAL_TESTS.length}`)
assert(new Set(SPECIAL_TESTS.map((t) => t.id)).size === SPECIAL_TESTS.length, 'ids unique')
for (const id of EXPECTED) assert(SPECIAL_TESTS.some((t) => t.id === id), `${id} present`)
assert(SPECIAL_TESTS.filter((t) => t.region === 'knee').length === 10, '10 knee animations (valgus at 0 and 30)')
assert(SPECIAL_TESTS.filter((t) => t.region === 'foot-ankle').length === 10, '10 foot/ankle animations')
assert(
  SPECIAL_VIEW_MODES.map((m) => m.id).join(',') === 'close,isolate,only-bone,full',
  'view modes close/isolate/only-bone/full',
)

const FOLDERS = ['', 'ligaments/', 'tendons/', 'tissue/', 'cartilage/', 'muscles/']
function meshPacked(name: string): boolean {
  return FOLDERS.some((f) => existsSync(join(root, `public/models/extra/${f}${name}.glb`)))
}

for (const test of SPECIAL_TESTS) {
  assert(test.name.length > 0 && test.target.length > 0, `${test.id} named with target`)
  assert(test.procedure.length > 40, `${test.id} procedure from notes`)
  assert(test.positive.length > 20, `${test.id} positive finding`)
  assert(test.pivots.length >= 1, `${test.id} has a moving segment`)
  assert(test.keys.length >= 3, `${test.id} has keyframes`)
  assert(test.keys[0]!.u === 0 && test.keys[test.keys.length - 1]!.u === 1, `${test.id} keys span 0-1`)
  for (let i = 1; i < test.keys.length; i += 1) {
    assert(test.keys[i]!.u > test.keys[i - 1]!.u, `${test.id} keys increase`)
  }
  for (const key of test.keys) {
    assert(key.caption.length > 0, `${test.id} key caption`)
    assert(key.pose.length <= test.pivots.length, `${test.id} pose per pivot`)
  }
  // The animation must actually move something.
  let moved = false
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const { pose } = specialPoseAt(test, u)
    assert(pose.length === test.pivots.length, `${test.id} pose length at ${u}`)
    if (pose.some((t) => [...t.rot, ...t.move].some((v) => Math.abs(v) > 0.001))) moved = true
  }
  assert(moved, `${test.id} moves`)
  // Only packed meshes are referenced; nothing is invented.
  const referenced = new Set<string>([
    ...test.highlight,
    ...test.context,
    ...test.frame,
    ...test.pivots.flatMap((p) => [p.anchor, ...p.meshes]),
  ])
  for (const name of referenced) assert(meshPacked(name), `${test.id} mesh ${name} is packed`)
  assert(Boolean(test.focus) && meshPacked(test.focus!), `${test.id} close-view focus is packed`)
  assert((test.focusHalf ?? 0) >= 0.1 && (test.focusHalf ?? 1) <= 0.22, `${test.id} close view stays close`)
  for (const pivot of test.pivots) {
    if (pivot.parent !== undefined) assert(pivot.parent < test.pivots.length, `${test.id} parent pivot exists`)
  }
}

// Honest limits: no MCL, fat pad or plantar fascia mesh is packed.
for (const id of ['valgus-0', 'valgus-30', 'hoffa', 'windlass']) {
  const test = SPECIAL_TESTS.find((t) => t.id === id)!
  assert(Boolean(test.limit), `${id} states what is not shown`)
}

// Silfverskiöld dorsiflexes (negative X rotation of the foot), more with the
// knee flexed than with it straight.
{
  const silf = SPECIAL_TESTS.find((t) => t.id === 'silfverskiold')!
  const straight = specialPoseAt(silf, 0.25).pose[1]!
  const bent = specialPoseAt(silf, 0.78).pose[1]!
  assert(straight.rot[0] < -0.3, 'silfverskiold dorsiflexes with knee straight')
  assert(bent.rot[0] < straight.rot[0], 'silfverskiold dorsiflexes more with knee flexed')
}

// Visual QA locks: Ober extends (not flexes) the hip, Apley compression is
// axial, the patella is not buried by grind pressure, and the ACL does not
// ride the shank in Lachman / anterior drawer (it spiked out of the joint).
{
  const byId = (id: string) => SPECIAL_TESTS.find((t) => t.id === id)!
  assert(specialPoseAt(byId('ober'), 0.3).pose[0]!.rot[0] < 0, 'ober hip extends')
  const apley = specialPoseAt(byId('apley-compression'), 0.55).pose[0]!
  assert(apley.move[2] > 0.01 && apley.move[1] === 0, 'apley compression is axial')
  const grind = specialPoseAt(byId('patellar-grind'), 0.65).pose[0]!
  assert(grind.move[2] > -0.006 && grind.move[1] > 0, 'patellar grind patella stays visible')
  for (const id of ['lachman', 'anterior-drawer-knee']) {
    assert(
      !byId(id).pivots.some((pv) => pv.meshes.includes('acl_r')),
      `${id} ACL does not ride the shank`,
    )
  }
  for (const id of ['thompson', 'silfverskiold']) {
    assert(
      byId(id).highlight.join(',') === 'calcaneal_r',
      `${id} highlights the tendon only (calf muscles are unrigged)`,
    )
  }
}

if (failed > 0) {
  console.error(`\n${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`special tests: ${passed} passed`)
