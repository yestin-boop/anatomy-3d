import { matchAliases, type AnswerMatchMode } from './answerMatch'
import type { AnatomicalView } from './anatomicalViews'

/**
 * Packed attachment footprints.
 *
 * The hip set is eight Z-Anatomy origin patches (Startup.blend, CC BY-SA 4.0),
 * already seated on the packed BodyParts3D hip. The knee set is the patellar
 * ligament insertion on the tibial tuberosity, both sides, already seated on
 * the packed tibia. This file does not invent bone-part solids. Rectus femoris,
 * tensor fasciae latae, adductor magnus, and the other knee patches stay out.
 *
 * Type-it stays inside the bone-name band. The longest bone name the bone
 * drill already asks a learner to type is "intermediate cuneiform" (22
 * characters). Official names longer than that are tap-only choices, so the
 * phone field stays compact. Shorter names stay type-it, as in Bones and Muscles.
 */

export const ATTACHMENT_TYPE_MAX_CHARS = 22

export type AttachmentAsk = 'muscle' | 'ligament' | 'site'
export type AttachmentRole = 'origin' | 'insertion'

export type AttachmentPrompt = {
  ask: AttachmentAsk
  official: string
  aliases: readonly string[]
  hint: string
  /** Set only for tap-only names. The official name is one of the choices. */
  choices?: readonly string[]
}

export type OriginPaint = {
  color: number
  emissive: number
}

/**
 * Origins use the origin pill. Insertions use the insertion pill.
 * A selected patch is the same hue, drawn brighter.
 */
export const ORIGIN_PAINT: OriginPaint = { color: 0x7e7bff, emissive: 0x2a2870 }

/** Insertion teal. Matches the insertion pill. */
export const INSERTION_PAINT: OriginPaint = { color: 0x6ed0c6, emissive: 0x145850 }

export type HipAttachment = {
  id: string
  /** Playable structure this footprint belongs to. Biceps femoris is the long head only. */
  muscleId: string
  muscleName: string
  siteName: string
  /** Origin unless this row is a packed insertion. */
  role?: AttachmentRole
  /** Card and list region. Hip origins stay HIP. */
  regionLabel?: string
  /** Packed meshes, left then right. */
  meshNames: readonly string[]
  /** Existing muscle meshes shown with the footprint in View. */
  muscleMeshes: readonly string[]
  view: AnatomicalView
  /** One study sentence. English only. */
  summary: string
  /** Shown when the packed patch is only part of the textbook origin. */
  limit?: string
  prompts: readonly AttachmentPrompt[]
}

export function attachmentAnswerMode(official: string): 'type' | 'choice' {
  return official.length <= ATTACHMENT_TYPE_MAX_CHARS ? 'type' : 'choice'
}

export function promptMode(prompt: AttachmentPrompt): 'type' | 'choice' {
  return prompt.choices && prompt.choices.length > 0 ? 'choice' : 'type'
}

function prompt(
  ask: AttachmentAsk,
  official: string,
  aliases: readonly string[],
  hint: string,
  choices?: readonly string[],
): AttachmentPrompt {
  const mode = attachmentAnswerMode(official)
  if (mode === 'choice') {
    if (!choices || !choices.includes(official) || choices.length < 2) {
      throw new Error(`tap-only prompt is missing choices: ${official}`)
    }
    return { ask, official, aliases, hint, choices }
  }
  return { ask, official, aliases, hint }
}

const LONG_HEAD_CHOICES = [
  'long head of biceps femoris',
  'semitendinosus',
  'semimembranosus',
] as const

const GLUTEAL_SURFACE_CHOICES = [
  'gluteal surface of ilium',
  'posterior ilium',
  'iliac fossa',
] as const

const ASIS_CHOICES = [
  'anterior superior iliac spine',
  'iliac fossa',
  'posterior ilium',
] as const

export const HIP_ATTACHMENTS: readonly HipAttachment[] = [
  {
    id: 'iliacus',
    muscleId: 'iliacus',
    muscleName: 'iliacus',
    siteName: 'iliac fossa',
    meshNames: ['origin_iliacus_l', 'origin_iliacus_r'],
    muscleMeshes: ['iliacus_l', 'iliacus_r'],
    view: 'anterior-medial',
    summary: 'Origin of iliacus on the iliac fossa, the inner surface of the ilium.',
    prompts: [
      prompt(
        'muscle',
        'iliacus',
        ['iliacus', 'iliacus muscle'],
        'iliacus · fills the iliac fossa',
      ),
      prompt(
        'site',
        'iliac fossa',
        ['iliac fossa', 'fossa of the ilium'],
        'iliac fossa · inner surface of the ilium',
      ),
    ],
  },
  {
    id: 'biceps_femoris_long',
    muscleId: 'biceps_femoris',
    muscleName: 'long head of biceps femoris',
    siteName: 'ischial tuberosity',
    meshNames: ['origin_bf_long_l', 'origin_bf_long_r'],
    muscleMeshes: ['bf_long_l', 'bf_long_r'],
    view: 'posterior',
    summary: 'Origin of the long head of biceps femoris on the ischial tuberosity. The short head begins on the femur, not here.',
    prompts: [
      prompt(
        'muscle',
        'long head of biceps femoris',
        [
          'long head of biceps femoris',
          'long head of the biceps femoris',
          'biceps femoris long head',
        ],
        'long head of biceps femoris · lateral hamstring from the ischium',
        LONG_HEAD_CHOICES,
      ),
      prompt(
        'site',
        'ischial tuberosity',
        ['ischial tuberosity', 'tuberosity of the ischium'],
        'ischial tuberosity · the bone you sit on',
      ),
    ],
  },
  {
    id: 'semimembranosus',
    muscleId: 'semimembranosus',
    muscleName: 'semimembranosus',
    siteName: 'ischial tuberosity',
    meshNames: ['origin_semimemb_l', 'origin_semimemb_r'],
    muscleMeshes: ['semimemb_l', 'semimemb_r'],
    view: 'posterior',
    summary: 'Origin of semimembranosus on the ischial tuberosity.',
    prompts: [
      prompt(
        'muscle',
        'semimembranosus',
        ['semimembranosus', 'semimembranosus muscle'],
        'semimembranosus · deep medial hamstring',
      ),
      prompt(
        'site',
        'ischial tuberosity',
        ['ischial tuberosity', 'tuberosity of the ischium'],
        'ischial tuberosity · the bone you sit on',
      ),
    ],
  },
  {
    id: 'semitendinosus',
    muscleId: 'semitendinosus',
    muscleName: 'semitendinosus',
    siteName: 'ischial tuberosity',
    meshNames: ['origin_semitend_l', 'origin_semitend_r'],
    muscleMeshes: ['semitend_l', 'semitend_r'],
    view: 'posterior',
    summary: 'Origin of semitendinosus on the ischial tuberosity.',
    prompts: [
      prompt(
        'muscle',
        'semitendinosus',
        ['semitendinosus', 'semitendinosus muscle'],
        'semitendinosus · medial hamstring with a long tendon',
      ),
      prompt(
        'site',
        'ischial tuberosity',
        ['ischial tuberosity', 'tuberosity of the ischium'],
        'ischial tuberosity · the bone you sit on',
      ),
    ],
  },
  {
    id: 'sartorius',
    muscleId: 'sartorius',
    muscleName: 'sartorius',
    siteName: 'anterior superior iliac spine',
    meshNames: ['origin_sartorius_l', 'origin_sartorius_r'],
    muscleMeshes: ['sartorius_l', 'sartorius_r'],
    view: 'anterior-lateral',
    summary: 'Origin of sartorius on the anterior superior iliac spine.',
    prompts: [
      prompt(
        'muscle',
        'sartorius',
        ['sartorius', 'sartorius muscle'],
        'sartorius · strap from the front of the hip',
      ),
      prompt(
        'site',
        'anterior superior iliac spine',
        ['anterior superior iliac spine'],
        'anterior superior iliac spine · front tip of the iliac crest',
        ASIS_CHOICES,
      ),
    ],
  },
  {
    id: 'gluteus_maximus',
    muscleId: 'gluteus_maximus',
    muscleName: 'gluteus maximus',
    siteName: 'posterior ilium',
    meshNames: ['origin_glut_max_l', 'origin_glut_max_r'],
    muscleMeshes: ['glut_max_l', 'glut_max_r'],
    view: 'posterior',
    summary: 'Origin of gluteus maximus on the posterior ilium.',
    limit: 'This highlight is the iliac part only. It does not include the sacrum.',
    prompts: [
      prompt(
        'muscle',
        'gluteus maximus',
        ['gluteus maximus', 'glute max', 'gluteus maximus muscle'],
        'gluteus maximus · largest hip extensor',
      ),
      prompt(
        'site',
        'posterior ilium',
        ['posterior ilium', 'posterior iliac surface'],
        'posterior ilium · iliac part only, not the sacrum',
      ),
    ],
  },
  {
    id: 'gluteus_medius',
    muscleId: 'gluteus_medius',
    muscleName: 'gluteus medius',
    siteName: 'gluteal surface of ilium',
    meshNames: ['origin_glut_med_l', 'origin_glut_med_r'],
    muscleMeshes: ['glut_med_l', 'glut_med_r'],
    view: 'lateral',
    summary: 'Origin of gluteus medius on the gluteal surface of the ilium.',
    prompts: [
      prompt(
        'muscle',
        'gluteus medius',
        ['gluteus medius', 'glute med', 'gluteus medius muscle'],
        'gluteus medius · hip abductor on the outer ilium',
      ),
      prompt(
        'site',
        'gluteal surface of ilium',
        ['gluteal surface of ilium', 'gluteal surface of the ilium'],
        'gluteal surface of ilium · outer surface of the ilium',
        GLUTEAL_SURFACE_CHOICES,
      ),
    ],
  },
  {
    id: 'gluteus_minimus',
    muscleId: 'gluteus_minimus',
    muscleName: 'gluteus minimus',
    siteName: 'gluteal surface of ilium',
    meshNames: ['origin_glut_min_l', 'origin_glut_min_r'],
    muscleMeshes: ['glut_min_l', 'glut_min_r'],
    view: 'lateral',
    summary: 'Origin of gluteus minimus on the gluteal surface of the ilium, deep to gluteus medius.',
    prompts: [
      prompt(
        'muscle',
        'gluteus minimus',
        ['gluteus minimus', 'glute min', 'gluteus minimus muscle'],
        'gluteus minimus · deepest gluteal muscle',
      ),
      prompt(
        'site',
        'gluteal surface of ilium',
        ['gluteal surface of ilium', 'gluteal surface of the ilium'],
        'gluteal surface of ilium · outer surface of the ilium',
        GLUTEAL_SURFACE_CHOICES,
      ),
    ],
  },
  {
    id: 'patellar_ligament',
    muscleId: 'patellar_ligament',
    muscleName: 'patellar ligament',
    siteName: 'tibial tuberosity',
    role: 'insertion',
    regionLabel: 'KNEE',
    meshNames: ['patellar_ligament_i_l', 'patellar_ligament_i_r'],
    muscleMeshes: [],
    view: 'anterior',
    summary: 'Insertion of the patellar ligament on the tibial tuberosity.',
    prompts: [
      prompt(
        'ligament',
        'patellar ligament',
        ['patellar ligament', 'the patellar ligament'],
        'patellar ligament · from the patella to the tibial tuberosity',
      ),
      prompt(
        'site',
        'tibial tuberosity',
        ['tibial tuberosity', 'tuberosity of the tibia'],
        'tibial tuberosity · bump on the front of the tibia',
      ),
    ],
  },
]

const BY_ID = new Map(HIP_ATTACHMENTS.map((row) => [row.id, row]))
const BY_MUSCLE = new Map(HIP_ATTACHMENTS.map((row) => [row.muscleId, row]))
const BY_MESH = new Map<string, HipAttachment>()
for (const row of HIP_ATTACHMENTS) {
  for (const name of row.meshNames) BY_MESH.set(name, row)
}

export function hipAttachmentById(id: string): HipAttachment | undefined {
  return BY_ID.get(id)
}

/** The packed origin for a playable muscle, when this slice has one. */
export function hipAttachmentForMuscle(muscleId: string): HipAttachment | undefined {
  return BY_MUSCLE.get(muscleId)
}

export function hipAttachmentForMesh(meshName: string): HipAttachment | undefined {
  return BY_MESH.get(meshName)
}

export function attachmentRole(row: HipAttachment): AttachmentRole {
  return row.role ?? 'origin'
}

export function attachmentRegionLabel(row: HipAttachment): string {
  return row.regionLabel ?? 'HIP'
}

/** Menu line for the Attachments subject. */
export function attachmentMenuLabel(): string {
  const insertions = HIP_ATTACHMENTS.filter((row) => row.role === 'insertion').length
  const origins = HIP_ATTACHMENTS.length - insertions
  const word = insertions === 1 ? 'insertion' : 'insertions'
  return `${origins} origins · ${insertions} ${word}`
}

/**
 * The other knee's film, seen from the side, reads as a thin strip outside
 * the silhouette. Hide it only when its partner is the selection. Browse,
 * with nothing selected, still draws both. Hip origins are not affected.
 */
export function hideOppositePatellar(name: string, selected: ReadonlySet<string>): boolean {
  if (name !== 'patellar_ligament_i_l' && name !== 'patellar_ligament_i_r') return false
  const other = name.endsWith('_l') ? 'patellar_ligament_i_r' : 'patellar_ligament_i_l'
  return selected.has(other) && !selected.has(name)
}

/** Origins stay violet. A packed insertion uses the insertion teal. */
export function originPaintForMesh(meshName: string): OriginPaint {
  const row = BY_MESH.get(meshName)
  return row?.role === 'insertion' ? INSERTION_PAINT : ORIGIN_PAINT
}

export function attachmentMeshNames(): string[] {
  return HIP_ATTACHMENTS.flatMap((row) => [...row.meshNames])
}

export function matchAttachmentPrompt(
  promptRow: AttachmentPrompt,
  typed: string,
  mode: AnswerMatchMode = 'live',
): boolean {
  return matchAliases(typed, promptRow.aliases, mode, promptRow.official)
}

/** Every learner-facing string in this drill and its View card. */
export function attachmentLearnerText(): string {
  const parts: string[] = []
  for (const row of HIP_ATTACHMENTS) {
    parts.push(row.muscleName, row.siteName, row.summary)
    if (row.limit) parts.push(row.limit)
    for (const item of row.prompts) {
      parts.push(item.official, item.hint, ...item.aliases)
      if (item.choices) parts.push(...item.choices)
    }
  }
  return parts.join('\n')
}
