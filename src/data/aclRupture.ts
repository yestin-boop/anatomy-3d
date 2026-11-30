/**
 * ACL rupture. Lesson 5, Injury 1, from the HPHS4107 knee lecture.
 * One Rehab case in its own Knee group. The packed anterior cruciate
 * ligament is already seated. No new mesh, no painted tear, no motion.
 */
import { matchAliases, normalizeAnswerText, type AnswerMatchMode } from './answerMatch'

export type AclHit =
  | 'acl'
  | 'other-side'
  | 'pcl'
  | 'lcl'
  | 'medial-meniscus'
  | 'lateral-meniscus'
  | 'bone'
  | 'other'

/** The ligament stays the target. The triad card may also show the medial meniscus. */
export type AclLight = 'acl' | 'triad'

export type AclLearnCard = {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
  light: AclLight
  motion: boolean
}

export type AclReject = {
  aliases: string[]
  message: string
}

export type AclTypeStep = {
  kind: 'type'
  id: string
  region: string
  prompt: string
  official: string
  aliases: string[]
  /** Long phrases only. One entry is the official wording. */
  choices?: readonly string[]
  hint: string
  reveal: string
  light: AclLight
  /** A finished wrong phrase. Not marked correct. */
  rejects?: AclReject[]
}

export type AclTapStep = {
  kind: 'tap'
  id: string
  region: string
  prompt: string
  accept: AclHit[]
  revealName: string
  correct: string
  wrong: Record<AclHit, string>
  hint: string
  light: AclLight
}

export type AclQuizStep = AclTypeStep | AclTapStep

export type AclSourceLink = {
  label: string
  href: string
}

/** Right mesh is the case. The left copy is a wrong-side tap. */
export const ACL_MESHES: readonly string[] = ['acl_r', 'acl_l']

/** Packed neighbours. Quieter than the ACL. Not this lesson. */
export const ACL_QUIET_LIGAMENTS: readonly string[] = ['pcl_r', 'lcl_r']

/** Shown only on the unhappy-triad card, and only if it reads. */
export const ACL_MEDIAL_MENISCUS: readonly string[] = ['med_meniscus_r']

/** Bones that hold the knee frame. The meshes are not moved. */
export const ACL_CONTEXT_BONES: readonly string[] = ['femur_r', 'tibia_r', 'fibula_r', 'patella_r']

/** Share of each long bone kept at the knee end. Distal femur, proximal tibia and fibula. */
/** Distal femur and proximal tibia kept in the knee frame. The fibula stays on screen but does not widen the shot. */
export const ACL_JOINT_FRACTION = { femur: 0.1, tibia: 0.09 } as const

export const ACL_SMA_LINK: AclSourceLink = {
  label: 'Sports Medicine Australia ACL fact sheet',
  href: 'https://sma.org.au/resources/injury-fact-sheets/acl-injury-2/',
}

export const ACL_MELBOURNE_LINK: AclSourceLink = {
  label: 'Melbourne ACL Rehabilitation Guide 2.0',
  href: 'https://melbourneaclguide.com/docs/ACL_Guide.pdf',
}

export const ACL_ASPETAR_LINK: AclSourceLink = {
  label: 'Aspetar ACL Rehabilitation Protocol',
  href: 'https://www.aspetar.com/en/professionals/aspetar-clinical-guidelines/acl-rehabilitation-protocol',
}

/** Lecture video on the opening slide. Cited, not embedded. */
export const ACL_VIDEO_LINK: AclSourceLink = {
  label: 'video link',
  href: 'https://www.youtube.com/watch?v=7LtDc1ExinM',
}

export const ACL_SOURCE_LINKS: readonly AclSourceLink[] = [ACL_SMA_LINK, ACL_MELBOURNE_LINK, ACL_ASPETAR_LINK]

/**
 * Phrases a Learn paragraph may turn into a link. The sentence stays the
 * lecture’s or the one cited source-gap. Nothing else is fetched into the card.
 */
export const ACL_INLINE_LINKS: readonly { phrase: string; link: AclSourceLink }[] = [
  { phrase: 'Sports Medicine Australia’s ACL fact sheet', link: ACL_SMA_LINK },
  { phrase: ACL_MELBOURNE_LINK.label, link: ACL_MELBOURNE_LINK },
  { phrase: ACL_ASPETAR_LINK.label, link: ACL_ASPETAR_LINK },
  { phrase: ACL_VIDEO_LINK.label, link: ACL_VIDEO_LINK },
]

export const ACL_LEARN: readonly AclLearnCard[] = [
  {
    id: 'scenario',
    kicker: 'Rehab · Knee',
    title: 'ACL rupture',
    light: 'acl',
    motion: false,
    paragraphs: [
      'This is Lesson 5, Injury 1: anterior cruciate ligament (ACL) rupture.',
      'The lecture classifies ACL injury in three grades: Grade 1, suffered mild damage; Grade 2, partial torn; Grade 3, complete torn.',
      'The opening slide illustrates the injury with soccer stills and a video link. That is a lecture illustration, not a named patient’s story.',
      'Those grades are teaching drawings. The packed ligament in this model is not shown torn.',
    ],
  },
  {
    id: 'anatomy',
    kicker: 'Anatomy',
    title: 'The anterior cruciate ligament',
    light: 'acl',
    motion: false,
    paragraphs: [
      'The lecture’s knee ligament list is: anterior cruciate ligament (ACL), posterior cruciate ligament (PCL), medial collateral ligament (MCL), and lateral collateral ligament (LCL).',
      'This case is the ACL. The model already has a packed ACL you can look at.',
      'Sports Medicine Australia’s ACL fact sheet says the ACL prevents the thigh bone from moving forwards during weight bearing and also helps to prevent rotational movement of the knee. That sentence is a cited source, not the lecture’s own wording, and it is not an official answer in this case.',
    ],
  },
  {
    id: 'mechanism',
    kicker: 'Mechanism',
    title: 'Cutting, landing, or a blow',
    light: 'acl',
    motion: false,
    paragraphs: [
      'Non-contact injuries are 70–80%: sudden deceleration, change of direction (“cutting”), or landing from a jump, with poor dynamic alignment (knee valgus, limited hip and knee flexion).',
      'Contact: a direct blow to the knee, often with a valgus force.',
      'The lecture figure labels a dynamic valgus pattern with femoral adduction, knee abduction, and ankle eversion.',
      'A later slide lists a high-risk “point of no return” landing pattern. The lecture has that table. It is not a drill to perform here.',
    ],
  },
  {
    id: 'risks',
    kicker: 'Risk',
    title: 'What can change, and what cannot',
    light: 'acl',
    motion: false,
    paragraphs: [
      'Modifiable: neuromuscular imbalances (leg dominance), high-risk landing patterns (valgus), weak hip stabilizers, and poor hamstring strength relative to quadriceps (H:Q ratio).',
      'Non-modifiable: female, previous ACL injury, genetic predisposition.',
    ],
  },
  {
    id: 'assessment',
    kicker: 'Assessment',
    title: 'Swelling, then the ligament tests',
    light: 'acl',
    motion: false,
    paragraphs: [
      'Observation: rapid, large effusion (hemarthrosis).',
      'Palpation: joint line tenderness if there is meniscal involvement, and warmth.',
      'Ligamentous tests: Lachman test (most sensitive/specific), and Anterior Drawer.',
      'Functional: inability to bear weight; severe instability.',
    ],
  },
  {
    id: 'tests',
    kicker: 'Special test',
    title: 'Lachman, then Anterior Drawer',
    light: 'acl',
    motion: false,
    paragraphs: [
      'Both tests are used to feel the integrity / laxity of the joint, by observing a tibia anterior shifting. The lecture figure also draws a “soft end feel” label.',
      'Lachman’s test, as printed on the lecture figure: the knee is shown at 20°–30°, with the tibia drawn anteriorly. The slide credits educomonlinece.com.',
      'Anterior Drawer test, as printed on the lecture figure: the knee is shown at 90°, with an anterior shift marked “> 5 mm,” and the caption “Anterior Cruciate Ligament Insufficiency.” The slide credits www.cpdo.com.au.',
      'The lecture lists Lachman as the most sensitive/specific of the two.',
    ],
  },
  {
    id: 'prehab',
    kicker: 'Prehab',
    title: 'Prepare the knee before surgery',
    light: 'acl',
    motion: false,
    paragraphs: [
      'Prehabilitation (Prehab) is exercise and rehabilitation performed before ACL reconstruction surgery to prepare the knee for better post-operative recovery.',
      'Patients who enter surgery with less swelling, full knee extension range of motion, good quadriceps strength, and better movement control are more likely to have better outcomes after ACL reconstruction.',
      'The lecture then shows figures from the Melbourne ACL Rehabilitation Guide 2.0 (Randall Cooper and Mick Hughes). The pre-op phase is “injury recovery and readiness for surgery.” The most important goals printed on that figure are: eliminate swelling; regain full range of motion; and regain 90% strength in the quads and hamstring compared with the other side.',
      'The lecture also shows the Aspetar ACL Rehabilitation Protocol, 2023-24 edition.',
    ],
  },
  {
    id: 'triad',
    kicker: 'Related injury',
    title: 'The unhappy triad',
    light: 'triad',
    motion: false,
    paragraphs: [
      'The “unhappy triad” is a severe knee injury involving damage to the anterior cruciate ligament (ACL), the medial collateral ligament (MCL), and the medial meniscus.',
      'It typically occurs from a sudden force to the outside of the knee while the foot is planted, often in contact sports.',
    ],
  },
]

export const ACL_QUIZ: readonly AclQuizStep[] = [
  {
    kind: 'type',
    id: 'type-ligament',
    region: 'NAME IT',
    prompt: 'Type the ligament this Lesson 5 injury is about.',
    official: 'anterior cruciate ligament',
    aliases: ['anterior cruciate ligament', 'anterior cruciate', 'ACL'],
    hint: 'It is the first cruciate the lecture names, the one that sits toward the front of the notch.',
    reveal:
      'Injury 1 is anterior cruciate ligament (ACL) rupture. Official wording keeps the mid-length name, not just the letters.',
    light: 'acl',
    rejects: [
      {
        aliases: ['posterior cruciate ligament', 'posterior cruciate', 'PCL'],
        message: `Posterior cruciate ligament is another ligament on the lecture list. This case is the anterior cruciate ligament.`,
      },
      {
        aliases: ['medial collateral ligament', 'medial collateral', 'MCL'],
        message: `Medial collateral ligament is another ligament on the lecture list. This case is the anterior cruciate ligament.`,
      },
      {
        aliases: ['lateral collateral ligament', 'lateral collateral', 'LCL', 'fibular collateral ligament'],
        message: `Lateral collateral ligament is another ligament on the lecture list. This case is the anterior cruciate ligament.`,
      },
    ],
  },
  {
    kind: 'tap',
    id: 'tap-acl',
    region: 'FIND IT',
    prompt: 'Tap the anterior cruciate ligament on the right knee.',
    accept: ['acl'],
    revealName: 'anterior cruciate ligament',
    correct:
      'That is the packed anterior cruciate ligament. This case does not ask you to find the PCL or the collateral ligaments.',
    hint: 'It is the packed cruciate in the notch, on the right knee.',
    wrong: {
      acl: 'That is the packed anterior cruciate ligament.',
      'other-side': 'That is the other knee. This case is the right knee.',
      pcl: 'That is the posterior cruciate ligament. This case does not ask you to find the PCL or the collateral ligaments.',
      lcl: 'That is the lateral collateral ligament. This case does not ask you to find the PCL or the collateral ligaments.',
      'medial-meniscus': 'That is the medial meniscus. Tap the anterior cruciate ligament on the right knee.',
      'lateral-meniscus': 'That is the lateral meniscus. Tap the anterior cruciate ligament on the right knee.',
      bone: 'That is bone. The anterior cruciate ligament sits in the notch of the right knee.',
      other: 'Tap the anterior cruciate ligament on the right knee.',
    },
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-lachman',
    region: 'NAME IT',
    prompt: 'Type the ligamentous test the lecture calls most sensitive and specific.',
    official: 'Lachman test',
    aliases: ['Lachman test', 'Lachman’s test', "Lachman's test", 'Lachmans test', 'Lachman'],
    hint: 'The lecture figure shows the knee at about 20 to 30 degrees.',
    reveal:
      'The Lachman test is listed as most sensitive/specific. The figure shows the knee at 20°–30°, looking for a tibia anterior shift.',
    light: 'acl',
    rejects: [
      {
        aliases: ['Anterior Drawer test', 'Anterior Drawer', 'anterior drawer test', 'anterior drawer'],
        message:
          'Both tests are used. The lecture calls the Lachman test the most sensitive and specific.',
      },
    ],
  },
  {
    kind: 'type',
    id: 'type-drawer',
    region: 'NAME IT',
    prompt: 'Type the other ACL ligamentous test the lecture names beside Lachman.',
    official: 'Anterior Drawer test',
    aliases: ['Anterior Drawer test', 'Anterior Drawer', 'anterior drawer test', 'anterior drawer'],
    hint: 'The lecture figure shows the knee at 90 degrees, with a shift marked greater than 5 millimetres.',
    reveal:
      'Anterior Drawer is the other named test. The figure shows the knee at 90° and marks an anterior shift of more than 5 mm as anterior cruciate ligament insufficiency. Both tests feel integrity / laxity by a tibia anterior shifting.',
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-grade',
    region: 'GRADE',
    prompt: 'On the lecture’s classification slide, what is a complete torn ACL called?',
    official: 'Grade 3',
    aliases: ['Grade 3'],
    choices: ['Grade 3', 'Grade 1', 'Grade 2'],
    hint: 'Grade 1 is suffered mild damage. Grade 2 is partial torn.',
    reveal:
      'The lecture’s figures are Grade 1, suffered mild damage; Grade 2, partial torn; and Grade 3, complete torn. These are teaching drawings, not a change to the packed mesh.',
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-mechanism',
    region: 'MECHANISM',
    prompt: 'How do most ACL ruptures happen in the lecture?',
    official: 'non-contact (70-80%): deceleration, cutting, or landing with poor dynamic alignment',
    aliases: ['non-contact (70-80%): deceleration, cutting, or landing with poor dynamic alignment'],
    choices: [
      'non-contact (70-80%): deceleration, cutting, or landing with poor dynamic alignment',
      'contact only: a direct blow to the knee, often with a valgus force',
      'a sudden force to the outside of the planted knee (the unhappy triad mechanism)',
    ],
    hint: 'The lecture gives a 70 to 80 percent figure, and names cutting and landing.',
    reveal:
      'Non-contact injuries are 70–80%: sudden deceleration, cutting, or landing from a jump with poor dynamic alignment (knee valgus, limited hip and knee flexion). Contact, a direct blow often with a valgus force, is also taught, but it is not the majority figure.',
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-risk',
    region: 'RISK',
    prompt: 'Which of these is a modifiable risk factor in the lecture?',
    official: 'poor hamstring strength relative to quadriceps',
    aliases: ['poor hamstring strength relative to quadriceps'],
    choices: ['poor hamstring strength relative to quadriceps', 'previous ACL injury', 'genetic predisposition'],
    hint: 'The lecture splits risks into modifiable and non-modifiable. Female, previous ACL injury, and genetic predisposition are the non-modifiable list.',
    reveal:
      'Poor hamstring strength relative to quadriceps (H:Q ratio) is on the modifiable list, with neuromuscular imbalances, high-risk valgus landing patterns, and weak hip stabilizers. Previous ACL injury and genetic predisposition are non-modifiable.',
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-prehab',
    region: 'NAME IT',
    prompt: 'Type the exercise and rehabilitation done before ACL reconstruction surgery.',
    official: 'Prehabilitation',
    aliases: ['Prehabilitation', 'prehab', 'ACL prehabilitation', 'ACL prehab'],
    hint: 'The lecture shortens it to Prehab, and places it before surgery.',
    reveal:
      'Prehabilitation (Prehab) is exercise and rehabilitation performed before ACL reconstruction surgery to prepare the knee for better post-operative recovery.',
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-ready',
    region: 'PREHAB',
    prompt:
      'Patients who enter surgery with which of these are more likely to have better outcomes after ACL reconstruction?',
    official:
      'less swelling, full knee extension range of motion, good quadriceps strength, and better movement control',
    aliases: [
      'less swelling, full knee extension range of motion, good quadriceps strength, and better movement control',
    ],
    choices: [
      'less swelling, full knee extension range of motion, good quadriceps strength, and better movement control',
      'a Melbourne Return to Sport Score of 95 or more',
      'isokinetic strength already above 80% limb symmetry',
    ],
    hint: 'The lecture’s own prehab slide lists four things to have before surgery.',
    reveal:
      'The course’s own prehab slide names less swelling, full knee extension ROM, good quadriceps strength, and better movement control. The 95+ return-to-sport score and the 80% limb-symmetry figures appear later on credited Melbourne and Aspetar figures; they are not the official pre-surgery list on slide 40.',
    light: 'acl',
  },
  {
    kind: 'type',
    id: 'type-triad',
    region: 'RELATED',
    prompt: 'The unhappy triad damages which three structures?',
    official: 'anterior cruciate ligament, medial collateral ligament, and the medial meniscus',
    aliases: ['anterior cruciate ligament, medial collateral ligament, and the medial meniscus'],
    choices: [
      'anterior cruciate ligament, medial collateral ligament, and the medial meniscus',
      'anterior cruciate ligament, lateral collateral ligament, and the lateral meniscus',
      'posterior cruciate ligament, medial collateral ligament, and the patellar tendon',
    ],
    hint: 'The lecture names the ACL, the ligament on the inner side of the knee, and one meniscus.',
    reveal:
      'The unhappy triad involves the anterior cruciate ligament, the medial collateral ligament, and the medial meniscus. It typically occurs from a sudden force to the outside of the knee while the foot is planted, often in contact sports. This case does not start a separate MCL or meniscus module.',
    light: 'acl',
  },
]

function compactNorm(raw: string): string {
  return normalizeAnswerText(raw).replace(/\s+/g, '')
}

function isProperPrefixOfAlias(typed: string, aliases: readonly string[]): boolean {
  const compact = compactNorm(typed)
  if (!compact) return false
  return aliases.some((alias) => {
    const other = compactNorm(alias)
    return other.length > compact.length && other.startsWith(compact)
  })
}

export function aclTypeMatch(step: AclTypeStep, typed: string, mode: AnswerMatchMode = 'live'): boolean {
  return matchAliases(typed, step.aliases, mode, step.official)
}

/** A complete rejected phrase. A short prefix of an accepted answer stays quiet while typing. */
export function aclTypeReject(step: AclTypeStep, typed: string, mode: AnswerMatchMode = 'confirm'): string | null {
  if (!step.rejects) return null
  for (const reject of step.rejects) {
    if (!matchAliases(typed, reject.aliases, 'confirm', reject.aliases[0] ?? '')) continue
    if (mode === 'live' && isProperPrefixOfAlias(typed, step.aliases)) continue
    return reject.message
  }
  return null
}

export function gradeAclTap(step: AclTapStep, hit: AclHit | null): { ok: boolean; message: string } {
  if (hit && step.accept.includes(hit)) return { ok: true, message: step.correct }
  const key = hit ?? 'other'
  return { ok: false, message: step.wrong[key] || step.wrong.other }
}

const RIGHT_BONE = new Set<string>(['femur_r', 'tibia_r', 'fibula_r', 'patella_r'])

export function classifyAclMesh(name: string): AclHit {
  if (name === 'acl_r') return 'acl'
  if (name === 'acl_l') return 'other-side'
  if (name === 'pcl_r' || name === 'pcl_l') return 'pcl'
  if (name === 'lcl_r' || name === 'lcl_l') return 'lcl'
  if (name === 'med_meniscus_r' || name === 'med_meniscus_l') return 'medial-meniscus'
  if (name === 'lat_meniscus_r' || name === 'lat_meniscus_l') return 'lateral-meniscus'
  if (RIGHT_BONE.has(name)) return 'bone'
  if (name.endsWith('_l')) return 'other-side'
  return 'other'
}
