/**
 * Selected-structure view options: label placement, which films draw, and the card.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { INSERTION_PAINT, ORIGIN_PAINT } from '../src/data/hipAttachments.ts'
import {
  contextIsDimmed,
  footprintOnTop,
  isolateKeepNames,
  landmarkMarkerShown,
  originFilmVisible,
  selectionHasAttachments,
} from '../src/data/selectionView.ts'
import {
  clampInto,
  insideRect,
  labelClearance,
  layoutLabels,
  placedLabels,
} from '../src/scene/labelLayout.ts'

const root = join(import.meta.dirname, '..')
let passed = 0
let failed = 0

function assert(cond: boolean, message: string): void {
  if (cond) passed += 1
  else {
    failed += 1
    console.error(`FAIL ${message}`)
  }
}

const phone = { left: 8, top: 88, right: 422, bottom: 640 }

const clippedInsertion = {
  left: -70,
  top: 300,
  right: 250,
  bottom: 328,
  kind: 'insertion' as const,
}
const crowdedOrigin = {
  left: 40,
  top: 292,
  right: 310,
  bottom: 320,
  kind: 'origin' as const,
}

const nudges = layoutLabels([crowdedOrigin, clippedInsertion], phone, 8)
const placed = placedLabels([crowdedOrigin, clippedInsertion], nudges)
assert(placed.every((box) => insideRect(box, phone)), `labels stay inside the phone band ${JSON.stringify(placed)}`)
assert(labelClearance(placed[0]!, placed[1]!) >= 8, `origin and insertion stay apart ${labelClearance(placed[0]!, placed[1]!)}`)
assert(
  placed[0]!.kind === 'origin' && placed[0]!.bottom <= placed[1]!.top,
  'origin sits above the insertion',
)

const already = { left: 40, top: 120, right: 180, bottom: 148, kind: 'origin' as const }
const still = clampInto(already, phone)
assert(still.dx === 0 && still.dy === 0, 'a label already inside is not moved')

const wide = { left: -40, top: 200, right: 280, bottom: 228, kind: 'insertion' as const }
const wideNudge = clampInto(wide, phone)
const widePlaced = { ...wide, left: wide.left + wideNudge.dx, right: wide.right + wideNudge.dx }
assert(widePlaced.left >= phone.left && widePlaced.right <= phone.right, 'a label cut off at the left edge is pulled in')

const insertionOnPatch = {
  left: 8,
  top: 300,
  right: 341,
  bottom: 322,
  kind: 'insertion' as const,
  avoid: [{ left: 12, top: 292, right: 78, bottom: 328 }],
}
const originOffPatch = {
  left: 150,
  top: 220,
  right: 385,
  bottom: 242,
  kind: 'origin' as const,
  avoid: [{ left: 200, top: 260, right: 390, bottom: 340 }],
}
const cleared = placedLabels(
  [originOffPatch, insertionOnPatch],
  layoutLabels([originOffPatch, insertionOnPatch], phone, 8),
)
assert(cleared.every((box) => insideRect(box, phone)), `labels stay on screen off the patches ${JSON.stringify(cleared)}`)
assert(labelClearance(cleared[0]!, cleared[1]!) >= 8, 'labels stay apart after leaving their patches')
for (const box of cleared) {
  for (const patch of box.avoid ?? []) {
    const overlapX = Math.min(box.right, patch.right) - Math.max(box.left, patch.left)
    const overlapY = Math.min(box.bottom, patch.bottom) - Math.max(box.top, patch.top)
    assert(overlapX <= 0 || overlapY <= 0, `${box.kind} label stays off its patch`)
  }
}

const kept = isolateKeepNames({ kind: 'muscle', id: 'supraspinatus', side: 'l' })
assert(kept.includes('scapula_l') && kept.includes('humerus_l'), `supraspinatus keeps its bones ${kept.join(',')}`)
assert(!kept.includes('scapula_r') && !kept.includes('humerus_r'), 'the other shoulder stays out of isolate')
assert(!kept.some((name) => name.startsWith('origin_') || name.startsWith('insertion_')), 'films are not reseated as keep meshes')

const hip = isolateKeepNames({ kind: 'attachment', id: 'gluteus_maximus', side: 'l' })
assert(hip.includes('glut_max_l'), `a hip attachment keeps its muscle ${hip.join(',')}`)
const hipMuscle = isolateKeepNames({ kind: 'muscle', id: 'gluteus_maximus', side: 'l' })
assert(hipMuscle.includes('hip_l'), `gluteus maximus keeps the hip bone ${hipMuscle.join(',')}`)

assert(selectionHasAttachments({ kind: 'muscle', id: 'supraspinatus', side: 'l' }), 'supraspinatus has attachments')
assert(!selectionHasAttachments({ kind: 'bone', id: 'femur', side: 'l' }), 'a bone has no attachment toggle')
assert(selectionHasAttachments({ kind: 'attachment', id: 'gluteus_maximus', side: 'l' }), 'one attachment can toggle its film')

assert(
  contextIsDimmed({ hasSelection: true, selected: false, mode: 'focus', hideSelected: false, related: false }),
  'focus dims surroundings',
)
assert(
  !contextIsDimmed({ hasSelection: true, selected: true, mode: 'focus', hideSelected: false, related: false }),
  'the selected structure stays solid',
)
assert(
  !contextIsDimmed({ hasSelection: true, selected: false, mode: 'full', hideSelected: false, related: false }),
  'full context does not dim',
)
assert(
  !contextIsDimmed({ hasSelection: true, selected: false, mode: 'focus', hideSelected: true, related: true }),
  'hiding the muscle leaves its bones readable',
)

assert(
  originFilmVisible({
    selected: true,
    browsing: true,
    muscleSelection: true,
    showAttachments: true,
    oppositeHidden: false,
  }),
  'a selected muscle shows its own film',
)
assert(
  !originFilmVisible({
    selected: false,
    browsing: true,
    muscleSelection: true,
    showAttachments: true,
    oppositeHidden: false,
  }),
  'a selected muscle hides other films',
)
assert(
  originFilmVisible({
    selected: false,
    browsing: true,
    muscleSelection: false,
    showAttachments: true,
    oppositeHidden: false,
  }),
  'attachment browse with nothing selected still shows every film',
)
assert(
  originFilmVisible({
    selected: true,
    browsing: true,
    muscleSelection: false,
    showAttachments: true,
    oppositeHidden: false,
  }),
  'selecting one attachment keeps that film',
)
assert(
  !originFilmVisible({
    selected: false,
    browsing: true,
    muscleSelection: false,
    showAttachments: true,
    oppositeHidden: false,
    attachmentRowSelected: true,
  }),
  'one selected attachment hides the other films',
)
assert(
  originFilmVisible({
    selected: true,
    browsing: true,
    muscleSelection: false,
    showAttachments: true,
    oppositeHidden: false,
    attachmentRowSelected: true,
  }),
  'one selected attachment keeps its own film',
)
assert(
  !originFilmVisible({
    selected: true,
    browsing: true,
    muscleSelection: false,
    showAttachments: false,
    oppositeHidden: false,
    attachmentRowSelected: true,
  }),
  'attachments off hides the selected attachment film',
)
assert(
  !originFilmVisible({
    selected: true,
    browsing: false,
    muscleSelection: true,
    showAttachments: false,
    oppositeHidden: false,
  }),
  'attachments off hides the selected film',
)
assert(
  footprintOnTop({ selected: true, muscleSelection: true, showAttachments: true, hideSelected: false }),
  'the film draws over the solid muscle',
)
assert(
  !footprintOnTop({ selected: true, muscleSelection: true, showAttachments: true, hideSelected: true }),
  'hiding the muscle seats the film on the bone',
)

assert(ORIGIN_PAINT.color === 0x7e7bff, 'origin stays violet')
assert(INSERTION_PAINT.color === 0x6ed0c6, 'insertion stays teal')

assert(landmarkMarkerShown('landmark_tibial_tuberosity_l', true), 'Landmarks on keeps the disc')
assert(landmarkMarkerShown('landmark_tibial_tuberosity_r', true), 'both sides stay when Landmarks is on')
assert(!landmarkMarkerShown('landmark_inferior_angle_of_scapula_l', false), 'Landmarks off hides every landmark disc')
assert(landmarkMarkerShown('origin_gluteus_maximus_l', false), 'an origin film stays when Landmarks is off')
assert(landmarkMarkerShown('insertion_biceps_brachii_l', false), 'an insertion film stays when Landmarks is off')
assert(landmarkMarkerShown('iliofemoral_desc_l', false), 'a ligament is not treated as a landmark disc')

const main = readFileSync(join(root, 'src/main.ts'), 'utf8')
const card = main.slice(main.indexOf('id="view-card"'), main.indexOf('id="view-facts"'))
assert(card.includes('>Focus<') && card.includes('>Isolate<'), 'the selection card offers Focus and Isolate')
assert(card.includes('>Hide<') && card.includes('>Attachments<'), 'the selection card offers Hide and Attachments')
assert(!/EXSC|KINE|\b\d{3}\b/.test(card), 'the selection card has no course name or code')
const filters = main.slice(main.indexOf('id="view-filters"'), main.indexOf('id="view-panel"'))
assert(filters.includes('data-view-subject="both"'), 'Both stays')
assert(filters.includes('data-view-subject="bones"'), 'Bones stays')
assert(filters.includes('data-view-subject="muscles"'), 'Muscles stays')
assert(filters.includes('data-view-subject="attachments"'), 'Attachments filter stays')
assert(filters.includes('data-view-layer="all"') && filters.includes('data-view-layer="deep"'), 'All / Mid / Deep stay')
assert(filters.includes('id="btn-view-cartilage"') && filters.includes('id="btn-view-tissue"'), 'Cartilage and Tissue stay')
assert(filters.includes('id="btn-view-ligaments"'), 'Ligaments stays with Cartilage and Tissue')
assert(filters.includes('id="btn-view-landmarks" aria-pressed="true">Landmarks'), 'Landmarks chip starts on')
assert(
  filters.includes('aria-label="Cartilage, ligaments, tissue, and landmarks"'),
  'Landmarks shares the Cartilage chip group',
)
assert(!filters.includes('data-look'), 'View has no X-ray control')
assert(filters.includes('data-view-subject="both" aria-pressed="true"'), 'Both reports pressed')
assert(filters.includes('data-view-layer="all" aria-pressed="true"'), 'All reports pressed')
assert(
  main.includes("btn.setAttribute('aria-pressed', on ? 'true' : 'false')"),
  'a selected filter keeps its pressed state',
)

const scene = readFileSync(join(root, 'src/scene/ThoraxScene.ts'), 'utf8')
assert(scene.includes("name.startsWith('landmark_') ? { color: 0xf2b544, emissive: 0x6b4400 }"), 'landmark discs stay amber')
assert(scene.includes('landmarkMarkerShown(name, this.landmarksVisible)'), 'View hides landmark discs through the chip')
const viewPaint = scene.slice(scene.indexOf('private paintOriginInView'), scene.indexOf('private paintOrigin('))
const drillPaint = scene.slice(scene.indexOf('private paintOrigin('), scene.indexOf('setTarget('))
assert(viewPaint.includes('landmarkMarkerShown'), 'the View painter is the one that reads the chip')
assert(
  !drillPaint.includes('landmarksVisible') && !drillPaint.includes('landmarkMarkerShown'),
  'the bone landmark drill ignores the View chip',
)
assert(scene.includes('polygonOffsetFactor = -16') && scene.includes('polygonOffsetUnits = -24'), 'films are not moved, only offset')
assert(scene.includes('mat.side = THREE.FrontSide'), 'films stay front faces')
assert(scene.includes('opacity = dim ? this.fadedOpacity(name, VIEW_DIM_OPACITY_MUSCLE) : 1'), 'a selected muscle stays opaque')
assert(!scene.includes('ghostForFootprint'), 'a selected muscle is not ghosted')
const attribution = readFileSync(join(root, 'public/models/ATTRIBUTION.md'), 'utf8')
assert(/BodyParts3D/.test(attribution) && /Z-Anatomy/.test(attribution) && /CC BY-SA 4\.0/.test(attribution), 'attribution stays')

if (failed > 0) {
  console.error(`\n${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`view options: ${passed} passed`)
