/**
 * Packed ligaments, tendons, and fascia.
 * Ligaments are the Ligaments drill. Tendons and fascia stay in View.
 * No Rehab or Sport cards are attached here.
 */

export type TissueKind = 'ligament' | 'tendon' | 'fascia'

export type TissueRegion = 'ankle' | 'foot' | 'knee' | 'hip' | 'pelvis' | 'leg' | 'wrist'

export const TISSUE_REGIONS: { id: TissueRegion; label: string }[] = [
  { id: 'ankle', label: 'Ankle' },
  { id: 'foot', label: 'Foot' },
  { id: 'knee', label: 'Knee' },
  { id: 'hip', label: 'Hip' },
  { id: 'pelvis', label: 'Pelvis' },
  { id: 'leg', label: 'Leg' },
  { id: 'wrist', label: 'Wrist' },
]

export type TissueItem = {
  id: string
  kind: TissueKind
  region: TissueRegion
  meshNames: string[]
  displayName: string
  aliases: string[]
}

const LR = (key: string): string[] => [`${key}_l`, `${key}_r`]

function item(
  id: string,
  kind: TissueKind,
  region: TissueRegion,
  meshNames: string[],
  displayName: string,
  aliases: string[],
): TissueItem {
  return { id, kind, region, meshNames, displayName, aliases }
}

/** Packed ligaments, tendons, and fascia that can be shown in View. */
export const TISSUE: TissueItem[] = [
  item('atfl', 'ligament', 'ankle', LR('atfl'), 'anterior talofibular ligament', [
    'anterior talofibular ligament',
    'ATFL',
    'anterior talo-fibular ligament',
    'anterior talofibular',
    'left anterior talofibular ligament',
    'right anterior talofibular ligament',
  ]),
  item('cfl', 'ligament', 'ankle', LR('cfl'), 'calcaneofibular ligament', [
    'calcaneofibular ligament',
    'CFL',
    'calcaneo-fibular ligament',
    'calcaneofibular',
    'left calcaneofibular ligament',
    'right calcaneofibular ligament',
  ]),
  item('ptfl', 'ligament', 'ankle', LR('ptfl'), 'posterior talofibular ligament', [
    'posterior talofibular ligament',
    'PTFL',
    'posterior talo-fibular ligament',
    'posterior talofibular',
    'left posterior talofibular ligament',
    'right posterior talofibular ligament',
  ]),
  item('aitfl', 'ligament', 'ankle', LR('aitfl'), 'anterior tibiofibular ligament', [
    'anterior tibiofibular ligament',
    'AITFL',
    'anterior inferior tibiofibular ligament',
    'AITFL ligament',
    'high ankle ligament',
    'syndesmotic ligament',
    'anterior tibio-fibular ligament',
    'left anterior tibiofibular ligament',
    'right anterior tibiofibular ligament',
  ]),
  item('pitfl', 'ligament', 'ankle', LR('pitfl'), 'posterior tibiofibular ligament', [
    'posterior tibiofibular ligament',
    'PITFL',
    'posterior inferior tibiofibular ligament',
    'posterior tibio-fibular ligament',
    'left posterior tibiofibular ligament',
    'right posterior tibiofibular ligament',
  ]),
  item('trans_tibfib', 'ligament', 'ankle', LR('trans_tibfib'), 'transverse tibiofibular ligament', [
    'transverse tibiofibular ligament',
    'transverse inferior tibiofibular ligament',
    'inferior transverse ligament',
    'transverse tibio-fibular ligament',
    'left transverse tibiofibular ligament',
    'right transverse tibiofibular ligament',
  ]),
  item('deltoid_ligament', 'ligament', 'ankle', LR('deltoid'), 'deltoid ligament', [
    'deltoid ligament',
    'medial ligament of ankle',
    'medial ankle ligament',
    'tibionavicular ligament',
    'tibiocalcaneal ligament',
    'posterior tibiotalar ligament',
    'left deltoid ligament',
    'right deltoid ligament',
  ]),
  item('cervical_ligament', 'ligament', 'ankle', LR('cervical_talocalc'), 'cervical ligament', [
    'cervical ligament',
    'anterior talocalcaneal ligament',
    'cervical ligament of ankle',
    'cervical talocalcaneal ligament',
    'left cervical ligament',
    'right cervical ligament',
  ]),
  item('interosseous_talocalcaneal', 'ligament', 'ankle', LR('io_talocalc'), 'interosseous talocalcaneal ligament', [
    'interosseous talocalcaneal ligament',
    'interosseus talocalcaneal ligament',
    'ligament of the sinus tarsi',
    'left interosseous talocalcaneal ligament',
    'right interosseous talocalcaneal ligament',
  ]),
  item('posterior_talocalcaneal', 'ligament', 'ankle', LR('post_talocalc'), 'posterior talocalcaneal ligament', [
    'posterior talocalcaneal ligament',
    'posterior talocalcaneal',
    'left posterior talocalcaneal ligament',
    'right posterior talocalcaneal ligament',
  ]),
  item('medial_talocalcaneal', 'ligament', 'ankle', LR('med_talocalc'), 'medial talocalcaneal ligament', [
    'medial talocalcaneal ligament',
    'medial talocalcaneal',
    'left medial talocalcaneal ligament',
    'right medial talocalcaneal ligament',
  ]),
  item('flexor_retinaculum_ankle', 'fascia', 'ankle', LR('flex_retinac_ankle'), 'flexor retinaculum of ankle', [
    'flexor retinaculum of ankle',
    'flexor retinaculum of the ankle',
    'laciniate ligament',
    'medial retinaculum of ankle',
    'left flexor retinaculum of ankle',
    'right flexor retinaculum of ankle',
  ]),
  item('long_plantar', 'ligament', 'foot', LR('long_plantar'), 'long plantar ligament', [
    'long plantar ligament',
    'long plantar',
    'plantar tarsal ligament',
    'left long plantar ligament',
    'right long plantar ligament',
  ]),
  item('spring_ligament', 'ligament', 'foot', LR('spring'), 'plantar calcaneonavicular ligament', [
    'plantar calcaneonavicular ligament',
    'spring ligament',
    'spring ligament of the foot',
    'calcaneonavicular ligament',
    'left plantar calcaneonavicular ligament',
    'right plantar calcaneonavicular ligament',
    'left spring ligament',
    'right spring ligament',
  ]),
  item('bifurcate', 'ligament', 'foot', LR('bifurcate'), 'bifurcate ligament', [
    'bifurcate ligament',
    'bifurcated ligament',
    'Chopart ligament',
    'ligamentum bifurcatum',
    'left bifurcate ligament',
    'right bifurcate ligament',
  ]),
  item('dorsal_tarsometatarsal', 'ligament', 'foot', LR('dorsal_tmt'), 'dorsal tarsometatarsal ligaments', [
    'dorsal tarsometatarsal ligaments',
    'dorsal tarsometatarsal ligament',
    'dorsal Lisfranc ligaments',
    'Lisfranc ligaments',
    'Lisfranc complex',
    'left dorsal tarsometatarsal ligaments',
    'right dorsal tarsometatarsal ligaments',
  ]),
  item('plantar_tarsometatarsal', 'ligament', 'foot', LR('plantar_tmt'), 'plantar tarsometatarsal ligaments', [
    'plantar tarsometatarsal ligaments',
    'plantar tarsometatarsal ligament',
    'plantar Lisfranc ligaments',
    'left plantar tarsometatarsal ligaments',
    'right plantar tarsometatarsal ligaments',
  ]),
  item('cuneometatarsal_interosseous', 'ligament', 'foot', LR('cuneometatarsal_io'), 'cuneometatarsal interosseous ligaments', [
    'cuneometatarsal interosseous ligaments',
    'cuneometatarsal interosseus ligaments',
    'Lisfranc interosseous ligaments',
    'interosseous tarsometatarsal ligaments',
    'Lisfranc ligament',
    'left cuneometatarsal interosseous ligaments',
    'right cuneometatarsal interosseous ligaments',
  ]),
  item('acl', 'ligament', 'knee', LR('acl'), 'anterior cruciate ligament', [
    'anterior cruciate ligament',
    'ACL',
    'anterior cruciate',
    'left anterior cruciate ligament',
    'right anterior cruciate ligament',
  ]),
  item('pcl', 'ligament', 'knee', LR('pcl'), 'posterior cruciate ligament', [
    'posterior cruciate ligament',
    'PCL',
    'posterior cruciate',
    'left posterior cruciate ligament',
    'right posterior cruciate ligament',
  ]),
  item('lcl', 'ligament', 'knee', LR('lcl'), 'fibular collateral ligament', [
    'fibular collateral ligament',
    'lateral collateral ligament',
    'LCL',
    'lateral collateral ligament of knee',
    'fibular collateral',
    'left fibular collateral ligament',
    'right fibular collateral ligament',
    'left lateral collateral ligament',
    'right lateral collateral ligament',
  ]),
  item('ischiofemoral', 'ligament', 'hip', LR('ischiofemoral'), 'ischiofemoral ligament', [
    'ischiofemoral ligament',
    'ischiofemoral',
    'left ischiofemoral ligament',
    'right ischiofemoral ligament',
  ]),
  item('iliofemoral_descending', 'ligament', 'hip', LR('iliofemoral_desc'), 'iliofemoral ligament, descending part', [
    'iliofemoral ligament, descending part',
    'descending part of the iliofemoral ligament',
    'descending iliofemoral ligament',
    'vertical band of the iliofemoral ligament',
    'left iliofemoral ligament, descending part',
    'right iliofemoral ligament, descending part',
  ]),
  item('transverse_acetabular', 'ligament', 'hip', LR('trans_acetabular'), 'transverse acetabular ligament', [
    'transverse acetabular ligament',
    'transverse ligament of the acetabulum',
    'left transverse acetabular ligament',
    'right transverse acetabular ligament',
  ]),
  item('sacrospinous', 'ligament', 'pelvis', LR('sacrospinous'), 'sacrospinous ligament', [
    'sacrospinous ligament',
    'sacrospinous',
    'left sacrospinous ligament',
    'right sacrospinous ligament',
  ]),
  item('calcaneal_tendon', 'tendon', 'leg', LR('calcaneal'), 'calcaneal tendon', [
    'calcaneal tendon',
    'Achilles tendon',
    'Achilles',
    'tendo calcaneus',
    'heel tendon',
    'left calcaneal tendon',
    'right calcaneal tendon',
    'left Achilles tendon',
    'right Achilles tendon',
  ]),
  item('it_tract', 'fascia', 'leg', LR('it_tract'), 'iliotibial tract', [
    'iliotibial tract',
    'iliotibial band',
    'IT band',
    'ITB',
    'IT tract',
    'fascia lata tract',
    'left iliotibial tract',
    'right iliotibial tract',
    'left IT band',
    'right IT band',
  ]),
  item('flexor_retinaculum_wrist', 'fascia', 'wrist', LR('flex_retinac'), 'flexor retinaculum of wrist', [
    'flexor retinaculum of wrist',
    'flexor retinaculum',
    'transverse carpal ligament',
    'TCL',
    'carpal flexor retinaculum',
    'left flexor retinaculum of wrist',
    'right flexor retinaculum of wrist',
  ]),
]

export const TISSUE_BY_ID = new Map(TISSUE.map((item) => [item.id, item]))

export function isTissueMeshKind(kind: string): boolean {
  return kind === 'ligament' || kind === 'tendon' || kind === 'fascia'
}
