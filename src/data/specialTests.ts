/**
 * Special-test animations for the knee and foot/ankle tests named in the
 * HPHS4107 notes (Lesson 5 Knee, Lesson 4 Foot & Ankle), plus the piano key
 * and Lisfranc compression tests from the learner's copy of the notes.
 *
 * The packed meshes are unrigged. Each test poses the existing right-side
 * bones (and the packed target ligament / cartilage / tendon, which rides
 * the moving segment) through the procedure in the notes. Angles and
 * translations are visual only where the notes give no figure; the notes'
 * own figures are used where they exist (valgus at 0° and 30°, ankle
 * anterior drawer at 20° plantarflexion, talar tilt at 90°).
 *
 * Model axes: +Y up, +Z anterior, patient right is −X (medial is +X on the
 * right limb). Knee flexion is +X rotation of the shank; right-foot
 * inversion is +Z rotation; external rotation of the right foot is −Y.
 *
 * Structures that are not packed are not invented: there is no medial
 * collateral ligament mesh and no plantar fascia mesh, so the valgus tests
 * show the medial joint opening and the windlass test highlights the packed
 * long plantar ligament instead. This is stated in each card.
 */
import type { AnatomicalView } from './anatomicalViews'
import { RIGHT_FOOT_BONES } from './ankleSprain'

export type SpecialViewMode = 'close' | 'isolate' | 'only-bone' | 'full'

export const SPECIAL_VIEW_MODES: readonly { id: SpecialViewMode; label: string }[] = [
  { id: 'close', label: 'Close view' },
  { id: 'isolate', label: 'Isolate' },
  { id: 'only-bone', label: 'Only bone' },
  { id: 'full', label: 'Full view' },
]

/** One moving segment: existing meshes parented to a pivot for the test. */
export type SpecialPivot = {
  /** Mesh whose box anchors the pivot. */
  anchor: string
  end: 'proximal' | 'distal' | 'center'
  /** Fraction of the anchor box width added to X. */
  midline?: number
  /** Existing meshes that ride this pivot. */
  meshes: readonly string[]
  /** Nest under an earlier pivot instead of the body. */
  parent?: number
}

/** Pivot transform at a keyframe: Euler radians XYZ and metres. */
export type SpecialTransform = {
  rot?: readonly [number, number, number]
  move?: readonly [number, number, number]
}

export type SpecialKey = {
  /** Unit time 0–1. Keys must start at 0, end at 1, and increase. */
  u: number
  /** One transform per pivot, in pivot order. Missing means identity. */
  pose: readonly SpecialTransform[]
  /** Short caption for this phase of the procedure. */
  caption: string
}

export type SpecialTest = {
  id: string
  name: string
  region: 'knee' | 'foot-ankle'
  /** Structure the test stresses, as named in the notes. */
  target: string
  /** Procedure from the notes, in the learner's terms. */
  procedure: string
  /** Positive finding from the notes. */
  positive: string
  /** Packed target meshes to highlight (right side). May be empty. */
  highlight: readonly string[]
  /** Bones kept solid around the target. */
  context: readonly string[]
  /** Meshes framed in close / isolate / only-bone views. */
  frame: readonly string[]
  view: AnatomicalView
  /** Mesh the close view centres on. Defaults to the first highlight. */
  focus?: string
  /** Half-extent in metres of the close-view box around the focus. */
  focusHalf?: number
  /**
   * Meshes whose full extent (not just the centre) is framed in close /
   * isolate / only-bone views, sampled across the procedure.
   */
  frameParts?: readonly string[]
  /** Hide the other (left) limb in close view, so no grey ghost leg shows. */
  hideLeft?: boolean
  pivots: readonly SpecialPivot[]
  keys: readonly SpecialKey[]
  /** Honest limit: a part of the test that cannot be shown. */
  limit?: string
}

const FOOT = RIGHT_FOOT_BONES
const SHANK: readonly string[] = ['tibia_r', 'fibula_r', ...FOOT]
const KNEE_CONTEXT: readonly string[] = ['femur_r', 'patella_r', 'tibia_r', 'fibula_r']
const ANKLE_CONTEXT: readonly string[] = ['tibia_r', 'fibula_r', ...FOOT]
const MENISCI: readonly string[] = ['med_meniscus_r', 'lat_meniscus_r']
const SYNDESMOSIS: readonly string[] = ['aitfl_r', 'pitfl_r', 'trans_tibfib_r']
const LISFRANC: readonly string[] = ['dorsal_tmt_r', 'plantar_tmt_r', 'cuneometatarsal_io_r']
/** Packed right ankle / foot ligaments, the flexor retinaculum and the Achilles tendon. */
const FOOT_SOFT: readonly string[] = [
  'atfl_r',
  'cfl_r',
  'deltoid_r',
  'ptfl_r',
  'aitfl_r',
  'pitfl_r',
  'trans_tibfib_r',
  'spring_r',
  'bifurcate_r',
  'cervical_talocalc_r',
  'io_talocalc_r',
  'post_talocalc_r',
  'med_talocalc_r',
  ...LISFRANC,
  'long_plantar_r',
  'flex_retinac_ankle_r',
  'calcaneal_r',
]
const FOREFOOT: readonly string[] = FOOT.filter(
  (n) => n.startsWith('metatarsal') || n.startsWith('phal_foot'),
)
const DEG = Math.PI / 180

/** Shank pivot at the knee, carrying the packed knee structures. */
function shankPivot(extra: readonly string[] = []): SpecialPivot {
  return {
    anchor: 'tibia_r',
    end: 'proximal',
    meshes: [...SHANK, ...MENISCI, ...extra],
  }
}

/** Foot pivot at the ankle mortise, carrying packed ankle ligaments. */
function footPivot(extra: readonly string[] = []): SpecialPivot {
  return { anchor: 'talus_r', end: 'center', meshes: [...FOOT, ...extra] }
}

export const SPECIAL_TESTS: readonly SpecialTest[] = [
  {
    id: 'lachman',
    name: 'Lachman test',
    region: 'knee',
    target: 'Anterior cruciate ligament (ACL)',
    procedure:
      'Knee slightly flexed (about 20–30°). Stabilise the femur and draw the proximal tibia anteriorly, feeling for anterior tibial shift and the end-feel. The notes call this the most sensitive/specific ACL test.',
    positive: 'Increased anterior tibial translation with a soft or absent end-feel, compared with the other side.',
    highlight: ['acl_r'],
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r', 'acl_r'],
    view: 'lateral',
    focus: 'acl_r',
    focusHalf: 0.15,
    pivots: [shankPivot()],
    keys: [
      { u: 0, pose: [{ rot: [25 * DEG, 0, 0] }], caption: 'Knee flexed about 25°, femur stabilised' },
      { u: 0.35, pose: [{ rot: [25 * DEG, 0, 0] }], caption: 'Hand behind the proximal tibia' },
      { u: 0.65, pose: [{ rot: [25 * DEG, 0, 0], move: [0, 0, 0.02] }], caption: 'Draw the tibia anteriorly' },
      { u: 0.85, pose: [{ rot: [25 * DEG, 0, 0], move: [0, 0, 0.02] }], caption: 'Feel the shift and end-feel' },
      { u: 1, pose: [{ rot: [25 * DEG, 0, 0] }], caption: 'Release and compare sides' },
    ],
  },
  {
    id: 'anterior-drawer-knee',
    name: 'Anterior drawer test (knee)',
    region: 'knee',
    target: 'Anterior cruciate ligament (ACL)',
    procedure:
      'Knee flexed to about 90° with the foot planted. Sit on / stabilise the foot and draw the proximal tibia anteriorly, observing anterior tibial shifting.',
    positive: 'Excess anterior tibial translation compared with the other side suggests ACL laxity.',
    highlight: ['acl_r'],
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r', 'acl_r'],
    view: 'lateral',
    focus: 'acl_r',
    focusHalf: 0.16,
    pivots: [shankPivot()],
    keys: [
      { u: 0, pose: [{ rot: [90 * DEG, 0, 0] }], caption: 'Knee flexed 90°, foot stabilised' },
      { u: 0.35, pose: [{ rot: [90 * DEG, 0, 0] }], caption: 'Hands around the proximal tibia' },
      { u: 0.65, pose: [{ rot: [90 * DEG, 0, 0], move: [0, 0, 0.022] }], caption: 'Draw the tibia anteriorly' },
      { u: 0.85, pose: [{ rot: [90 * DEG, 0, 0], move: [0, 0, 0.022] }], caption: 'Observe the anterior shift' },
      { u: 1, pose: [{ rot: [90 * DEG, 0, 0] }], caption: 'Release and compare sides' },
    ],
  },
  {
    id: 'valgus-0',
    name: 'Valgus stress test at 0°',
    region: 'knee',
    target: 'Medial collateral ligament (MCL), with capsule and cruciates in extension',
    procedure:
      'Knee in full extension (0°). Stabilise the thigh and apply a valgus force to the lower leg, opening the medial side of the joint. The notes test at 0° and at 30° of knee flexion.',
    positive: 'Pain indicates a sprain; medial joint opening (laxity) in extension suggests a more severe injury.',
    highlight: [],
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r'],
    view: 'anterior',
    focus: 'patella_r',
    focusHalf: 0.16,
    pivots: [shankPivot(['acl_r', 'pcl_r', 'lcl_r'])],
    keys: [
      { u: 0, pose: [{}], caption: 'Knee in full extension, 0°' },
      { u: 0.35, pose: [{}], caption: 'Stabilise the thigh' },
      { u: 0.65, pose: [{ rot: [0, 0, 7 * DEG] }], caption: 'Valgus force opens the medial joint' },
      { u: 0.85, pose: [{ rot: [0, 0, 7 * DEG] }], caption: 'Grade the medial opening' },
      { u: 1, pose: [{}], caption: 'Release' },
    ],
    limit: 'No MCL mesh is packed, so the animation shows the medial joint opening only; no ligament mesh is invented.',
  },
  {
    id: 'valgus-30',
    name: 'Valgus stress test at 30°',
    region: 'knee',
    target: 'Superficial medial collateral ligament (MCL)',
    procedure:
      'Knee flexed to 30°, which unlocks the joint so the superficial MCL is the main valgus restraint. Apply a valgus force to the lower leg; laxity is graded at 30°.',
    positive: 'Pain with valgus stress indicates a sprain; the amount of joint opening determines the grade.',
    highlight: [],
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r'],
    view: 'anterior',
    focus: 'patella_r',
    focusHalf: 0.16,
    pivots: [shankPivot(['acl_r', 'pcl_r', 'lcl_r'])],
    keys: [
      { u: 0, pose: [{ rot: [30 * DEG, 0, 0] }], caption: 'Knee flexed 30°' },
      { u: 0.35, pose: [{ rot: [30 * DEG, 0, 0] }], caption: 'Stabilise the thigh' },
      { u: 0.65, pose: [{ rot: [30 * DEG, 0, 9 * DEG] }], caption: 'Valgus force opens the medial joint' },
      { u: 0.85, pose: [{ rot: [30 * DEG, 0, 9 * DEG] }], caption: 'Grade the laxity at 30°' },
      { u: 1, pose: [{ rot: [30 * DEG, 0, 0] }], caption: 'Release' },
    ],
    limit: 'No MCL mesh is packed, so the animation shows the medial joint opening only; no ligament mesh is invented.',
  },
  {
    id: 'mcmurray',
    name: "McMurray's test",
    region: 'knee',
    target: 'Medial and lateral menisci',
    procedure:
      'Supine, knee fully flexed. Rotate the tibia (externally for the medial meniscus, internally for the lateral) while extending the knee, feeling and listening at the joint line.',
    positive: 'Pain, clicking, catching or locking at the joint line during rotation and extension suggests a meniscal tear.',
    highlight: MENISCI,
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r', ...MENISCI],
    view: 'anterior-lateral',
    focus: 'med_meniscus_r',
    focusHalf: 0.16,
    pivots: [shankPivot(['acl_r', 'pcl_r', 'lcl_r'])],
    keys: [
      { u: 0, pose: [{ rot: [120 * DEG, 0, 0] }], caption: 'Knee fully flexed' },
      { u: 0.3, pose: [{ rot: [120 * DEG, -25 * DEG, 0] }], caption: 'Rotate the tibia externally' },
      { u: 0.55, pose: [{ rot: [60 * DEG, -25 * DEG, 0] }], caption: 'Extend the knee under rotation' },
      { u: 0.75, pose: [{ rot: [25 * DEG, 20 * DEG, 0] }], caption: 'Repeat with internal rotation' },
      { u: 1, pose: [{ rot: [90 * DEG, 0, 0] }], caption: 'Feel for click, catch or joint-line pain' },
    ],
  },
  {
    id: 'apley-compression',
    name: "Apley's compression test",
    region: 'knee',
    target: 'Medial and lateral menisci',
    procedure:
      'Prone with the knee flexed to 90°. Apply downward axial compression through the heel while rotating the lower leg internally and externally.',
    positive:
      'Pain, clicking, catching or a locking sensation during downward axial compression and rotation strongly suggests a meniscus tear.',
    highlight: MENISCI,
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r', ...MENISCI],
    view: 'posterior-lateral',
    focus: 'med_meniscus_r',
    focusHalf: 0.16,
    pivots: [shankPivot(['acl_r', 'pcl_r', 'lcl_r'])],
    keys: [
      { u: 0, pose: [{ rot: [90 * DEG, 0, 0] }], caption: 'Prone, knee flexed 90°' },
      { u: 0.3, pose: [{ rot: [90 * DEG, 0, 0], move: [0, 0, 0.014] }], caption: 'Axial compression through the heel' },
      { u: 0.55, pose: [{ rot: [90 * DEG, -25 * DEG, 0], move: [0, 0, 0.014] }], caption: 'Rotate externally under compression' },
      { u: 0.8, pose: [{ rot: [90 * DEG, 25 * DEG, 0], move: [0, 0, 0.014] }], caption: 'Rotate internally under compression' },
      { u: 1, pose: [{ rot: [90 * DEG, 0, 0] }], caption: 'Release' },
    ],
  },
  {
    id: 'thessaly',
    name: 'Thessaly test',
    region: 'knee',
    target: 'Medial and lateral menisci',
    procedure:
      'Standing on the tested leg with the knee slightly flexed (about 20°), holding support for balance. Rotate the body / knee internally and externally three times under weight-bearing load. The notes call it highly sensitive.',
    positive:
      'Joint-line pain, catching, locking or popping during weight-bearing rotation. Internal rotation points to the medial meniscus; external rotation to the lateral.',
    highlight: MENISCI,
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'tibia_r', ...MENISCI],
    view: 'anterior',
    focus: 'med_meniscus_r',
    focusHalf: 0.16,
    pivots: [shankPivot(['acl_r', 'pcl_r', 'lcl_r'])],
    keys: [
      { u: 0, pose: [{ rot: [20 * DEG, 0, 0] }], caption: 'Single-leg stance, knee flexed about 20°' },
      { u: 0.3, pose: [{ rot: [20 * DEG, -22 * DEG, 0] }], caption: 'Rotate under load — external' },
      { u: 0.55, pose: [{ rot: [20 * DEG, 22 * DEG, 0] }], caption: 'Rotate under load — internal' },
      { u: 0.8, pose: [{ rot: [20 * DEG, -22 * DEG, 0] }], caption: 'Repeat the rotation' },
      { u: 1, pose: [{ rot: [20 * DEG, 0, 0] }], caption: 'Note joint-line pain or catching' },
    ],
  },
  {
    id: 'patellar-grind',
    name: "Patellar grind test (Clarke's test)",
    region: 'knee',
    target: 'Patellofemoral joint',
    procedure:
      'Athlete lies supine. The examiner applies gentle pressure above the patella and the athlete contracts the quadriceps.',
    positive: 'Pain behind the patella or reproduction of symptoms may indicate patellofemoral joint irritation.',
    highlight: ['patella_r', 'quad_fem_r'],
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'patella_r', 'tibia_r'],
    view: 'anterior-lateral',
    focus: 'patella_r',
    focusHalf: 0.12,
    pivots: [
      { anchor: 'patella_r', end: 'center', meshes: ['patella_r'] },
    ],
    keys: [
      { u: 0, pose: [{}], caption: 'Supine, knee extended' },
      { u: 0.35, pose: [{ move: [0, 0, -0.003] }], caption: 'Gentle pressure above the patella' },
      { u: 0.65, pose: [{ move: [0, 0.01, -0.005] }], caption: 'Quadriceps contracts, patella glides up under pressure' },
      { u: 0.85, pose: [{ move: [0, 0.01, -0.005] }], caption: 'Pain behind the patella is positive' },
      { u: 1, pose: [{}], caption: 'Relax' },
    ],
  },
  {
    id: 'ober',
    name: "Ober's test",
    region: 'knee',
    target: 'Iliotibial band (ITB) flexibility',
    procedure:
      'Athlete lies on their side with the bottom hip and knee flexed. The examiner supports the upper leg, abducts and extends the hip, then slowly lowers the leg towards the table.',
    positive: 'The leg remains elevated and does not drop towards the table, with tightness along the lateral thigh — a tight ITB.',
    highlight: ['it_tract_r'],
    context: ['hip_r', 'femur_r', 'patella_r', 'tibia_r', 'fibula_r', ...FOOT],
    frame: ['hip_r', 'femur_r', 'tibia_r', 'it_tract_r'],
    view: 'lateral',
    focus: 'it_tract_r',
    focusHalf: 0.2,
    frameParts: ['it_tract_r'],
    hideLeft: true,
    pivots: [
      {
        anchor: 'femur_r',
        end: 'proximal',
        midline: 0.18,
        meshes: [
          'femur_r',
          'patella_r',
          ...SHANK,
          ...MENISCI,
          'it_tract_r',
          'acl_r',
          'pcl_r',
          'lcl_r',
          ...FOOT_SOFT,
        ],
      },
    ],
    keys: [
      { u: 0, pose: [{}], caption: 'Side-lying, upper leg supported' },
      { u: 0.3, pose: [{ rot: [-15 * DEG, 0, -32 * DEG] }], caption: 'Hip abducted and extended' },
      { u: 0.6, pose: [{ rot: [-15 * DEG, 0, -10 * DEG] }], caption: 'Slowly lower the leg towards the table' },
      { u: 0.85, pose: [{ rot: [-15 * DEG, 0, -10 * DEG] }], caption: 'Positive: the leg stays elevated' },
      { u: 1, pose: [{}], caption: 'Support the leg again' },
    ],
  },
  {
    id: 'hoffa',
    name: "Hoffa's test",
    region: 'knee',
    target: 'Infrapatellar fat pad',
    procedure:
      'Athlete lies supine. The examiner presses both sides of the patellar tendon while the athlete slowly extends the knee.',
    positive: 'Reproduction of anterior knee pain, increasing during extension, suggests fat pad irritation.',
    highlight: ['patella_r'],
    context: KNEE_CONTEXT,
    frame: ['femur_r', 'patella_r', 'tibia_r'],
    view: 'anterior-lateral',
    focus: 'patella_r',
    focusHalf: 0.13,
    pivots: [shankPivot(['acl_r', 'pcl_r', 'lcl_r']), { anchor: 'patella_r', end: 'center', meshes: ['patella_r'] }],
    keys: [
      { u: 0, pose: [{ rot: [70 * DEG, 0, 0] }, { move: [0, -0.01, 0.004] }], caption: 'Supine, knee flexed; press beside the patellar tendon' },
      { u: 0.45, pose: [{ rot: [35 * DEG, 0, 0] }, { move: [0, 0, 0.002] }], caption: 'Slowly extend the knee under pressure' },
      { u: 0.75, pose: [{ rot: [5 * DEG, 0, 0] }, { move: [0, 0.008, 0] }], caption: 'Pain beside the tendon near extension is positive' },
      { u: 1, pose: [{ rot: [45 * DEG, 0, 0] }, {}], caption: 'Relax' },
    ],
    limit: 'The infrapatellar fat pad is not packed, so the animation shows the knee extension and patella only; no fat-pad mesh is invented.',
  },
  {
    id: 'anterior-drawer-ankle',
    name: 'Anterior drawer test (ankle)',
    region: 'foot-ankle',
    target: 'Anterior talofibular ligament (ATFL)',
    procedure:
      'Stabilise the tibia and fibula, hold the foot in 20° of plantarflexion, and draw the talus forward in the ankle mortise. Most accurate four to five days after an acute sprain.',
    positive: 'Increased anterior talar translation / laxity compared with the other side indicates ATFL injury.',
    highlight: ['atfl_r'],
    context: ANKLE_CONTEXT,
    frame: ['tibia_r', 'fibula_r', 'talus_r', 'calcaneus_r', 'atfl_r'],
    view: 'lateral',
    focus: 'atfl_r',
    focusHalf: 0.14,
    pivots: [footPivot(['atfl_r', 'cfl_r', 'deltoid_r'])],
    keys: [
      { u: 0, pose: [{ rot: [20 * DEG, 0, 0] }], caption: 'Foot in 20° plantarflexion, leg stabilised' },
      { u: 0.35, pose: [{ rot: [20 * DEG, 0, 0] }], caption: 'Cup the heel' },
      { u: 0.65, pose: [{ rot: [20 * DEG, 0, 0], move: [0, 0, 0.018] }], caption: 'Draw the talus forward in the mortise' },
      { u: 0.85, pose: [{ rot: [20 * DEG, 0, 0], move: [0, 0, 0.018] }], caption: 'Compare translation with the other side' },
      { u: 1, pose: [{ rot: [20 * DEG, 0, 0] }], caption: 'Release' },
    ],
  },
  {
    id: 'talar-tilt',
    name: 'Talar tilt test',
    region: 'foot-ankle',
    target: 'Calcaneofibular ligament (CFL)',
    procedure:
      'Supine or side-lying, knee flexed to relax the gastrocnemius, normal side first. Hold the foot in the anatomical (90°) position and invert the talus / calcaneus, tilting the talus in the mortise.',
    positive: 'Excess talar tilt / laxity compared with the other side suggests CFL tear.',
    highlight: ['cfl_r'],
    context: ANKLE_CONTEXT,
    frame: ['tibia_r', 'fibula_r', 'talus_r', 'calcaneus_r', 'cfl_r'],
    view: 'anterior',
    focus: 'cfl_r',
    focusHalf: 0.14,
    pivots: [footPivot(['atfl_r', 'cfl_r', 'deltoid_r'])],
    keys: [
      { u: 0, pose: [{}], caption: 'Foot at 90°, knee flexed, gastrocnemius relaxed' },
      { u: 0.35, pose: [{}], caption: 'Stabilise the leg, hold the heel' },
      { u: 0.65, pose: [{ rot: [0, 0, 20 * DEG] }], caption: 'Invert the heel — the talus tilts in the mortise' },
      { u: 0.85, pose: [{ rot: [0, 0, 20 * DEG] }], caption: 'Compare tilt with the normal side' },
      { u: 1, pose: [{}], caption: 'Release' },
    ],
  },
  {
    id: 'medial-talar-tilt',
    name: 'Medial talar tilt test',
    region: 'foot-ankle',
    target: 'Deltoid ligament (medial ankle)',
    procedure:
      'As for the talar tilt, foot at 90° with the leg stabilised, but evert the talus / calcaneus to stress the medial (deltoid) ligament. Use the Ottawa Ankle Rules to separate sprain from fracture.',
    positive: 'Excess medial opening / talar tilt or medial pain compared with the other side suggests deltoid injury.',
    highlight: ['deltoid_r'],
    context: ANKLE_CONTEXT,
    frame: ['tibia_r', 'fibula_r', 'talus_r', 'calcaneus_r', 'deltoid_r'],
    view: 'anterior-medial',
    focus: 'deltoid_r',
    focusHalf: 0.14,
    pivots: [footPivot(['atfl_r', 'cfl_r', 'deltoid_r'])],
    keys: [
      { u: 0, pose: [{}], caption: 'Foot at 90°, leg stabilised' },
      { u: 0.35, pose: [{}], caption: 'Hold the heel' },
      { u: 0.65, pose: [{ rot: [0, 0, -18 * DEG] }], caption: 'Evert the heel — medial side opens' },
      { u: 0.85, pose: [{ rot: [0, 0, -18 * DEG] }], caption: 'Compare with the other side' },
      { u: 1, pose: [{}], caption: 'Release' },
    ],
  },
  {
    id: 'squeeze',
    name: 'Squeeze test',
    region: 'foot-ankle',
    target: 'Distal tibiofibular syndesmosis',
    procedure:
      'Patient supine. Grasp the lower leg at mid-calf and squeeze the tibia and fibula together, then apply the same load at more distal locations moving towards the ankle.',
    positive: 'Pain in the lower leg / syndesmosis may indicate a syndesmosis injury, once fracture, contusion and compartment syndrome are ruled out.',
    highlight: SYNDESMOSIS,
    context: ANKLE_CONTEXT,
    frame: ['tibia_r', 'fibula_r', 'talus_r', ...SYNDESMOSIS],
    view: 'anterior',
    focus: 'aitfl_r',
    focusHalf: 0.16,
    pivots: [{ anchor: 'fibula_r', end: 'center', meshes: ['fibula_r'] }],
    keys: [
      { u: 0, pose: [{}], caption: 'Supine, hands at mid-calf' },
      { u: 0.3, pose: [{ move: [0.008, 0, 0] }], caption: 'Squeeze tibia and fibula together' },
      { u: 0.5, pose: [{}], caption: 'Move the hands more distally' },
      { u: 0.75, pose: [{ move: [0.01, 0, 0] }], caption: 'Squeeze again, closer to the ankle' },
      { u: 1, pose: [{}], caption: 'Syndesmotic pain is positive' },
    ],
  },
  {
    id: 'external-rotation',
    name: 'External rotation test',
    region: 'foot-ankle',
    target: 'Distal tibiofibular syndesmosis',
    procedure:
      'Stabilise the tibia and manually externally rotate the foot and ankle relative to the tibia.',
    positive: 'Reproduction of syndesmotic pain with external rotation is positive.',
    highlight: SYNDESMOSIS,
    context: ANKLE_CONTEXT,
    frame: ['tibia_r', 'fibula_r', 'talus_r', ...SYNDESMOSIS],
    view: 'anterior',
    focus: 'aitfl_r',
    focusHalf: 0.16,
    pivots: [footPivot(['atfl_r', 'cfl_r', 'deltoid_r', ...SYNDESMOSIS])],
    keys: [
      { u: 0, pose: [{}], caption: 'Tibia stabilised, foot at 90°' },
      { u: 0.35, pose: [{}], caption: 'Hold the foot' },
      { u: 0.7, pose: [{ rot: [0, -28 * DEG, 0] }], caption: 'Externally rotate the foot on the tibia' },
      { u: 0.88, pose: [{ rot: [0, -28 * DEG, 0] }], caption: 'Syndesmotic pain is positive' },
      { u: 1, pose: [{}], caption: 'Release' },
    ],
  },
  {
    id: 'thompson',
    name: "Thompson's test",
    region: 'foot-ankle',
    target: 'Achilles (calcaneal) tendon',
    procedure:
      'Patient prone with the foot free. Squeeze the calf muscle belly and watch the foot: an intact Achilles tendon pulls the foot into plantarflexion.',
    positive: 'No plantarflexion after the calf squeeze suggests Achilles tendon rupture. The animation shows the normal response.',
    highlight: ['calcaneal_r'],
    context: ['tibia_r', 'fibula_r', ...FOOT],
    frame: ['tibia_r', 'calcaneus_r', 'talus_r', 'calcaneal_r'],
    view: 'posterior-lateral',
    focus: 'calcaneus_r',
    focusHalf: 0.17,
    frameParts: ['calcaneus_r', 'talus_r', 'calcaneal_r'],
    hideLeft: true,
    pivots: [footPivot(FOOT_SOFT)],
    keys: [
      { u: 0, pose: [{}], caption: 'Prone, foot hanging free' },
      { u: 0.35, pose: [{}], caption: 'Squeeze the calf muscle belly' },
      { u: 0.65, pose: [{ rot: [32 * DEG, 0, 0] }], caption: 'Intact tendon: the foot plantarflexes' },
      { u: 0.85, pose: [{ rot: [32 * DEG, 0, 0] }], caption: 'No movement would suggest rupture' },
      { u: 1, pose: [{}], caption: 'Release' },
    ],
  },
  {
    id: 'windlass',
    name: 'Windlass test',
    region: 'foot-ankle',
    target: 'Plantar fascia (windlass mechanism)',
    procedure:
      'Patient non-weight-bearing, sitting or supine. Passively dorsiflex the first MTP joint (big toe), winding the plantar fascia around the metatarsal head.',
    positive: "Reproduction of the patient's familiar heel pain.",
    highlight: ['long_plantar_r'],
    context: ANKLE_CONTEXT,
    frame: ['calcaneus_r', 'navicular_r', 'metatarsal1_r', 'phal_foot_prox_1_r', 'long_plantar_r'],
    view: 'medial',
    focus: 'long_plantar_r',
    focusHalf: 0.15,
    pivots: [
      {
        anchor: 'phal_foot_prox_1_r',
        end: 'proximal',
        meshes: ['phal_foot_prox_1_r', 'phal_foot_dist_1_r'],
      },
    ],
    keys: [
      { u: 0, pose: [{}], caption: 'Non-weight-bearing, foot relaxed' },
      { u: 0.35, pose: [{}], caption: 'Hold the heel, take the big toe' },
      { u: 0.7, pose: [{ rot: [-55 * DEG, 0, 0] }], caption: 'Passively dorsiflex the first MTP joint' },
      { u: 0.88, pose: [{ rot: [-55 * DEG, 0, 0] }], caption: 'Familiar heel pain is positive' },
      { u: 1, pose: [{}], caption: 'Release' },
    ],
    limit: 'No plantar fascia mesh is packed, so the packed long plantar ligament is highlighted to show the tension path; no fascia mesh is invented.',
  },
  {
    id: 'silfverskiold',
    name: 'Silfverskiöld test',
    region: 'foot-ankle',
    target: 'Gastrocnemius tightness (vs soleus)',
    procedure:
      'Measure passive ankle dorsiflexion with the knee extended, then repeat with the knee flexed to relax the gastrocnemius, which crosses the knee.',
    positive:
      'Dorsiflexion that increases when the knee is flexed points to gastrocnemius tightness; no change points to soleus / joint restriction. The notes record a negative test as no significant difference.',
    highlight: ['calcaneal_r'],
    context: ['femur_r', 'patella_r', 'tibia_r', 'fibula_r', ...FOOT],
    frame: ['tibia_r', 'fibula_r', 'talus_r', 'calcaneus_r', 'calcaneal_r'],
    view: 'lateral',
    focus: 'calcaneus_r',
    focusHalf: 0.18,
    pivots: [
      shankPivot(['acl_r', 'pcl_r', 'lcl_r']),
      { anchor: 'talus_r', end: 'center', meshes: [...FOOT, ...FOOT_SOFT], parent: 0 },
    ],
    keys: [
      { u: 0, pose: [{}, { rot: [-20 * DEG, 0, 0] }], caption: 'Knee extended, foot at 90°' },
      { u: 0.25, pose: [{}, { rot: [-50 * DEG, 0, 0] }], caption: 'Dorsiflex with the knee straight — gastrocnemius on stretch' },
      { u: 0.5, pose: [{ rot: [45 * DEG, 0, 0] }, { rot: [-82 * DEG, 0, 0] }], caption: 'Flex the knee to relax the gastrocnemius' },
      { u: 0.78, pose: [{ rot: [45 * DEG, 0, 0] }, { rot: [-90 * DEG, 0, 0] }], caption: 'Dorsiflex again — more range implicates gastrocnemius' },
      { u: 1, pose: [{}, { rot: [-20 * DEG, 0, 0] }], caption: 'Compare the two measurements' },
    ],
  },
  {
    id: 'piano-key',
    name: 'Piano key test',
    region: 'foot-ankle',
    target: 'Distal tibiofibular syndesmosis',
    procedure:
      'Stabilise the tibia and press / glide the distal fibula (lateral malleolus) in the sagittal plane, feeling for excess movement of the fibula in the syndesmosis, like pressing a piano key.',
    positive: 'Excess fibular glide or syndesmotic pain compared with the other side suggests syndesmosis injury.',
    highlight: SYNDESMOSIS,
    context: ANKLE_CONTEXT,
    frame: ['tibia_r', 'fibula_r', 'talus_r', ...SYNDESMOSIS],
    view: 'lateral',
    focus: 'aitfl_r',
    focusHalf: 0.15,
    pivots: [{ anchor: 'fibula_r', end: 'distal', meshes: ['fibula_r'] }],
    keys: [
      { u: 0, pose: [{}], caption: 'Tibia stabilised, thumb on the distal fibula' },
      { u: 0.3, pose: [{ move: [0, 0, 0.01] }], caption: 'Glide the fibula anteriorly' },
      { u: 0.55, pose: [{ move: [0, 0, -0.01] }], caption: 'Glide the fibula posteriorly' },
      { u: 0.8, pose: [{ move: [0, 0, 0.01] }], caption: 'Repeat — feel for excess play' },
      { u: 1, pose: [{}], caption: 'Compare with the other side' },
    ],
  },
  {
    id: 'lisfranc-compression',
    name: 'Compression test (Lisfranc)',
    region: 'foot-ankle',
    target: 'Lisfranc (tarsometatarsal) joint complex',
    procedure:
      'Stabilise the hindfoot and compress the forefoot mediolaterally across the metatarsals, stressing the tarsometatarsal (Lisfranc) joints.',
    positive: 'Pain across the midfoot / Lisfranc joint line on compression suggests Lisfranc injury.',
    highlight: LISFRANC,
    context: ANKLE_CONTEXT,
    frame: ['navicular_r', 'cuneiform_med_r', 'cuboid_r', 'metatarsal1_r', 'metatarsal2_r', 'metatarsal5_r', ...LISFRANC],
    view: 'anterior',
    focus: 'dorsal_tmt_r',
    focusHalf: 0.15,
    pivots: [
      {
        anchor: 'metatarsal1_r',
        end: 'center',
        meshes: FOREFOOT.filter((n) => n.endsWith('1_r') || n.endsWith('_1_r')),
      },
      {
        anchor: 'metatarsal5_r',
        end: 'center',
        meshes: FOREFOOT.filter((n) => n.endsWith('5_r') || n.endsWith('_5_r')),
      },
    ],
    keys: [
      { u: 0, pose: [{}, {}], caption: 'Hindfoot stabilised, hands across the forefoot' },
      { u: 0.4, pose: [{ move: [-0.008, 0, 0] }, { move: [0.008, 0, 0] }], caption: 'Compress the forefoot mediolaterally' },
      { u: 0.7, pose: [{ move: [-0.01, 0, 0] }, { move: [0.01, 0, 0] }], caption: 'Stress crosses the Lisfranc joint line' },
      { u: 1, pose: [{}, {}], caption: 'Midfoot pain is positive' },
    ],
  },
]

export const SPECIAL_TEST_BY_ID = new Map(SPECIAL_TESTS.map((t) => [t.id, t]))

function clamp01(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : t
}

function smooth(t: number): number {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

const ZERO: Required<SpecialTransform> = { rot: [0, 0, 0], move: [0, 0, 0] }

function full(t: SpecialTransform | undefined): Required<SpecialTransform> {
  return { rot: t?.rot ?? ZERO.rot, move: t?.move ?? ZERO.move }
}

/** Interpolated pivot transforms at unit time u, plus the phase caption. */
export function specialPoseAt(
  test: SpecialTest,
  u: number,
): { pose: Required<SpecialTransform>[]; caption: string } {
  const t = clamp01(u)
  const keys = test.keys
  let i = 0
  while (i < keys.length - 2 && t > (keys[i + 1]?.u ?? 1)) i += 1
  const a = keys[i]!
  const b = keys[Math.min(i + 1, keys.length - 1)]!
  const span = Math.max(1e-6, b.u - a.u)
  const k = smooth((t - a.u) / span)
  const pose = test.pivots.map((_, p) => {
    const ta = full(a.pose[p])
    const tb = full(b.pose[p])
    const lerp3 = (x: readonly number[], y: readonly number[]): [number, number, number] => [
      x[0]! + (y[0]! - x[0]!) * k,
      x[1]! + (y[1]! - x[1]!) * k,
      x[2]! + (y[2]! - x[2]!) * k,
    ]
    return { rot: lerp3(ta.rot, tb.rot), move: lerp3(ta.move, tb.move) }
  })
  return { pose, caption: k < 0.5 ? a.caption : b.caption }
}
