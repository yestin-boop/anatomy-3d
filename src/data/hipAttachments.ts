import { matchAliases, type AnswerMatchMode } from './answerMatch'
import type { AnatomicalView } from './anatomicalViews'

/**
 * Packed attachment footprints.
 *
 * The hip set is eight Z-Anatomy origin patches (Startup.blend, CC BY-SA 4.0),
 * seated on the packed BodyParts3D hip, plus the patellar ligament insertion
 * on the tibial tuberosity. The knee and shoulder sets below are the same
 * honest source: Z-Anatomy origin (.ol/.or) and insertion (.el/.er) patches,
 * seated flush on the packed femur, tibia, fibula, patella, scapula, and
 * humerus. This file does not invent bone-part solids. Rectus femoris,
 * tensor fasciae latae, and adductor magnus stay out, as do the sartorius and
 * gracilis pes anserinus strips (they overlap the semitendinosus strip), the
 * soleus origin (the patch is the fibular part only), and the infraspinatus
 * and teres minor insertions (their greater-tubercle facets sit under the
 * supraspinatus patch).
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
  /** Packed bone meshes this footprint sits on, left then right. */
  boneMeshes?: readonly string[]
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


const GASTROC_HEAD_CHOICES = [
  'medial head of gastrocnemius',
  'lateral head of gastrocnemius',
  'plantaris',
] as const

const GASTROC_LAT_CHOICES = [
  'lateral head of gastrocnemius',
  'medial head of gastrocnemius',
  'plantaris',
] as const

const FEMORAL_CONDYLE_CHOICES = [
  'medial condyle of femur',
  'lateral condyle of femur',
  'lateral supracondylar line',
] as const

const FEMORAL_CONDYLE_LAT_CHOICES = [
  'lateral condyle of femur',
  'medial condyle of femur',
  'lateral supracondylar line',
] as const

const SUPRACONDYLAR_CHOICES = [
  'lateral supracondylar line',
  'lateral condyle of femur',
  'medial condyle of femur',
] as const

const TIBIAL_CONDYLE_CHOICES = [
  'medial condyle of tibia',
  'pes anserinus',
  'posterior surface of tibia',
] as const

const POSTERIOR_TIBIA_CHOICES = [
  'posterior surface of tibia',
  'medial condyle of tibia',
  'pes anserinus',
] as const

const SCAPULAR_BORDER_CHOICES = [
  'lateral border of scapula',
  'supraspinous fossa',
  'infraspinous fossa',
] as const

const DELTOID_PART_CHOICES = [
  'acromial part of deltoid',
  'clavicular part of deltoid',
  'spinal part of deltoid',
] as const

const GREATER_TUBERCLE_CHOICES = [
  'greater tubercle of humerus',
  'lesser tubercle of humerus',
  'deltoid tuberosity',
] as const

const LESSER_TUBERCLE_CHOICES = [
  'lesser tubercle of humerus',
  'greater tubercle of humerus',
  'deltoid tuberosity',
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

  // ——— knee ———
  {
    id: 'gastrocnemius_medial',
    muscleId: 'gastrocnemius',
    muscleName: 'medial head of gastrocnemius',
    siteName: 'medial condyle of femur',
    regionLabel: 'KNEE',
    meshNames: ['origin_gastroc_med_l', 'origin_gastroc_med_r'],
    muscleMeshes: ['gastroc_med_l', 'gastroc_med_r'],
    boneMeshes: ['femur_l', 'femur_r'],
    view: 'posterior',
    summary: 'Origin of the medial head of gastrocnemius on the medial condyle of the femur.',
    prompts: [
      prompt('muscle', 'medial head of gastrocnemius', ['medial head of gastrocnemius', 'medial head of the gastrocnemius'], 'medial head of gastrocnemius · inner calf head behind the knee', GASTROC_HEAD_CHOICES),
      prompt('site', 'medial condyle of femur', ['medial condyle of femur', 'medial condyle of the femur', 'medial femoral condyle'], 'medial condyle of femur · back of the inner knee', FEMORAL_CONDYLE_CHOICES),
    ],
  },
  {
    id: 'gastrocnemius_lateral',
    muscleId: 'gastrocnemius',
    muscleName: 'lateral head of gastrocnemius',
    siteName: 'lateral condyle of femur',
    regionLabel: 'KNEE',
    meshNames: ['origin_gastroc_lat_l', 'origin_gastroc_lat_r'],
    muscleMeshes: ['gastroc_lat_l', 'gastroc_lat_r'],
    boneMeshes: ['femur_l', 'femur_r'],
    view: 'posterior',
    summary: 'Origin of the lateral head of gastrocnemius on the lateral condyle of the femur.',
    prompts: [
      prompt('muscle', 'lateral head of gastrocnemius', ['lateral head of gastrocnemius', 'lateral head of the gastrocnemius'], 'lateral head of gastrocnemius · outer calf head behind the knee', GASTROC_LAT_CHOICES),
      prompt('site', 'lateral condyle of femur', ['lateral condyle of femur', 'lateral condyle of the femur', 'lateral femoral condyle'], 'lateral condyle of femur · back of the outer knee', FEMORAL_CONDYLE_LAT_CHOICES),
    ],
  },
  {
    id: 'plantaris',
    muscleId: 'plantaris',
    muscleName: 'plantaris',
    siteName: 'lateral supracondylar line',
    regionLabel: 'KNEE',
    meshNames: ['origin_plantaris_l', 'origin_plantaris_r'],
    muscleMeshes: ['plantaris_l', 'plantaris_r'],
    boneMeshes: ['femur_l', 'femur_r'],
    view: 'posterior',
    summary: 'Origin of plantaris on the lateral supracondylar line of the femur.',
    prompts: [
      prompt('muscle', 'plantaris', ['plantaris', 'plantaris muscle'], 'plantaris · small muscle above the lateral calf head'),
      prompt('site', 'lateral supracondylar line', ['lateral supracondylar line', 'lateral supracondylar ridge'], 'lateral supracondylar line · ridge above the lateral condyle', SUPRACONDYLAR_CHOICES),
    ],
  },
  {
    id: 'patellar_ligament_origin',
    muscleId: 'patellar_ligament',
    muscleName: 'patellar ligament',
    siteName: 'apex of patella',
    regionLabel: 'KNEE',
    meshNames: ['origin_patellar_ligament_l', 'origin_patellar_ligament_r'],
    muscleMeshes: [],
    boneMeshes: ['patella_l', 'patella_r'],
    view: 'anterior',
    summary: 'Origin of the patellar ligament on the apex of the patella.',
    prompts: [
      prompt('ligament', 'patellar ligament', ['patellar ligament', 'the patellar ligament'], 'patellar ligament · from the patella to the tibial tuberosity'),
      prompt('site', 'apex of patella', ['apex of patella', 'apex of the patella', 'patellar apex'], 'apex of patella · pointed lower end of the kneecap'),
    ],
  },
  {
    id: 'quadriceps_femoris_insertion',
    muscleId: 'quadriceps_femoris',
    muscleName: 'quadriceps femoris',
    siteName: 'base of patella',
    role: 'insertion',
    regionLabel: 'KNEE',
    meshNames: ['insertion_quadriceps_l', 'insertion_quadriceps_r'],
    muscleMeshes: ['rectus_fem_l', 'rectus_fem_r'],
    boneMeshes: ['patella_l', 'patella_r'],
    view: 'anterior',
    summary: 'Insertion of quadriceps femoris on the base of the patella.',
    prompts: [
      prompt('muscle', 'quadriceps femoris', ['quadriceps femoris', 'quadriceps', 'quadriceps femoris muscle'], 'quadriceps femoris · four-headed front thigh muscle'),
      prompt('site', 'base of patella', ['base of patella', 'base of the patella', 'patellar base'], 'base of patella · broad upper end of the kneecap'),
    ],
  },
  {
    id: 'semitendinosus_insertion',
    muscleId: 'semitendinosus',
    muscleName: 'semitendinosus',
    siteName: 'pes anserinus',
    role: 'insertion',
    regionLabel: 'KNEE',
    meshNames: ['insertion_semitend_l', 'insertion_semitend_r'],
    muscleMeshes: ['semitend_l', 'semitend_r'],
    boneMeshes: ['tibia_l', 'tibia_r'],
    view: 'anterior-medial',
    summary: 'Insertion of semitendinosus on the pes anserinus of the tibia.',
    limit: 'Sartorius and gracilis insert on the same pes anserinus area. Their strips are not packed.',
    prompts: [
      prompt('muscle', 'semitendinosus', ['semitendinosus', 'semitendinosus muscle'], 'semitendinosus · medial hamstring with a long tendon'),
      prompt('site', 'pes anserinus', ['pes anserinus', 'pes anserine'], 'pes anserinus · goose-foot tendons on the inner tibia'),
    ],
  },
  {
    id: 'semimembranosus_insertion',
    muscleId: 'semimembranosus',
    muscleName: 'semimembranosus',
    siteName: 'medial condyle of tibia',
    role: 'insertion',
    regionLabel: 'KNEE',
    meshNames: ['insertion_semimemb_l', 'insertion_semimemb_r'],
    muscleMeshes: ['semimemb_l', 'semimemb_r'],
    boneMeshes: ['tibia_l', 'tibia_r'],
    view: 'posterior',
    summary: 'Insertion of semimembranosus on the medial condyle of the tibia.',
    prompts: [
      prompt('muscle', 'semimembranosus', ['semimembranosus', 'semimembranosus muscle'], 'semimembranosus · deep medial hamstring'),
      prompt('site', 'medial condyle of tibia', ['medial condyle of tibia', 'medial condyle of the tibia', 'medial tibial condyle'], 'medial condyle of tibia · back of the inner tibial plateau', TIBIAL_CONDYLE_CHOICES),
    ],
  },
  {
    id: 'biceps_femoris_insertion',
    muscleId: 'biceps_femoris',
    muscleName: 'biceps femoris',
    siteName: 'head of fibula',
    role: 'insertion',
    regionLabel: 'KNEE',
    meshNames: ['insertion_bf_l', 'insertion_bf_r'],
    muscleMeshes: ['bf_long_l', 'bf_long_r', 'bf_short_l', 'bf_short_r'],
    boneMeshes: ['fibula_l', 'fibula_r'],
    view: 'posterior-lateral',
    summary: 'Insertion of biceps femoris on the head of the fibula.',
    prompts: [
      prompt('muscle', 'biceps femoris', ['biceps femoris', 'biceps femoris muscle'], 'biceps femoris · lateral hamstring'),
      prompt('site', 'head of fibula', ['head of fibula', 'head of the fibula', 'fibular head'], 'head of fibula · top of the thin outer leg bone'),
    ],
  },
  {
    id: 'popliteus_insertion',
    muscleId: 'popliteus',
    muscleName: 'popliteus',
    siteName: 'posterior surface of tibia',
    role: 'insertion',
    regionLabel: 'KNEE',
    meshNames: ['insertion_popliteus_l', 'insertion_popliteus_r'],
    muscleMeshes: ['popliteus_l', 'popliteus_r'],
    boneMeshes: ['tibia_l', 'tibia_r'],
    view: 'posterior',
    summary: 'Insertion of popliteus on the posterior surface of the tibia, above the soleal line.',
    prompts: [
      prompt('muscle', 'popliteus', ['popliteus', 'popliteus muscle'], 'popliteus · unlocks the extended knee'),
      prompt('site', 'posterior surface of tibia', ['posterior surface of tibia', 'posterior surface of the tibia', 'posterior tibia'], 'posterior surface of tibia · back of the upper tibia', POSTERIOR_TIBIA_CHOICES),
    ],
  },
  // ——— shoulder ———
  {
    id: 'supraspinatus_origin',
    muscleId: 'supraspinatus',
    muscleName: 'supraspinatus',
    siteName: 'supraspinous fossa',
    regionLabel: 'SHOULDER',
    meshNames: ['origin_supraspinatus_l', 'origin_supraspinatus_r'],
    muscleMeshes: ['supra_l', 'supra_r'],
    boneMeshes: ['scapula_l', 'scapula_r'],
    view: 'posterior',
    summary: 'Origin of supraspinatus on the supraspinous fossa of the scapula.',
    prompts: [
      prompt('muscle', 'supraspinatus', ['supraspinatus', 'supraspinatus muscle'], 'supraspinatus · rotator cuff above the scapular spine'),
      prompt('site', 'supraspinous fossa', ['supraspinous fossa', 'supraspinous fossa of scapula'], 'supraspinous fossa · hollow above the scapular spine'),
    ],
  },
  {
    id: 'infraspinatus_origin',
    muscleId: 'infraspinatus',
    muscleName: 'infraspinatus',
    siteName: 'infraspinous fossa',
    regionLabel: 'SHOULDER',
    meshNames: ['origin_infraspinatus_l', 'origin_infraspinatus_r'],
    muscleMeshes: ['infra_l', 'infra_r'],
    boneMeshes: ['scapula_l', 'scapula_r'],
    view: 'posterior',
    summary: 'Origin of infraspinatus on the infraspinous fossa of the scapula.',
    prompts: [
      prompt('muscle', 'infraspinatus', ['infraspinatus', 'infraspinatus muscle'], 'infraspinatus · rotator cuff below the scapular spine'),
      prompt('site', 'infraspinous fossa', ['infraspinous fossa', 'infraspinous fossa of scapula'], 'infraspinous fossa · hollow below the scapular spine'),
    ],
  },
  {
    id: 'teres_minor_origin',
    muscleId: 'teres_minor',
    muscleName: 'teres minor',
    siteName: 'lateral border of scapula',
    regionLabel: 'SHOULDER',
    meshNames: ['origin_teres_minor_l', 'origin_teres_minor_r'],
    muscleMeshes: ['teres_min_l', 'teres_min_r'],
    boneMeshes: ['scapula_l', 'scapula_r'],
    view: 'posterior',
    summary: 'Origin of teres minor on the lateral border of the scapula.',
    prompts: [
      prompt('muscle', 'teres minor', ['teres minor', 'teres minor muscle'], 'teres minor · narrow rotator-cuff muscle'),
      prompt('site', 'lateral border of scapula', ['lateral border of scapula', 'lateral border of the scapula', 'lateral scapular border'], 'lateral border of scapula · outer edge of the shoulder blade', SCAPULAR_BORDER_CHOICES),
    ],
  },
  {
    id: 'subscapularis_origin',
    muscleId: 'subscapularis',
    muscleName: 'subscapularis',
    siteName: 'subscapular fossa',
    regionLabel: 'SHOULDER',
    meshNames: ['origin_subscapularis_l', 'origin_subscapularis_r'],
    muscleMeshes: ['subscap_l', 'subscap_r'],
    boneMeshes: ['scapula_l', 'scapula_r'],
    view: 'anterior',
    summary: 'Origin of subscapularis on the subscapular fossa of the scapula.',
    prompts: [
      prompt('muscle', 'subscapularis', ['subscapularis', 'subscapularis muscle'], 'subscapularis · rotator cuff on the rib side of the scapula'),
      prompt('site', 'subscapular fossa', ['subscapular fossa', 'subscapular fossa of scapula'], 'subscapular fossa · rib-side surface of the shoulder blade'),
    ],
  },
  {
    id: 'deltoid_acromial_origin',
    muscleId: 'deltoid',
    muscleName: 'acromial part of deltoid',
    siteName: 'acromion',
    regionLabel: 'SHOULDER',
    meshNames: ['origin_deltoid_acromial_l', 'origin_deltoid_acromial_r'],
    muscleMeshes: ['delt_acro_l', 'delt_acro_r'],
    boneMeshes: ['scapula_l', 'scapula_r'],
    view: 'lateral',
    summary: 'Origin of the acromial part of deltoid on the acromion.',
    limit: 'This highlight is the acromial part only. The clavicular and spinal parts are not packed.',
    prompts: [
      prompt('muscle', 'acromial part of deltoid', ['acromial part of deltoid', 'acromial part of the deltoid', 'middle deltoid'], 'acromial part of deltoid · middle shoulder cap', DELTOID_PART_CHOICES),
      prompt('site', 'acromion', ['acromion'], 'acromion · bony tip of the shoulder'),
    ],
  },
  {
    id: 'supraspinatus_insertion',
    muscleId: 'supraspinatus',
    muscleName: 'supraspinatus',
    siteName: 'greater tubercle of humerus',
    role: 'insertion',
    regionLabel: 'SHOULDER',
    meshNames: ['insertion_supraspinatus_l', 'insertion_supraspinatus_r'],
    muscleMeshes: ['supra_l', 'supra_r'],
    boneMeshes: ['humerus_l', 'humerus_r'],
    view: 'lateral',
    summary: 'Insertion of supraspinatus on the greater tubercle of the humerus.',
    prompts: [
      prompt('muscle', 'supraspinatus', ['supraspinatus', 'supraspinatus muscle'], 'supraspinatus · rotator cuff above the scapular spine'),
      prompt('site', 'greater tubercle of humerus', ['greater tubercle of humerus', 'greater tubercle of the humerus', 'greater tuberosity'], 'greater tubercle of humerus · outer top of the arm bone', GREATER_TUBERCLE_CHOICES),
    ],
  },
  {
    id: 'subscapularis_insertion',
    muscleId: 'subscapularis',
    muscleName: 'subscapularis',
    siteName: 'lesser tubercle of humerus',
    role: 'insertion',
    regionLabel: 'SHOULDER',
    meshNames: ['insertion_subscapularis_l', 'insertion_subscapularis_r'],
    muscleMeshes: ['subscap_l', 'subscap_r'],
    boneMeshes: ['humerus_l', 'humerus_r'],
    view: 'anterior',
    summary: 'Insertion of subscapularis on the lesser tubercle of the humerus.',
    prompts: [
      prompt('muscle', 'subscapularis', ['subscapularis', 'subscapularis muscle'], 'subscapularis · rotator cuff on the rib side of the scapula'),
      prompt('site', 'lesser tubercle of humerus', ['lesser tubercle of humerus', 'lesser tubercle of the humerus', 'lesser tuberosity'], 'lesser tubercle of humerus · front top of the arm bone', LESSER_TUBERCLE_CHOICES),
    ],
  },
  {
    id: 'deltoid_insertion',
    muscleId: 'deltoid',
    muscleName: 'deltoid',
    siteName: 'deltoid tuberosity',
    role: 'insertion',
    regionLabel: 'SHOULDER',
    meshNames: ['insertion_deltoid_l', 'insertion_deltoid_r'],
    muscleMeshes: ['delt_clav_l', 'delt_clav_r', 'delt_acro_l', 'delt_acro_r', 'delt_spin_l', 'delt_spin_r'],
    boneMeshes: ['humerus_l', 'humerus_r'],
    view: 'lateral',
    summary: 'Insertion of deltoid on the deltoid tuberosity of the humerus.',
    prompts: [
      prompt('muscle', 'deltoid', ['deltoid', 'deltoid muscle'], 'deltoid · shoulder cap'),
      prompt('site', 'deltoid tuberosity', ['deltoid tuberosity', 'deltoid tubercle'], 'deltoid tuberosity · rough patch mid-arm'),
    ],
  },
]

const BY_ID = new Map(HIP_ATTACHMENTS.map((row) => [row.id, row]))
const BY_MUSCLE = new Map<string, HipAttachment[]>()
for (const row of HIP_ATTACHMENTS) {
  const rows = BY_MUSCLE.get(row.muscleId) ?? []
  rows.push(row)
  BY_MUSCLE.set(row.muscleId, rows)
}
const BY_MESH = new Map<string, HipAttachment>()
for (const row of HIP_ATTACHMENTS) {
  for (const name of row.meshNames) BY_MESH.set(name, row)
}

export function hipAttachmentById(id: string): HipAttachment | undefined {
  return BY_ID.get(id)
}

/** Every packed footprint for a playable muscle: origin and insertion rows. */
export function hipAttachmentsForMuscle(muscleId: string): readonly HipAttachment[] {
  return BY_MUSCLE.get(muscleId) ?? []
}

/** The first packed footprint for a playable muscle, origin rows first. */
export function hipAttachmentForMuscle(muscleId: string): HipAttachment | undefined {
  const rows = hipAttachmentsForMuscle(muscleId)
  return rows.find((row) => attachmentRole(row) === 'origin') ?? rows[0]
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
