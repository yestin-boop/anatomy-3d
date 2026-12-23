import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import { assetUrl } from '../assetUrl'
import { forEachGlb, glbConcurrency, releaseGlbSessionCache } from './glbLoad'
import type { ViewAttachmentSite, ViewPrefer } from '../data/viewInfo'
import { directionFor, sideFromBox, type AnatomicalView } from '../data/anatomicalViews'
import { muscleVisibleAtLayer, type MuscleLayerFilter } from '../data/muscles'
import { hideOppositePatellar, originPaintForMesh } from '../data/hipAttachments'
import {
  contextIsDimmed,
  footprintOnTop,
  landmarkMarkerShown,
  originFilmVisible,
  type SelectionViewMode,
} from '../data/selectionView'
import { layoutLabels, type LabelBox, type ScreenRect } from './labelLayout'
import {
  boxViewExtents,
  fitDistanceToExtents,
  insetsChanged,
  isFootBoneName,
  ligamentPromptClearance,
  meshSide,
  viewOffsetForBand,
  visibleBand,
  type FramingInsets,
  type ViewExtents,
} from './framing'
import { anklePoseAt, type AnklePose } from './anklePose'
import { limbPoseAt, pivotsFor, type LimbCue, type LimbPose, type PivotEnd } from './limbCue'
import { boxDistance, seatInfluence, type SeatBox } from './muscleSeat'
import {
  ANKLE_FRAME_FILL,
  LIGAMENT_BASE,
  LIGAMENT_DIM,
  LIGAMENT_INFLATE_MM,
  LIGAMENT_LOOK,
  applyLigamentDisplayTreatment,
  ligamentLabel,
  ligamentRole,
  ankleLigamentLabelsVisible,
} from './ligamentLook'
import {
  shouldResumeIdleSpinAfterControlsEnd,
  shouldResumeIdleSpinOnMenuOrExitView,
} from './idleSpin'
import {
  ANKLE_CONTEXT_BONES,
  ANKLE_FRAME_MESHES,
  ANKLE_LIGAMENT_MESHES,
  RIGHT_FOOT_BONES,
  classifyAnkleMesh,
  type AnkleEmphasis,
  type AnkleHit,
} from '../data/ankleSprain'
import {
  HIGH_ANKLE_FRAME_MESHES,
  HIGH_ANKLE_RIGHT_LIGAMENTS,
  HIGH_ANKLE_SHAFT,
  classifyHighAnkleMesh,
  highAnkleHotMeshes,
  type HighAnkleHit,
  type HighAnkleLight,
  type HighAnkleSpan,
} from '../data/highAnkleSprain'
import {
  ACHILLES_CALF_FRACTION,
  ACHILLES_CALF_MESHES,
  ACHILLES_CONTEXT_BONES,
  ACHILLES_CONTRAST_LIGAMENTS,
  ACHILLES_FRAME_MESHES,
  ACHILLES_RIGHT_CALF,
  ACHILLES_TENDON_MESHES,
  achillesHotMeshes,
  classifyAchillesMesh,
  type AchillesHit,
  type AchillesLight,
  type AchillesSpan,
} from '../data/achillesTendinopathy'
import {
  LISFRANC_BASE_FRACTION,
  LISFRANC_CONTRAST,
  LISFRANC_DORSAL_MESHES,
  LISFRANC_INTEROSSEOUS_MESHES,
  LISFRANC_METATARSALS,
  LISFRANC_MIDFOOT_BONES,
  LISFRANC_PLANTAR_MESHES,
  classifyLisfrancMesh,
  type LisfrancHit,
  type LisfrancLight,
  type LisfrancSpan,
} from '../data/lisfrancInjury'
import { classifyStudyMesh, type StudyFocus } from '../data/muscleActions'
import {
  specialPoseAt,
  type SpecialTest,
  type SpecialViewMode,
} from '../data/specialTests'
import {
  ACL_CONTEXT_BONES,
  ACL_JOINT_FRACTION,
  ACL_MEDIAL_MENISCUS,
  ACL_QUIET_LIGAMENTS,
  classifyAclMesh,
  type AclHit,
  type AclLight,
} from '../data/aclRupture'

const _segV = new THREE.Vector3()
const _segW = new THREE.Vector3()
const _segOnRay = new THREE.Vector3()
const _segOnEdge = new THREE.Vector3()

/** Closest gap between a ray and a segment. `along` is negative when that point is behind the camera. */
function raySegmentGap(ray: THREE.Ray, p: THREE.Vector3, q: THREE.Vector3): { radial: number; along: number } {
  const dir = ray.direction
  const edge = _segV.subVectors(q, p)
  const w0 = _segW.subVectors(ray.origin, p)
  const b = dir.dot(edge)
  const c = edge.dot(edge)
  const d = dir.dot(w0)
  const e = edge.dot(w0)
  const denom = c - b * b
  let along: number
  let t: number
  if (denom < 1e-8) {
    along = 0
    t = c > 1e-8 ? e / c : 0
  } else {
    along = (b * e - c * d) / denom
    t = (e - b * d) / denom
    if (along < 0) {
      along = 0
      t = c > 1e-8 ? e / c : 0
    }
  }
  if (t < 0) {
    t = 0
    along = -d
  } else if (t > 1) {
    t = 1
    along = b - d
  }
  _segOnRay.copy(ray.origin).addScaledVector(dir, Math.max(along, 0))
  _segOnEdge.copy(p).addScaledVector(edge, t)
  return { radial: _segOnRay.distanceTo(_segOnEdge), along }
}

export type ViewSubjectFilter = 'both' | 'bones' | 'muscles' | 'attachments'
export type MaterialLook = 'xray' | 'solid'

const GHOST = {
  color: 0xc8ddf5,
  emissive: 0x5b8ec4,
  emissiveIntensity: 0.45,
  opacity: 0.34,
  metalness: 0.08,
  roughness: 0.42,
}

/** Translucent context so the quiz target bone stays clear. */
const BONE_CONTEXT_FADE = {
  color: 0xe9dcc8,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 0.16,
  metalness: 0.04,
  roughness: 0.62,
}

const BONE_CONTEXT_FADE_XRAY = {
  color: 0xc8ddf5,
  emissive: 0x5b8ec4,
  emissiveIntensity: 0.2,
  opacity: 0.12,
  metalness: 0.08,
  roughness: 0.42,
}

const TARGET = {
  color: 0xffffff,
  emissive: 0xe8f0ff,
  emissiveIntensity: 0.55,
  opacity: 1,
  metalness: 0.1,
  roughness: 0.35,
}

const CARTILAGE = {
  color: 0x9ec4e8,
  emissive: 0x3a6088,
  emissiveIntensity: 0.2,
  opacity: 0.18,
  metalness: 0.0,
  roughness: 0.6,
}

const MUSCLE_GHOST = {
  color: 0xb04e54,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 1,
  metalness: 0.02,
  roughness: 0.72,
}

/** Translucent context so the quiz target muscle stays clear. */
const MUSCLE_CONTEXT_FADE = {
  color: 0x8a3a40,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 0.14,
  metalness: 0.02,
  roughness: 0.78,
}

const MUSCLE_XRAY = {
  color: 0xd08088,
  emissive: 0x5a2030,
  emissiveIntensity: 0.12,
  opacity: 0.4,
  metalness: 0.04,
  roughness: 0.58,
}

const MUSCLE_TARGET = {
  color: 0xf3b4b8,
  emissive: 0x5a181c,
  emissiveIntensity: 0.2,
  opacity: 1,
  metalness: 0.03,
  roughness: 0.55,
}

/** Shoulder-girdle muscles on the prevention card: visible, not the target. */
const MUSCLE_QUIET = {
  color: 0xf3b4b8,
  emissive: 0x5a181c,
  emissiveIntensity: 0.08,
  opacity: 0.45,
  metalness: 0.03,
  roughness: 0.62,
}

/** Warm bone underlay in muscle quiz — not the cyan ghost used in bone quiz. */
const BONE_UNDER_MUSCLE = {
  color: 0xe9dcc8,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 1,
  metalness: 0.04,
  roughness: 0.62,
}

const BONE_UNDER_MUSCLE_FADE = {
  color: 0xe9dcc8,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 0.2,
  metalness: 0.04,
  roughness: 0.62,
}

/** Opaque study-model look for View mode (not the quiz X-ray / ghost palette). */
const VIEW_BONE = {
  color: 0xe9dcc8,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 1,
  roughness: 0.62,
  metalness: 0.04,
}
const VIEW_BONE_SELECTED = {
  color: 0xfff1e0,
  emissive: 0x5a3a18,
  emissiveIntensity: 0.16,
  opacity: 1,
  roughness: 0.52,
  metalness: 0.05,
}
const VIEW_MUSCLE = {
  color: 0xa34448,
  emissive: 0x000000,
  emissiveIntensity: 0,
  opacity: 1,
  roughness: 0.72,
  metalness: 0.02,
}
const VIEW_MUSCLE_SELECTED = {
  color: 0xc45a5e,
  emissive: 0x4a1014,
  emissiveIntensity: 0.18,
  opacity: 1,
  roughness: 0.62,
  metalness: 0.03,
}
const VIEW_CARTILAGE = {
  color: 0xb7d0dc,
  emissive: 0x1a3040,
  emissiveIntensity: 0.05,
  roughness: 0.48,
  metalness: 0.03,
  opacity: 0.78,
}
const VIEW_CARTILAGE_SELECTED = {
  color: 0xcde6f0,
  emissive: 0x2a5068,
  emissiveIntensity: 0.18,
  roughness: 0.42,
  metalness: 0.04,
  opacity: 0.92,
}
const VIEW_TISSUE = {
  color: 0xc9a36a,
  emissive: 0x3a2810,
  emissiveIntensity: 0.08,
  roughness: 0.56,
  metalness: 0.05,
  opacity: 0.96,
}
const VIEW_TISSUE_SELECTED = {
  color: 0xe4b56a,
  emissive: 0x6a4010,
  emissiveIntensity: 0.22,
  roughness: 0.48,
  metalness: 0.06,
  opacity: 1,
}
const VIEW_TISSUE_XRAY = {
  color: 0xc9a36a,
  emissive: 0x5a3810,
  emissiveIntensity: 0.12,
  roughness: 0.5,
  metalness: 0.04,
  opacity: 0.55,
}
const VIEW_DIM_OPACITY_BONE = 0.13
const VIEW_DIM_OPACITY_MUSCLE = 0.1
/** Non-target muscles that sit in front of the quiz target. Low enough that a solid target still reads. */
const OCCLUDER_OPACITY = 0.03

/** Ignore contralateral hits and stop once the ray has gone this far past the first hit. */
const PICK_MAX_DEPTH = 0.5
/** Floor for tight framing of small parts (hand bones, cervical vertebrae). */
const VIEW_MIN_DISTANCE = 0.28
const LAB_GROUND = 0x12141a
const DEFAULT_MIN_DISTANCE = 0.8
/**
 * View selection samples a disc around the target. A thin curved muscle's
 * box diagonal is a poor radius for that disc (the samples miss the belly),
 * so the disc uses half the longest side, and at least this span.
 */
const VIEW_PICK_MIN_SPAN = 0.4

/** BodyParts3D pack is Z-up (cranial +Z). This Euler maps cranial → +Y, anterior → +Z. */
export const UPRIGHT_EULER = { x: -Math.PI / 2, y: 0, z: 0 }

const ZERO_INSETS: FramingInsets = { top: 0, right: 0, bottom: 0, left: 0 }

export type FramingReport = {
  viewId: string
  distance: number
  offsetX: number
  offsetY: number
  occluderCount: number
  spinning: boolean
  yaw: number
  framingEnabled: boolean
  camera: { x: number; y: number; z: number }
  target: { x: number; y: number; z: number }
  insets: FramingInsets
  /** Projected box vs the visible band, on the tighter axis. About 62 is the aim. */
  fillPct: number
}

export type ThoraxSceneOptions = {
  mainCanvas: HTMLCanvasElement
  sideCanvases?: HTMLCanvasElement[]
}

export type MeshKind = 'bone' | 'muscle' | 'cartilage' | 'ligament' | 'tendon' | 'fascia' | 'origin'

export function isTissueKind(kind: MeshKind): boolean {
  return kind === 'ligament' || kind === 'tendon' || kind === 'fascia'
}

export type ViewPickHit = {
  meshName: string
  kind: MeshKind
  distance: number
}

/** Left / right from the mesh filename; vertebrae and unpaired bones are midline. */
async function fetchManifest(manifestPath: string): Promise<string[]> {
  try {
    const res = await fetch(assetUrl(manifestPath))
    if (!res.ok) return []
    const urls = (await res.json()) as unknown
    if (!Array.isArray(urls)) return []
    return urls.filter((u): u is string => typeof u === 'string').map((u) => assetUrl(u))
  } catch {
    return []
  }
}

function meshPickSide(name: string): 'l' | 'r' | null {
  if (name.startsWith('vertebra_')) return null
  if (/_l\d+$/.test(name) || name.endsWith('_l')) return 'l'
  if (/_r\d+$/.test(name) || name.endsWith('_r')) return 'r'
  return null
}

export class ThoraxScene {
  readonly mainCanvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  /** Spins around world +Y only */
  private spin = new THREE.Group()
  /** Holds meshes; carries deterministic upright Euler + centering */
  private body = new THREE.Group()
  private meshByName = new Map<string, THREE.Mesh>()
  private materials = new Map<string, THREE.MeshStandardMaterial>()
  /** 'bone' | 'muscle' | 'cartilage' | 'ligament' per mesh name */
  private kindByName = new Map<string, MeshKind>()
  private ankleCase = false
  /** Lateral sprain, high-ankle, Achilles, or Lisfranc. They share this stage and do not share a lesson. */
  private ankleProfile: 'lateral' | 'high' | 'achilles' | 'lisfranc' = 'lateral'
  private highLight: HighAnkleLight = 'none'
  private highSpan: HighAnkleSpan = 'mortise'
  private achillesLight: AchillesLight = 'tendon'
  private achillesSpan: AchillesSpan = 'heel'
  private lisfrancLight: LisfrancLight = 'dorsal'
  private lisfrancSpan: LisfrancSpan = 'dorsal'
  private anklePivot: THREE.Group | null = null
  private ankleHomes: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D }> = []
  private ankleMotion: { t: number; duration: number; playing: boolean } | null = null
  private ankleEmphasis: AnkleEmphasis = 'none'
  private ankleLigamentsVisible = true
  private ligamentsLoaded = false
  private ligamentsLoading: Promise<void> | null = null
  private ligamentsInflated = false
  private tendonsLoaded = false
  private tendonsLoading: Promise<void> | null = null
  private fasciaLoaded = false
  private fasciaLoading: Promise<void> | null = null
  private attachmentsLoaded = false
  private attachmentsLoading: Promise<void> | null = null
  private landmarksLoaded = false
  private landmarksLoading: Promise<void> | null = null
  private ankleLabelsWanted = false
  private ankleLabelGroup = new THREE.Group()
  private studyCase = false
  /** ACL rupture. Its own stage, so the ankle pivot and the study poses stay put. */
  private kneeCase = false
  private kneeLight: AclLight = 'acl'
  private studyPivots: THREE.Group[] = []
  private studyHomes: Array<{ mesh: THREE.Mesh; parent: THREE.Object3D }> = []
  private studyMotion: { t: number; duration: number; playing: boolean; cue: LimbCue } | null = null
  private studyMotionU = 0
  private studyCue: LimbCue = 'none'
  private studyPose: LimbPose = limbPoseAt('none', 0)
  /** Camera box is the rest-plus-peak envelope, not the live moving meshes. */
  private studyFrameLocked = false
  private studyPivotRestInv: THREE.Matrix4[] = []
  private studySeatCount = { skins: 0, rides: 0 }
  private studySkins: Array<{
    mesh: THREE.Mesh
    original: THREE.BufferGeometry
    clone: THREE.BufferGeometry
    restWorld: Float32Array
    pivotA: Int16Array
    pivotB: Int16Array
    t: Float32Array
  }> = []
  /** Special-test animation stage. Shares the study pivots and muscle seating. */
  private specialTest: SpecialTest | null = null
  private specialView: SpecialViewMode = 'close'
  private specialSoftTissue = true
  private specialMotion: { t: number; duration: number; playing: boolean } | null = null
  private specialU = 0
  private specialCaption = ''
  /** Called when the procedure phase caption changes during playback. */
  onSpecialCaption: ((caption: string) => void) | null = null
  private studyHighlight = new Set<string>()
  private studyQuiet = new Set<string>()
  private studyHide = new Set<string>()
  private studyContext = new Set<string>()
  private targetIds = new Set<string>()
  private subject: 'bones' | 'muscles' | 'attachments' | 'ligaments' | 'landmarks' = 'bones'
  private spinning = true
  private look: MaterialLook = 'solid'
  /** Drill look to restore when leaving View. View itself is always solid. */
  private savedLook: MaterialLook | null = null
  private disposed = false
  private sideCanvasEls: HTMLCanvasElement[] = []
  private sideViews: Array<{
    canvas: HTMLCanvasElement
    renderer: THREE.WebGLRenderer
    camera: THREE.PerspectiveCamera
  }> = []
  private clock = new THREE.Clock()
  private fitRadius = 1
  private focusTarget = new THREE.Vector3()
  private focusDist = 6
  /** Last applied upright rotation (for reporting) */
  lastUprightEuler = { ...UPRIGHT_EULER }
  lastBboxSize = new THREE.Vector3()

  private hemiLight: THREE.HemisphereLight
  private keyLight: THREE.DirectionalLight
  private fillLight: THREE.DirectionalLight
  private rimLight: THREE.DirectionalLight
  private bounceLight: THREE.DirectionalLight
  private quizFog: THREE.Fog
  private labelRenderer: CSS2DRenderer
  private markerGroup = new THREE.Group()
  private viewMode = false
  private viewSelected = new Set<string>()
  /** Focus keeps today's dimmed surroundings. Full leaves them solid. Isolate hides the rest. */
  private selectionMode: SelectionViewMode = 'focus'
  private hideSelected = false
  private showAttachments = true
  /** Bones the selection attaches to, and a selected attachment's muscle. */
  private isolateKeep = new Set<string>()
  private selectionIncludesMuscle = false
  /** Sites and footprint labels for the current View selection. Footprint labels wait for the attachment meshes. */
  private pendingAttachmentSites: ViewAttachmentSite[] = []
  private pendingFootprintLabels: { meshNames: string[]; text: string; kind?: 'origin' | 'insertion' }[] = []
  private selectionMarkerGen = 0
  private viewSubjectFilter: ViewSubjectFilter = 'both'
  private muscleLayerFilter: MuscleLayerFilter = 'all'
  private cartilageVisible = true
  private ligamentsVisible = true
  /** Tendons and fascia. Ligament meshes follow ligamentsVisible. */
  private tissueVisible = true
  /** Amber bone-landmark discs in View. The landmark drill does not read this. */
  private landmarksVisible = true
  private raycaster = new THREE.Raycaster()
  private pointerNdc = new THREE.Vector2()
  private _scratchA = new THREE.Vector3()
  private _scratchB = new THREE.Vector3()
  private viewFrame: {
    startTarget: THREE.Vector3
    endTarget: THREE.Vector3
    startPos: THREE.Vector3
    endPos: THREE.Vector3
    elapsed: number
    duration: number
    up: THREE.Vector3
  } | null = null
  /** CSS-pixel canvas size. View offset and fit distance are in this space. */
  private viewWidth = 1
  private viewHeight = 1
  private framingEnabled = false
  /** Small ligaments otherwise pull back far enough to include the other foot. */
  private frameContextHalf = 0.11
  private framingTarget: FramingInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  private framingCurrent: FramingInsets = { top: 0, right: 0, bottom: 0, left: 0 }
  /**
   * Extra insets so a ligament drill keeps the asked band above the prompt.
   * Applied only after the catalog pose has settled and the band actually
   * crosses the prompt. Other ligaments keep the usual frame.
   */
  private ligamentClearanceTop = 0
  private ligamentClearanceBottom = 0
  private ligamentLiftPx = 0
  private ligamentClearanceKey = ''
  private ligamentClearanceMeasured = true
  /** World AABB of that part. Null when the camera is on the whole body. */
  private framedBox: THREE.Box3 | null = null
  private framedExtents: ViewExtents | null = null
  private occluderIds = new Set<string>()
  private lastViewId = 'anterior'
  /** Catalog face for the current target. Distance refits do not change it. */
  private catalogView: AnatomicalView = 'anterior'
  /** A newer target cancels a framing retry that is still waiting on matrices. */
  private frameToken = 0
  private framePending = false
  private userOrbiting = false
  private holdUserOrbit = false
  private pendingRefit = false

  constructor(opts: ThoraxSceneOptions) {
    this.mainCanvas = opts.mainCanvas
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(LAB_GROUND)
    this.quizFog = new THREE.Fog(LAB_GROUND, 10, 36)
    this.scene.fog = this.quizFog

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200)
    this.camera.up.set(0, 1, 0)
    this.camera.position.set(0, 1, 8)

    this.renderer = new THREE.WebGLRenderer({
      canvas: opts.mainCanvas,
      antialias: true,
      alpha: false,
      powerPreference: this.isCoarsePointer() ? 'default' : 'high-performance',
      preserveDrawingBuffer: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15

    this.controls = new OrbitControls(this.camera, this.mainCanvas)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.08
    this.controls.enablePan = false
    this.controls.screenSpacePanning = true
    this.controls.minDistance = DEFAULT_MIN_DISTANCE
    this.controls.maxDistance = 24
    // Keep orbit pole = world up
    this.controls.minPolarAngle = 0.15
    this.controls.maxPolarAngle = Math.PI - 0.15
    this.controls.addEventListener('start', () => {
      this.spinning = false
      this.userOrbiting = true
      this.holdUserOrbit = true
      this.cancelViewFrame()
    })
    this.controls.addEventListener('end', () => {
      this.userOrbiting = false
      if (this.pendingRefit) {
        this.pendingRefit = false
        this.refitFramedDistance()
      }
      window.setTimeout(() => {
        this.resumeIdleSpinAfterControlsEnd()
      }, 1800)
    })

    this.hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x1a2030, 1.1)
    this.scene.add(this.hemiLight)
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.25)
    this.keyLight.position.set(3, 8, 5)
    this.scene.add(this.keyLight)
    this.fillLight = new THREE.DirectionalLight(0x88aacc, 0.5)
    this.fillLight.position.set(-5, 2, -3)
    this.scene.add(this.fillLight)
    this.rimLight = new THREE.DirectionalLight(0xaaccff, 0.35)
    this.rimLight.position.set(0, 2, -8)
    this.scene.add(this.rimLight)
    this.bounceLight = new THREE.DirectionalLight(0xf0e0c8, 0)
    this.bounceLight.position.set(0, -6, 2)
    this.scene.add(this.bounceLight)

    this.spin.name = 'spinY'
    this.body.name = 'bodyUpright'
    this.spin.add(this.body)
    this.scene.add(this.spin)
    this.markerGroup.name = 'viewMarkers'
    this.scene.add(this.markerGroup)
    this.ankleLabelGroup.name = 'ankleLigamentLabels'
    this.scene.add(this.ankleLabelGroup)

    this.labelRenderer = new CSS2DRenderer()
    this.labelRenderer.domElement.className = 'label-layer'
    this.labelRenderer.domElement.style.pointerEvents = 'none'
    this.mainCanvas.parentElement?.appendChild(this.labelRenderer.domElement)

    this.sideCanvasEls = opts.sideCanvases ?? []
    this.ensureSideViews()

    this.resize()
    window.addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.mainCanvas.addEventListener('webglcontextrestored', this.onContextRestored)
    this.animate()
  }

  /** Book-read hides the stage without display:none. Rebind the buffer when it returns. */
  refreshSurface(): void {
    this.resize()
  }

  private onContextRestored = (): void => {
    if (this.disposed) return
    this.resize()
  }

  /**
   * Load unified BodyParts3D extras (same Z-up frame) from /models/extra/manifest.json,
   * then apply UPRIGHT_EULER (−π/2 X). Includes full rib cage (ribs 1–12 L/R) sourced
   * from isa_BP3D_4.0_obj_99 OBJs. AngiView thorax.glb is NOT composited — Y-up/recentered.
   */
  private musclesLoaded = false
  private musclesLoading: Promise<void> | null = null
  private muscleUrls: string[] = []
  private cartilageUrls: string[] = []
  private attachmentUrls: string[] = []

  async load(_ignoredThoraxUrl?: string): Promise<void> {
    const loader = new GLTFLoader()
    this.body.clear()
    this.meshByName.clear()
    this.materials.clear()
    this.kindByName.clear()
    this.musclesLoaded = false
    this.musclesLoading = null
    this.muscleUrls = []
    this.ligamentsLoaded = false
    this.ligamentsLoading = null
    this.ligamentsInflated = false
    this.tendonsLoaded = false
    this.tendonsLoading = null
    this.fasciaLoaded = false
    this.fasciaLoading = null
    this.attachmentsLoaded = false
    this.attachmentsLoading = null
    this.attachmentUrls = []
    this.landmarksLoaded = false
    this.landmarksLoading = null

    // thorax.glb and spine-360.glb are not in these manifests and are not fetched.
    // Muscle, attachment, and landmark manifests wait until a mode that draws them.
    const [boneUrls, cartilageUrls] = await Promise.all([
      fetchManifest('models/extra/manifest.json'),
      fetchManifest('models/extra/cartilage/manifest.json'),
    ])
    this.cartilageUrls = cartilageUrls

    if (boneUrls.length === 0) {
      throw new Error('No skeleton meshes in /models/extra/manifest.json')
    }

    // Bones and cartilage are both on the first screen. Attachment films and
    // muscles are not, so they wait until a mode that draws them.
    await Promise.all([
      this.loadGroup(loader, boneUrls, 'bone', 'bones', 'bones'),
      this.cartilageUrls.length > 0
        ? this.loadGroup(new GLTFLoader(), this.cartilageUrls, 'cartilage', 'cartilage', 'bones')
        : Promise.resolve(),
    ])

    this.applyDeterministicUpright()
    this.setSubject('bones')
    this.frameFullBody()
    this.updateSideCameras()

    console.info(
      '[skeleton] bones ready',
      this.meshByName.size,
      'upright deg',
      {
        x: (this.lastUprightEuler.x * 180) / Math.PI,
        y: (this.lastUprightEuler.y * 180) / Math.PI,
        z: (this.lastUprightEuler.z * 180) / Math.PI,
      },
      'bbox',
      this.lastBboxSize.toArray().map((v) => +v.toFixed(3)),
    )
  }

  /**
   * Parse one original GLB buffer (from a pack slice or its own file).
   * Names come from the filename, same as before. Geometry is not rewritten.
   */
  private async ingestGlb(
    loader: GLTFLoader,
    url: string,
    data: ArrayBuffer,
    kind: MeshKind,
  ): Promise<void> {
    const base = url.split('/').pop()?.replace(/\.glb$/i, '') || ''
    const gltf = await loader.parseAsync(data, '')
    gltf.scene.traverse((o) => {
      if (o instanceof THREE.Mesh && base) {
        o.name = base
        ;(o.userData as { kind?: string }).kind = kind
      }
    })
    this.ingestModel(gltf.scene, kind)
    this.body.add(gltf.scene)
    if (kind === 'muscle') {
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.visible = this.viewMode || this.subject === 'muscles'
      })
    }
    if (kind === 'origin') {
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.visible = false
      })
    }
  }

  private async loadGroup(
    loader: GLTFLoader,
    urls: readonly string[],
    kind: MeshKind,
    packName: string,
    role: 'bones' | 'muscles',
  ): Promise<void> {
    const packUrl = assetUrl(`models/packs/${packName}.pack`)
    try {
      await forEachGlb(urls, {
        packName,
        concurrency: glbConcurrency(role),
        onFile: (url, data) => this.ingestGlb(loader, url, data, kind),
      })
    } finally {
      releaseGlbSessionCache(packUrl)
    }
  }

  /** Lazy-load muscle meshes when a mode that draws them is opened. */
  async ensureMusclesLoaded(): Promise<void> {
    if (this.musclesLoaded) return
    if (this.musclesLoading) return this.musclesLoading
    this.musclesLoading = this.loadMusclesInternal()
    await this.musclesLoading
  }

  private async loadMusclesInternal(): Promise<void> {
    if (this.muscleUrls.length === 0) {
      this.muscleUrls = await fetchManifest('models/extra/muscles/manifest.json')
    }
    if (this.muscleUrls.length === 0) {
      this.musclesLoaded = true
      return
    }
    const loader = new GLTFLoader()
    await this.loadGroup(loader, this.muscleUrls, 'muscle', 'muscles', 'muscles')
    // Re-center once so muscle extents don't shift upright frame mid-session
    // (muscles sit on same BP3D frame; bbox already dominated by skeleton height)
    this.musclesLoaded = true
    if (this.viewMode) this.applyViewPresentation()
    else this.applySubjectVisibility()
    console.info('[skeleton] muscles ready', [...this.kindByName.values()].filter((k) => k === 'muscle').length)
  }

  private ingestModel(model: THREE.Object3D, kind: MeshKind = 'bone'): void {
    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      const name = obj.name || obj.parent?.name || ''
      if (!name) return
      obj.geometry.computeVertexNormals()

      const isDiaphragm = name === 'diaphragm'
      const tagged = (obj.userData as { kind?: MeshKind }).kind
      const taggedKind =
        tagged && (tagged === 'muscle' || tagged === 'cartilage' || tagged === 'origin' || isTissueKind(tagged))
          ? tagged
          : null
      const meshKind: MeshKind =
        kind === 'muscle' || kind === 'cartilage' || kind === 'origin' || isTissueKind(kind)
          ? kind
          : (taggedKind ?? 'bone')
      const base =
        meshKind === 'muscle'
          ? MUSCLE_GHOST
          : isTissueKind(meshKind)
            ? LIGAMENT_BASE
            : meshKind === 'cartilage' || isDiaphragm
              ? CARTILAGE
              : GHOST
      const muscleOpaque = meshKind === 'muscle' || isTissueKind(meshKind)
      const mat = new THREE.MeshStandardMaterial({
        color: base.color,
        emissive: base.emissive,
        emissiveIntensity: base.emissiveIntensity,
        transparent: !muscleOpaque,
        opacity: base.opacity,
        metalness: base.metalness,
        roughness: base.roughness,
        side: THREE.DoubleSide,
        depthWrite: muscleOpaque,
      })
      obj.material = mat
      obj.renderOrder = meshKind === 'muscle' ? 2 : isDiaphragm ? 0 : 1
      if (isDiaphragm) {
        mat.opacity = 0.08
        mat.emissiveIntensity = 0.05
      }
      if (!this.meshByName.has(name)) {
        this.meshByName.set(name, obj)
        this.materials.set(name, mat)
        this.kindByName.set(name, meshKind)
        if (isTissueKind(meshKind) || meshKind === 'origin') {
          obj.visible = false
          mat.polygonOffset = true
          mat.polygonOffsetFactor = meshKind === 'origin' ? -6 : -2
          mat.polygonOffsetUnits = meshKind === 'origin' ? -8 : -2
        }
      }
    })
  }

  /** Deterministic: BP3D Z-up → Y-up via rotateX(-90°). Verified: Y ≫ X,Z and headY > feetY. */
  private applyDeterministicUpright(): void {
    this.spin.rotation.set(0, 0, 0)
    this.body.position.set(0, 0, 0)
    this.body.scale.set(1, 1, 1)
    this.body.rotation.set(UPRIGHT_EULER.x, UPRIGHT_EULER.y, UPRIGHT_EULER.z)
    this.lastUprightEuler = { ...UPRIGHT_EULER }
    this.body.updateMatrixWorld(true)

    const box = new THREE.Box3().setFromObject(this.body)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    this.lastBboxSize.copy(size)

    // Scale so height ~ 4.2 units, then center at origin
    const targetHeight = 4.2
    const s = targetHeight / Math.max(size.y, 1e-6)
    this.body.scale.setScalar(s)
    this.body.position.set(-center.x * s, -center.y * s, -center.z * s)
    this.body.updateMatrixWorld(true)

    const box2 = new THREE.Box3().setFromObject(this.body)
    this.lastBboxSize.copy(box2.getSize(new THREE.Vector3()))
    this.fitRadius = Math.max(this.lastBboxSize.y * 0.5, 1)

    // Sanity: height must dominate
    if (
      this.lastBboxSize.y < this.lastBboxSize.x * 1.2 ||
      this.lastBboxSize.y < this.lastBboxSize.z * 1.2
    ) {
      console.warn(
        '[skeleton] upright sanity failed — Y not dominant',
        this.lastBboxSize.toArray(),
      )
    }
  }

  private frameFullBody(): void {
    this.cancelViewFrame()
    this.framedBox = null
    this.framedExtents = null
    this.focusTarget.set(0, 0, 0)
    this.focusDist = this.fitRadius / Math.tan((this.camera.fov * Math.PI) / 360) * 1.55
    this.camera.up.set(0, 1, 0)
    this.camera.position.set(this.focusDist * 0.35, this.fitRadius * 0.15, this.focusDist)
    this.camera.near = 0.05
    this.camera.far = 200
    this.camera.updateProjectionMatrix()
    this.controls.target.copy(this.focusTarget)
    this.controls.update()
  }

  setSubject(subject: 'bones' | 'muscles' | 'attachments' | 'ligaments' | 'landmarks'): void {
    this.subject = subject
    if (subject === 'muscles') {
      void this.ensureMusclesLoaded().then(() => this.applySubjectVisibility())
    }
    if (subject === 'ligaments') {
      void this.ensureLigamentsLoaded().then(() => this.applySubjectVisibility())
    }
    if (subject === 'attachments') {
      void this.ensureAttachmentsLoaded().then(() => this.applySubjectVisibility())
    }
    if (subject === 'landmarks') {
      void this.ensureLandmarksLoaded().then(() => this.applySubjectVisibility())
    }
    this.applySubjectVisibility()
  }

  async setSubjectAsync(subject: 'bones' | 'muscles' | 'attachments' | 'ligaments' | 'landmarks'): Promise<void> {
    this.subject = subject
    if (subject === 'muscles') await this.ensureMusclesLoaded()
    if (subject === 'ligaments') await this.ensureLigamentsLoaded()
    if (subject === 'attachments') await this.ensureAttachmentsLoaded()
    if (subject === 'landmarks') await this.ensureLandmarksLoaded()
    this.applySubjectVisibility()
  }

  private applyPalette(
    mat: THREE.MeshStandardMaterial,
    pal: {
      color: number
      emissive: number
      emissiveIntensity: number
      opacity: number
      metalness: number
      roughness: number
    },
    opts: { transparent: boolean; depthWrite: boolean },
  ): void {
    mat.color.setHex(pal.color)
    mat.emissive.setHex(pal.emissive)
    mat.emissiveIntensity = pal.emissiveIntensity
    mat.opacity = pal.opacity
    mat.metalness = pal.metalness
    mat.roughness = pal.roughness
    mat.transparent = opts.transparent
    mat.depthWrite = opts.depthWrite
    mat.side = THREE.DoubleSide
    mat.needsUpdate = true
  }

  private applySubjectVisibility(): void {
    if (this.kneeCase) {
      this.applyKneeLook()
      return
    }
    if (this.studyCase) {
      this.applyStudyLook()
      return
    }
    if (this.ankleCase) {
      this.applyAnkleLook()
      return
    }
    if (this.viewMode) {
      this.applyViewPresentation()
      return
    }
    const hasTarget = this.targetIds.size > 0
    const solid = this.look === 'solid'
    for (const [name, mat] of this.materials) {
      const kind = this.kindByName.get(name) ?? 'bone'
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      if (this.subject === 'ligaments') {
        if (kind === 'ligament') {
          mesh.visible = true
          if (hasTarget && this.targetIds.has(name)) {
            // Cool white, so the asked band is not another tan neighbour.
            this.applyPalette(mat, TARGET, { transparent: false, depthWrite: true })
            mesh.renderOrder = 12
          } else if (hasTarget) {
            this.applyPalette(mat, VIEW_TISSUE, { transparent: true, depthWrite: false })
            mat.opacity = 0.22
            mesh.renderOrder = 3
          } else {
            this.applyPalette(mat, VIEW_TISSUE, { transparent: false, depthWrite: true })
            mesh.renderOrder = 3
          }
          continue
        }
        if (kind === 'bone') {
          mesh.visible = true
          const pal = hasTarget ? BONE_UNDER_MUSCLE_FADE : solid ? VIEW_BONE : GHOST
          const fade = hasTarget || !solid
          this.applyPalette(mat, pal, { transparent: fade, depthWrite: !fade })
          mesh.renderOrder = 0
          continue
        }
        mesh.visible = false
        continue
      }
      if (isTissueKind(kind)) {
        mesh.visible = false
        continue
      }
      if (kind === 'origin') {
        const isLandmark = name.startsWith('landmark_')
        if (isLandmark ? this.subject !== 'landmarks' : this.subject !== 'attachments') {
          mesh.visible = false
          continue
        }
        this.paintOrigin(mesh, mat, name, hasTarget)
        continue
      }
      if (this.subject === 'bones' || this.subject === 'attachments' || this.subject === 'landmarks') {
        // Hide muscles in bone and attachment drills. Cartilage stays a faint
        // rib context for bones only. Attachment drills show the origin patch.
        mesh.visible = kind === 'bone' || (this.subject === 'bones' && kind === 'cartilage')
        if (!mesh.visible) continue
        if (kind === 'cartilage') {
          const pal = solid ? VIEW_CARTILAGE : CARTILAGE
          this.applyPalette(mat, pal, { transparent: true, depthWrite: false })
          if (hasTarget) mat.opacity = Math.min(mat.opacity, 0.08)
          mesh.renderOrder = 1
        } else if (hasTarget && this.targetIds.has(name)) {
          this.applyPalette(mat, TARGET, { transparent: false, depthWrite: true })
          mesh.renderOrder = 10
        } else if (hasTarget) {
          this.applyPalette(mat, solid ? BONE_CONTEXT_FADE : BONE_CONTEXT_FADE_XRAY, {
            transparent: true,
            depthWrite: false,
          })
          if (this.occluderIds.has(name)) mat.opacity = OCCLUDER_OPACITY
          mesh.renderOrder = 1
        } else if (solid) {
          this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
          mesh.renderOrder = 1
        } else {
          this.applyPalette(mat, GHOST, { transparent: true, depthWrite: false })
          mesh.renderOrder = 1
        }
      } else {
        // Muscle quiz / menu: cartilage stays off here (it's a View filter). Hide the diaphragm.
        if (kind === 'cartilage' || name === 'diaphragm') {
          mesh.visible = false
          continue
        }
        if (kind === 'bone') {
          mesh.visible = true
          const pal = hasTarget ? BONE_UNDER_MUSCLE_FADE : (solid ? BONE_UNDER_MUSCLE : GHOST)
          const fade = hasTarget || !solid
          this.applyPalette(mat, pal, { transparent: fade, depthWrite: !fade })
          mesh.renderOrder = 0
          continue
        }
        mesh.visible = true
        if (hasTarget && this.targetIds.has(name)) {
          this.applyPalette(mat, MUSCLE_TARGET, { transparent: false, depthWrite: true })
          mesh.renderOrder = 10
        } else if (hasTarget) {
          this.applyPalette(mat, MUSCLE_CONTEXT_FADE, { transparent: true, depthWrite: false })
          if (this.occluderIds.has(name)) mat.opacity = OCCLUDER_OPACITY
          mesh.renderOrder = 2
        } else if (solid) {
          this.applyPalette(mat, MUSCLE_GHOST, { transparent: false, depthWrite: true })
          mesh.renderOrder = 2
        } else {
          this.applyPalette(mat, MUSCLE_XRAY, { transparent: true, depthWrite: true })
          mesh.renderOrder = 2
        }
      }
    }
  }

  /**
   * Origin footprints draw on the bone. A strong polygon offset keeps a patch
   * that sits just inside the coarse hip surface readable, without moving vertices.
   * Browse shows every footprint. A selected muscle shows only its own films,
   * painted over that solid muscle so the belly does not hide them.
   * One selected attachment row hides the other films.
   */
  private paintOriginInView(
    mesh: THREE.Mesh,
    mat: THREE.MeshStandardMaterial,
    name: string,
    hasSel: boolean,
  ): void {
    const selected = this.viewSelected.has(name)
    const browsing = this.viewSubjectFilter === 'attachments'
    const show =
      originFilmVisible({
        selected,
        browsing,
        muscleSelection: hasSel && this.selectionIncludesMuscle,
        showAttachments: this.showAttachments,
        oppositeHidden: hideOppositePatellar(name, this.viewSelected),
        attachmentRowSelected: browsing && hasSel && !this.selectionIncludesMuscle,
      }) && landmarkMarkerShown(name, this.landmarksVisible)
    mesh.visible = show
    if (!show) return
    const paint = name.startsWith('landmark_') ? { color: 0xf2b544, emissive: 0x6b4400 } : originPaintForMesh(name)
    const onTop = footprintOnTop({
      selected,
      muscleSelection: this.selectionIncludesMuscle,
      showAttachments: this.showAttachments,
      hideSelected: this.hideSelected,
    })
    mat.color.setHex(paint.color)
    mat.emissive.setHex(paint.emissive)
    mat.emissiveIntensity = 0.62
    mat.roughness = 0.42
    mat.metalness = 0.04
    // Faces wind out of the bone. FrontSide keeps the fossa readable from
    // inside and the gluteal surface from outside, without the back of the
    // film showing through the thin iliac blade.
    mat.transparent = true
    mat.opacity = 0.995
    mat.depthWrite = !onTop
    // Over the selected muscle the film ignores depth, so the solid belly
    // cannot cover it. Vertices stay where they were seated.
    mat.depthTest = !onTop
    mat.side = THREE.FrontSide
    mat.polygonOffset = true
    mat.polygonOffsetFactor = -16
    mat.polygonOffsetUnits = -24
    mesh.renderOrder = onTop ? 48 : selected ? 24 : 20
    mat.needsUpdate = true
  }

  private paintOrigin(
    mesh: THREE.Mesh,
    mat: THREE.MeshStandardMaterial,
    name: string,
    isolate: boolean,
  ): void {
    const selected = this.targetIds.has(name)
    const show = !isolate || selected
    mesh.visible = show
    if (!show) return
    const paint = name.startsWith('landmark_') ? { color: 0xf2b544, emissive: 0x6b4400 } : originPaintForMesh(name)
    const hot = isolate && selected
    mat.color.setHex(paint.color)
    mat.emissive.setHex(paint.emissive)
    mat.emissiveIntensity = hot ? 0.72 : 0.38
    mat.roughness = 0.42
    mat.metalness = 0.04
    mat.transparent = !hot
    mat.opacity = hot ? 1 : 0.92
    mat.depthWrite = true
    mat.depthTest = true
    mat.side = THREE.FrontSide
    mat.polygonOffset = true
    mat.polygonOffsetFactor = -16
    mat.polygonOffsetUnits = -24
    mesh.renderOrder = hot ? 14 : 8
    mat.needsUpdate = true
  }

  setTarget(meshNames: string[], view: AnatomicalView = 'anterior'): void {
    // Hold yaw at 0 so the catalog direction stays anatomical.
    // Spin stays off for the question so it cannot walk off that angle.
    this.catalogView = view
    this.targetIds = new Set(meshNames)
    this.spinning = false
    this.spin.rotation.y = 0
    this.holdUserOrbit = false
    this.controls.minDistance = VIEW_MIN_DISTANCE
    const token = ++this.frameToken
    this.framePending = true
    this.frameWhenReady(meshNames, view, token, 0, 'quiz')
  }

  /** Drop the quiz highlight without changing the camera. */
  clearTarget(): void {
    this.targetIds = new Set()
    if (!this.viewMode) this.applySubjectVisibility()
  }

  /**
   * Frame only after every named mesh has a world box in body scale.
   * An early box is still in millimetres, or is missing a part, and would
   * aim the camera at the wrong place. The face itself comes from `view`.
   */
  private frameWhenReady(
    meshNames: string[],
    view: AnatomicalView,
    token: number,
    attempt: number,
    mode: 'quiz' | 'view',
  ): void {
    if (token !== this.frameToken || this.disposed) return
    if (mode === 'view' && !this.viewMode) {
      this.framePending = false
      return
    }
    this.spin.rotation.y = 0
    this.body.updateMatrixWorld(true)
    const placed = this.placedMeshes(meshNames)
    const missing = meshNames.length - placed.length
    const unscaled = placed.some((row) => !row.sane)
    if ((missing > 0 || unscaled || placed.length === 0) && attempt < 24) {
      requestAnimationFrame(() => this.frameWhenReady(meshNames, view, token, attempt + 1, mode))
      return
    }
    const usable = placed.filter((row) => row.sane)
    const names = this.oneSideNames(usable.length > 0 ? usable : placed)
    this.frameOnto(names, view, mode, token)
  }

  private placedMeshes(names: string[]): Array<{ name: string; outer: number; sane: boolean }> {
    const out: Array<{ name: string; outer: number; sane: boolean }> = []
    for (const name of names) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const local = mesh.geometry.boundingBox
      if (!local) continue
      const world = local.clone().applyMatrix4(mesh.matrixWorld)
      const size = world.getSize(this._scratchA)
      const span = size.length()
      const sane = span > 1e-5 && span < 12 && size.x < 8 && size.y < 8 && size.z < 8
      const outer = Math.abs(world.max.x) >= Math.abs(world.min.x) ? world.max.x : world.min.x
      out.push({ name, outer, sane })
    }
    return out
  }

  /**
   * When both sides of a bilateral muscle are loaded, frame the positive-x
   * side plus anything on the midline. The sign comes from the world box,
   * not from the mesh name.
   */
  private oneSideNames(placed: Array<{ name: string; outer: number }>): string[] {
    const positive = placed.filter((row) => row.outer > 0.05)
    const negative = placed.filter((row) => row.outer < -0.05)
    if (positive.length > 0 && negative.length > 0) {
      const mid = placed.filter((row) => Math.abs(row.outer) <= 0.05)
      return [...positive, ...mid].map((row) => row.name)
    }
    return placed.map((row) => row.name)
  }

  private frameOnto(
    meshNames: string[],
    view: AnatomicalView,
    mode: 'quiz' | 'view',
    token: number,
    confirmsLeft = 2,
  ): void {
    this.catalogView = view
    this.ligamentClearanceTop = 0
    this.ligamentClearanceBottom = 0
    this.ligamentLiftPx = 0
    this.ligamentClearanceKey = ''
    this.ligamentClearanceMeasured = !(mode === 'quiz' && this.subject === 'ligaments')
    this.body.updateMatrixWorld(true)
    const box = new THREE.Box3()
    const present: string[] = []
    for (const name of meshNames) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      box.expandByObject(mesh)
      present.push(name)
    }
    if (present.length === 0 || box.isEmpty()) {
      this.framedBox = null
      this.framedExtents = null
      this.occluderIds = new Set()
      this.lastViewId = view
      this.framePending = false
      if (mode === 'quiz') {
        if (!this.ankleCase) this.targetIds = new Set(meshNames)
        this.frameFullBody()
        this.updateSideCameras()
        this.applySubjectVisibility()
      }
      return
    }
    if (mode === 'quiz' && !this.ankleCase) this.targetIds = new Set(present)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const side = sideFromBox(box.min.x, box.max.x)
    const toward = directionFor(view, side)
    const dir = new THREE.Vector3(toward.x, toward.y, toward.z)
    // An edge-on insertion reads as a sliver. Turn the camera toward that film
    // without moving its vertices. Quiz framing keeps the catalog face.
    if (mode === 'view') this.aimAtEdgeOnInsertion(dir, present)
    const viewRadius = Math.max(size.x, size.y, size.z, VIEW_PICK_MIN_SPAN) * 0.5
    const scored = this.scoreDirection(center, viewRadius, dir, present)
    this.occluderIds = new Set(scored.occluders)
    this.lastViewId = view
    this.frameContextHalf = 0.11
    const dist = view === 'medial' ? this.medialCavityDistance(box, dir, center) : this.distanceForBox(box, dir)
    const foot = this.frameSelectedFoot(center, dir, dist, present)
    center.copy(foot.center)
    dir.copy(foot.dir)
    const usedDist = foot.dist
    const endPos = center.clone().addScaledVector(dir, usedDist)
    this.focusTarget.copy(center)
    this.focusDist = usedDist
    this.framedBox = box.clone()
    this.camera.up.set(0, 1, 0)
    this.controls.minDistance = VIEW_MIN_DISTANCE
    this.startViewPose(center, endPos, mode === 'view' ? 0.5 : 0.46)
    if (mode === 'quiz') this.updateSideCamerasAround(center, dist)
    this.framePending = false
    if (mode === 'quiz') this.applySubjectVisibility()
    else this.applyViewPresentation()
    if (confirmsLeft > 0) this.confirmBox(present, view, mode, token, box, confirmsLeft)
  }

  /**
   * A bifurcate frame is one foot. Turn the camera toward that foot until
   * the other foot leaves the picture. Meshes stay where they are.
   */
  private frameSelectedFoot(
    center: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    framedNames: string[],
  ): { center: THREE.Vector3; dir: THREE.Vector3; dist: number } {
    const unchanged = { center: center.clone(), dir: dir.clone(), dist }
    const sides = new Set<'l' | 'r'>()
    for (const name of framedNames) {
      if (!name.startsWith('bifurcate_')) continue
      const side = meshSide(name)
      if (side) sides.add(side)
    }
    if (sides.size !== 1) return unchanged
    const selected = [...sides][0]!
    const other = selected === 'l' ? 'r' : 'l'
    const intruder: THREE.Vector3[] = []
    const keep: THREE.Vector3[] = []
    for (const [name, mesh] of this.meshByName) {
      const side = meshSide(name)
      if (side === other && isFootBoneName(name)) {
        this.sampleMesh(mesh, intruder)
      } else if (side === selected && isFootBoneName(name)) {
        this.sampleMesh(mesh, keep)
      } else if (framedNames.includes(name)) {
        this.sampleMesh(mesh, keep)
      }
    }
    if (intruder.length === 0 || keep.length === 0) return unchanged

    this.readViewSize()
    const w = Math.max(this.viewWidth, 1)
    const h = Math.max(this.viewHeight, 1)
    const margin = 10
    const cam = new THREE.PerspectiveCamera(this.camera.fov, w / h, this.camera.near, this.camera.far)
    cam.up.set(0, 1, 0)
    const scratch = new THREE.Vector3()
    const project = (p: THREE.Vector3) => {
      scratch.copy(p).project(cam)
      return {
        sx: (scratch.x * 0.5 + 0.5) * w,
        sy: (-scratch.y * 0.5 + 0.5) * h,
        z: scratch.z,
        on: scratch.z >= -1 && scratch.z <= 1,
      }
    }
    const measure = () => {
      const xs: number[] = []
      const cell = 22
      const bins = new Map<string, number[]>()
      for (const p of keep) {
        const q = project(p)
        if (!q.on) continue
        if (q.sx > -w && q.sx < w * 2) xs.push(q.sx)
        if (q.sx < -40 || q.sx > w + 40 || q.sy < -40 || q.sy > h + 40) continue
        const key = `${Math.floor(q.sx / cell)},${Math.floor(q.sy / cell)}`
        const bucket = bins.get(key)
        if (bucket) bucket.push(q.z)
        else bins.set(key, [q.z])
      }
      let beside = 0
      for (const p of intruder) {
        const q = project(p)
        if (!q.on) continue
        if (q.sx < -margin || q.sx > w + margin || q.sy < -margin || q.sy > h + margin) continue
        const cx = Math.floor(q.sx / cell)
        const cy = Math.floor(q.sy / cell)
        let hidden = false
        for (let dy = -1; dy <= 1 && !hidden; dy += 1) {
          for (let dx = -1; dx <= 1 && !hidden; dx += 1) {
            const bucket = bins.get(`${cx + dx},${cy + dy}`)
            if (!bucket) continue
            for (const z of bucket) {
              if (z <= q.z) {
                hidden = true
                break
              }
            }
          }
        }
        if (!hidden) beside += 1
      }
      let inside = 0
      for (const x of xs) if (x > 16 && x < w - 16) inside += 1
      xs.sort((a, b) => a - b)
      const plausible = xs.filter((x) => x > -w * 0.25 && x < w * 1.25)
      const edgeMin = plausible[Math.floor(plausible.length * 0.04)] ?? 0
      const edgeMax = plausible[Math.max(0, Math.ceil(plausible.length * 0.96) - 1)] ?? w
      return { beside, inset: xs.length ? inside / xs.length : 0, edgeMin, edgeMax }
    }
    const aim = (eyeCenter: THREE.Vector3, eyeDir: THREE.Vector3, distance: number) => {
      cam.position.copy(eyeCenter).addScaledVector(eyeDir, distance)
      cam.lookAt(eyeCenter)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld(true)
    }

    aim(center, dir, dist)
    if (measure().beside === 0) return unchanged
    const sign = Math.sign(dir.x) || (selected === 'l' ? 1 : -1)
    const rightOf = (eyeDir: THREE.Vector3) =>
      new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), eyeDir).normalize()
    const found: {
      pose: { center: THREE.Vector3; dir: THREE.Vector3; dist: number; edge: number; beside: number } | null
    } = { pose: null }
    const consider = (eyeCenter: THREE.Vector3, eyeDir: THREE.Vector3, distance: number) => {
      aim(eyeCenter, eyeDir, distance)
      const now = measure()
      if (now.inset < 0.9 || now.edgeMin < 28 || now.edgeMax > w - 28) return
      const pose = found.pose
      if (!pose || now.beside < pose.beside || (now.beside === pose.beside && now.edgeMin > pose.edge)) {
        found.pose = {
          center: eyeCenter.clone(),
          dir: eyeDir.clone(),
          dist: distance,
          edge: now.edgeMin,
          beside: now.beside,
        }
      }
    }
    for (const yaw of [1.15, 1.4, 1.65]) {
      const cos = Math.cos(yaw)
      const sin = Math.sin(yaw) * sign
      const swung = new THREE.Vector3(dir.x * cos + dir.z * sin, dir.y, -dir.x * sin + dir.z * cos).normalize()
      for (const pitch of [0.05, 0.22, 0.4]) {
        const eyeDir = swung.clone()
        eyeDir.y += pitch
        eyeDir.normalize()
        const right = rightOf(eyeDir)
        for (const scale of [1.05, 1.25, 1.5]) {
          const distance = Math.max(dist * scale, VIEW_MIN_DISTANCE)
          for (const slide of [-0.2, -0.12, -0.04, 0.06]) {
            const eyeCenter = center.clone().addScaledVector(right, slide * distance)
            consider(eyeCenter, eyeDir, distance)
          }
        }
      }
    }
    const best = found.pose
    if (!best || best.beside > 24) return unchanged
    // A later refit rebuilds distance from this context. Keep the distance the search chose.
    this.frameContextHalf = 0.11 * (best.dist / Math.max(dist, 1e-4))
    return { center: best.center, dir: best.dir, dist: best.dist }
  }

  /** A few world-space points from a mesh. Enough to see whether it is in frame. */
  private sampleMesh(mesh: THREE.Mesh, out: THREE.Vector3[], budget = 240): void {
    const attr = mesh.geometry.getAttribute('position')
    if (!attr || attr.count === 0) return
    mesh.updateWorldMatrix(true, false)
    const step = Math.max(1, Math.ceil(attr.count / budget))
    const v = new THREE.Vector3()
    for (let i = 0; i < attr.count; i += step) {
      v.fromBufferAttribute(attr as THREE.BufferAttribute, i)
      out.push(v.clone().applyMatrix4(mesh.matrixWorld))
    }
  }

  /** If the world box moves on the next frame, the first one was not final. */
  private confirmBox(
    meshNames: string[],
    view: AnatomicalView,
    mode: 'quiz' | 'view',
    token: number,
    snapshot: THREE.Box3,
    confirmsLeft: number,
  ): void {
    const before = snapshot.clone()
    requestAnimationFrame(() => {
      if (token !== this.frameToken || this.disposed || this.studyFrameLocked) return
      if (mode === 'view' && !this.viewMode) return
      this.body.updateMatrixWorld(true)
      const again = new THREE.Box3()
      let count = 0
      for (const name of meshNames) {
        const mesh = this.meshByName.get(name)
        if (!mesh) continue
        mesh.updateWorldMatrix(true, false)
        again.expandByObject(mesh)
        count += 1
      }
      if (count === 0 || again.isEmpty()) return
      const a = before.getCenter(new THREE.Vector3())
      const b = again.getCenter(new THREE.Vector3())
      const as = before.getSize(new THREE.Vector3())
      const bs = again.getSize(new THREE.Vector3())
      const moved = a.distanceTo(b) > 0.02 || as.distanceTo(bs) > 0.02
      if (!moved) return
      this.frameOnto(meshNames, view, mode, token, confirmsLeft - 1)
    })
  }

  /**
   * Blend the catalog direction toward an insertion whose faces point away from
   * the camera, so the greater-tubercle patch is a surface and not a sliver.
   */
  private aimAtEdgeOnInsertion(dir: THREE.Vector3, names: string[]): void {
    const films = names.filter((name) => name.startsWith('insertion_'))
    const outward = this.meanOutwardNormal(films)
    if (!outward) return
    const facing = dir.dot(outward)
    if (facing >= 0.62) return
    const pull = Math.min(0.58, 0.34 + (0.62 - facing) * 0.32)
    dir.lerp(outward, pull).normalize()
  }

  /** Average world normal of a film. Faces wind out of the bone. */
  private meanOutwardNormal(names: string[]): THREE.Vector3 | null {
    const acc = new THREE.Vector3()
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const c = new THREE.Vector3()
    const ab = new THREE.Vector3()
    const ac = new THREE.Vector3()
    const face = new THREE.Vector3()
    let count = 0
    for (const name of names) {
      const mesh = this.meshByName.get(name)
      const pos = mesh?.geometry.getAttribute('position')
      if (!mesh || !pos) continue
      mesh.updateWorldMatrix(true, false)
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
      const index = mesh.geometry.getIndex()
      const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3)
      const stride = Math.max(1, Math.floor(triCount / 90))
      for (let tri = 0; tri < triCount; tri += stride) {
        const i0 = index ? index.getX(tri * 3) : tri * 3
        const i1 = index ? index.getX(tri * 3 + 1) : tri * 3 + 1
        const i2 = index ? index.getX(tri * 3 + 2) : tri * 3 + 2
        a.fromBufferAttribute(pos, i0)
        b.fromBufferAttribute(pos, i1)
        c.fromBufferAttribute(pos, i2)
        ab.subVectors(b, a)
        ac.subVectors(c, a)
        face.crossVectors(ab, ac)
        if (face.lengthSq() < 1e-12) continue
        face.normalize().applyMatrix3(normalMatrix)
        if (face.lengthSq() < 1e-8) continue
        acc.add(face.normalize())
        count += 1
      }
    }
    if (count === 0 || acc.lengthSq() < 1e-8) return null
    return acc.normalize()
  }

  private updateSideCameras(): void {
    this.updateSideCamerasAround(this.focusTarget, Math.max(this.fitRadius * 2.2, 3))
  }

  private updateSideCamerasAround(center: THREE.Vector3, dist: number): void {
    if (this.sideViews.length === 0) return
    if (this.sideViews[0]) {
      this.sideViews[0].camera.up.set(0, 1, 0)
      this.sideViews[0].camera.position.set(center.x, center.y, center.z + dist)
      this.sideViews[0].camera.lookAt(center)
      this.sideViews[0].camera.updateProjectionMatrix()
    }
    if (this.sideViews[1]) {
      this.sideViews[1].camera.up.set(0, 1, 0)
      this.sideViews[1].camera.position.set(center.x - dist, center.y, center.z)
      this.sideViews[1].camera.lookAt(center)
      this.sideViews[1].camera.updateProjectionMatrix()
    }
  }

  private resize = (): void => {
    const parent = this.mainCanvas.parentElement
    const w = parent?.clientWidth || window.innerWidth
    const h = parent?.clientHeight || window.innerHeight
    this.viewWidth = w
    this.viewHeight = h
    this.camera.aspect = w / Math.max(h, 1)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
    this.labelRenderer.setSize(w, h)
    this.applyFramingOffset()

    for (const side of this.sideViews) {
      const pw = side.canvas.parentElement?.clientWidth || 120
      const ph = side.canvas.parentElement?.clientHeight || 180
      side.camera.aspect = pw / Math.max(ph, 1)
      side.camera.updateProjectionMatrix()
      side.renderer.setSize(pw, ph, false)
    }
  }

  private isCoarsePointer(): boolean {
    return window.matchMedia('(pointer: coarse)').matches
  }

  private sideCanvasVisible(canvas: HTMLCanvasElement): boolean {
    return canvas.offsetParent !== null && canvas.clientWidth > 1
  }

  /** Phone hides the side canvases. Don’t pay for two extra WebGL contexts until they show. */
  private ensureSideViews(): void {
    if (this.sideViews.length || this.disposed) return
    for (const canvas of this.sideCanvasEls) {
      if (!this.sideCanvasVisible(canvas)) continue
      const r = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      })
      r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      r.setClearColor(0x000000, 0)
      r.outputColorSpace = THREE.SRGBColorSpace
      const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 200)
      cam.up.set(0, 1, 0)
      this.sideViews.push({ canvas, renderer: r, camera: cam })
    }
  }

  private onVisibility = (): void => {
    if (this.disposed) return
    if (document.visibilityState === 'visible') this.clock.getDelta()
  }

  private animate = (): void => {
    if (this.disposed) return
    requestAnimationFrame(this.animate)
    if (document.visibilityState === 'hidden') return
    const dt = this.clock.getDelta()
    if (this.spinning) {
      // World Y only — body upright Euler stays on `body`
      this.spin.rotation.y += dt * 0.22
    }
    this.lerpFramingInsets(dt)
    this.tickViewFrame(dt)
    this.tickAnkleMotion(dt)
    this.tickStudyMotion(dt)
    this.tickSpecialMotion(dt)
    this.controls.update()
    this.applyFramingOffset()
    this.ensureSideViews()
    this.renderer.render(this.scene, this.camera)
    this.labelRenderer.render(this.scene, this.camera)
    this.settleViewLabels()
    for (const side of this.sideViews) {
      if (!this.sideCanvasVisible(side.canvas)) continue
      side.renderer.render(this.scene, side.camera)
    }
  }

  /** QA helper: stop spin, yaw=0, camera on +Z looking at upright body */
  freezeUprightProof(): void {
    this.spinning = false
    this.spin.rotation.y = 0
    this.frameFullBody()
    this.camera.up.set(0, 1, 0)
    this.camera.position.set(0, this.fitRadius * 0.05, this.focusDist * 1.05)
    this.controls.target.set(0, 0, 0)
    this.controls.update()
    this.updateSideCamerasAround(new THREE.Vector3(0, 0, 0), this.focusDist * 0.9)
  }

  /** Menu / idle: show full upright body and resume slow spin. */
  showMenuView(): void {
    this.controls.minDistance = DEFAULT_MIN_DISTANCE
    this.frameFullBody()
    this.spinning = shouldResumeIdleSpinOnMenuOrExitView({
      ankleCase: this.ankleCase,
      studyCase: this.studyCase,
      kneeCase: this.kneeCase,
    })
  }

  listMeshNames(): string[] {
    return [...this.meshByName.keys()].sort()
  }

  /** Where the asked ligament sits, and whether the prompt clearance lifted it. */
  quizLigamentFrame(): {
    clearanceTop: number
    clearanceBottom: number
    lift: number
    measured: boolean
    band: { top: number; bottom: number; left: number; right: number } | null
  } {
    const canvas = this.mainCanvas.getBoundingClientRect()
    return {
      clearanceTop: Math.round(this.ligamentClearanceTop),
      clearanceBottom: Math.round(this.ligamentClearanceBottom),
      lift: Math.round(this.ligamentLiftPx),
      measured: this.ligamentClearanceMeasured,
      band: this.targetLigamentScreen(canvas),
    }
  }

  /** Paint of the ligaments drawn in the current drill, so QA can tell the asked band from its neighbours. */
  quizLigamentPaint(): Array<{ name: string; color: number; emissive: number; opacity: number }> {
    const rows: Array<{ name: string; color: number; emissive: number; opacity: number }> = []
    for (const [name, mesh] of this.meshByName) {
      if (this.kindByName.get(name) !== 'ligament' || !mesh.visible) continue
      const mat = mesh.material as THREE.MeshStandardMaterial
      rows.push({
        name,
        color: mat.color.getHex(),
        emissive: mat.emissive.getHex(),
        opacity: Math.round(mat.opacity * 100) / 100,
      })
    }
    return rows.sort((a, b) => a.name.localeCompare(b.name))
  }

  /** Names of one study kind that are currently drawn. Tissue includes ligament, tendon, and fascia. */
  visibleKindNames(
    kind: 'cartilage' | 'tissue' | 'ligament' | 'tendon' | 'fascia' | 'origin' | 'muscle' | 'bone',
  ): string[] {
    const names: string[] = []
    for (const [name, mesh] of this.meshByName) {
      if (!mesh.visible) continue
      const got = this.kindByName.get(name) ?? 'bone'
      const match = kind === 'tissue' ? isTissueKind(got) : got === kind
      if (match) names.push(name)
    }
    return names.sort()
  }

  /** Packed origin meshes currently drawn. Used by scene QA. */
  visibleOriginNames(): string[] {
    const names: string[] = []
    for (const [name, mesh] of this.meshByName) {
      if (this.kindByName.get(name) === 'origin' && mesh.visible) names.push(name)
    }
    return names.sort()
  }

  /** Paint state for the current View selection. Scene QA reads this after a pose settles. */
  selectionPaint(): {
    mode: SelectionViewMode
    hideSelected: boolean
    showAttachments: boolean
    muscles: Array<{
      name: string
      visible: boolean
      opacity: number
      transparent: boolean
      color: string
      depthWrite: boolean
    }>
    origins: Array<{
      name: string
      visible: boolean
      opacity: number
      color: string
      depthTest: boolean
      renderOrder: number
    }>
  } {
    const muscles: Array<{
      name: string
      visible: boolean
      opacity: number
      transparent: boolean
      color: string
      depthWrite: boolean
    }> = []
    const origins: Array<{
      name: string
      visible: boolean
      opacity: number
      color: string
      depthTest: boolean
      renderOrder: number
    }> = []
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name)
      if (kind === 'muscle' && this.viewSelected.has(name)) {
        muscles.push({
          name,
          visible: mesh.visible,
          opacity: Number(mat.opacity.toFixed(3)),
          transparent: mat.transparent,
          color: mat.color.getHexString(),
          depthWrite: mat.depthWrite,
        })
      }
      if (kind === 'origin' && (mesh.visible || this.viewSelected.has(name))) {
        origins.push({
          name,
          visible: mesh.visible,
          opacity: Number(mat.opacity.toFixed(3)),
          color: mat.color.getHexString(),
          depthTest: mat.depthTest,
          renderOrder: mesh.renderOrder,
        })
      }
    }
    muscles.sort((a, b) => a.name.localeCompare(b.name))
    origins.sort((a, b) => a.name.localeCompare(b.name))
    return {
      mode: this.selectionMode,
      hideSelected: this.hideSelected,
      showAttachments: this.showAttachments,
      muscles,
      origins,
    }
  }

  /**
   * Tone-mapped pixels under a few vertices of each named mesh.
   * Used to confirm a film draws over the solid muscle.
   */
  sampleMeshPixels(names: string[], perMesh = 8): Record<string, { r: number; g: number; b: number }[]> {
    this.body.updateMatrixWorld(true)
    this.renderer.render(this.scene, this.camera)
    const gl = this.renderer.getContext()
    const canvas = this.renderer.domElement
    const out: Record<string, { r: number; g: number; b: number }[]> = {}
    const px = new Uint8Array(4)
    for (const name of names) {
      const points = this.sampleMeshes([name], perMesh * 6)
      const samples: { r: number; g: number; b: number }[] = []
      const stride = Math.max(1, Math.floor(points.length / perMesh))
      for (let i = 0; i < points.length && samples.length < perMesh; i += stride) {
        const ndc = points[i]!.clone().project(this.camera)
        if (ndc.z < -1 || ndc.z > 1) continue
        if (ndc.x < -0.98 || ndc.x > 0.98 || ndc.y < -0.98 || ndc.y > 0.98) continue
        const x = Math.round((ndc.x * 0.5 + 0.5) * (canvas.width - 1))
        const y = Math.round((ndc.y * 0.5 + 0.5) * (canvas.height - 1))
        if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) continue
        gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
        samples.push({ r: px[0]!, g: px[1]!, b: px[2]! })
      }
      out[name] = samples
    }
    return out
  }


  isViewMode(): boolean {
    return this.viewMode
  }

  async enterView(): Promise<void> {
    this.viewMode = true
    if (this.savedLook === null) this.savedLook = this.look
    this.look = 'solid'
    this.spinning = false
    this.spin.rotation.y = 0
    this.controls.minDistance = VIEW_MIN_DISTANCE
    this.viewSelected.clear()
    this.clearViewMarkers()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.applyViewLighting(true)
    // Default View draws muscles, ligaments, tendons, and fascia.
    // Attachment films and landmark discs wait until that filter or a selection shows them.
    await Promise.all([this.ensureMusclesLoaded(), this.ensureTissueLoaded()])
    if (!this.viewMode || this.disposed) return
    this.applyViewPresentation()
    this.frameFullBody()
    void this.ensureViewDrawnOrigins().then(() => {
      if (!this.viewMode || this.disposed) return
      this.applyViewPresentation()
    })
  }

  exitView(): void {
    if (!this.viewMode) return
    this.viewMode = false
    if (this.savedLook !== null) {
      this.look = this.savedLook
      this.savedLook = null
    }
    this.framedBox = null
    this.framedExtents = null
    this.cancelViewFrame()
    this.controls.enablePan = false
    this.controls.minDistance = DEFAULT_MIN_DISTANCE
    this.viewSelected.clear()
    this.pendingAttachmentSites = []
    this.pendingFootprintLabels = []
    this.selectionMarkerGen += 1
    this.clearViewMarkers()
    this.applyViewLighting(this.look === 'solid')
    this.spinning = shouldResumeIdleSpinOnMenuOrExitView({
      ankleCase: this.ankleCase,
      studyCase: this.studyCase,
      kneeCase: this.kneeCase,
    })
    this.applySubjectVisibility()
  }

  clearViewSelection(): void {
    this.setViewSelection(null)
  }

  /**
   * Highlight the given meshes in View mode. Pass null (or []) to clear.
   * For a muscle, also pass authored attachment sites so origin/insertion
   * labels can be placed at nearest points on the relevant meshes.
   * A packed origin footprint passes its site name and is labelled on the patch.
   */
  /**
   * Focus, isolate, hide, and the attachment toggle. Applied on the next
   * {@link setViewSelection} so the paint and the labels change together.
   */
  configureSelectionView(opts: {
    mode: SelectionViewMode
    hideSelected: boolean
    showAttachments: boolean
    keepNames: readonly string[]
  }): void {
    this.selectionMode = opts.mode
    this.hideSelected = opts.hideSelected
    this.showAttachments = opts.showAttachments
    this.isolateKeep = new Set(opts.keepNames)
  }

  setViewSelection(
    meshNames: string[] | null,
    attachments?: ViewAttachmentSite[],
    footprintLabels?: { meshNames: string[]; text: string; kind?: 'origin' | 'insertion' }[],
  ): void {
    this.viewSelected = new Set(meshNames ?? [])
    this.selectionIncludesMuscle = [...this.viewSelected].some((name) => this.kindByName.get(name) === 'muscle')
    this.pendingAttachmentSites = attachments ?? []
    this.pendingFootprintLabels = footprintLabels ?? []
    const gen = ++this.selectionMarkerGen
    this.clearViewMarkers()
    if (!this.viewMode) return
    this.applyViewPresentation()
    // Nearest-point labels use muscle and bone meshes that are already loaded.
    // Packed footprint labels need the attachment patches, which a selection loads on demand.
    this.placeStoredSelectionMarkers()
    // Paint immediately. Headless Chrome can stall requestAnimationFrame after a
    // screenshot, and a label only enters the page when the CSS2D pass runs.
    this.paintViewFrame()
    void this.ensureViewDrawnOrigins().then(() => {
      if (!this.viewMode || this.disposed || gen !== this.selectionMarkerGen) return
      this.applyViewPresentation()
      this.placeStoredSelectionMarkers()
      this.paintViewFrame()
    })
  }

  /** Place the current selection labels. Footprint labels skip until their patch meshes exist. */
  private placeStoredSelectionMarkers(): void {
    this.clearViewMarkers()
    if (this.viewSelected.size === 0) return
    if (this.pendingAttachmentSites.length > 0) this.placeAttachmentMarkers(this.pendingAttachmentSites)
    for (const label of this.pendingFootprintLabels) {
      this.placeFootprintLabel(label.meshNames, label.text, label.kind ?? 'origin')
    }
  }

  /** One WebGL plus label pass, so a selection change is on screen before the next frame. */
  private paintViewFrame(): void {
    if (!this.viewMode || this.disposed) return
    this.renderer.render(this.scene, this.camera)
    this.labelRenderer.render(this.scene, this.camera)
    this.settleViewLabels()
  }

  /**
   * Frontmost pickable structure under the pointer. Prefer {@link pickAllAt}
   * in View so the caller can cycle through a depth stack.
   */
  pickAt(clientX: number, clientY: number): ViewPickHit | null {
    return this.pickAllAt(clientX, clientY)[0] ?? null
  }

  /**
   * Unique pickable structures along the ray, front to back.
   * Skips markers and the diaphragm. Cartilage is pickable. Includes dim /
   * ghosted meshes after isolation so a covered muscle can be cycled to — the old
   * peek-through bone preference is intentionally gone.
   * Contralateral meshes are skipped so a chest or flank tap does not grab
   * the far wall, but ipsilateral and midline hits continue through an
   * empty cavity (psoas behind the abdominal wall, spine behind the chest).
   */
  pickAllAt(clientX: number, clientY: number): ViewPickHit[] {
    const rect = this.mainCanvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return []
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const targets: THREE.Object3D[] = []
    for (const mesh of this.meshByName.values()) {
      if (mesh.visible) targets.push(mesh)
    }
    const hits = this.raycaster.intersectObjects(targets, false)
    const unique: ViewPickHit[] = []
    const seen = new Set<string>()
    for (const hit of hits) {
      const obj = hit.object
      if (!(obj instanceof THREE.Mesh)) continue
      if ((obj.userData as { isViewMarker?: boolean }).isViewMarker) continue
      const name = obj.name
      if (!name || seen.has(name)) continue
      if (name === 'diaphragm') continue
      const kind = this.kindByName.get(name)
      if (!kind) continue
      if (kind !== 'bone' && kind !== 'muscle' && kind !== 'cartilage' && kind !== 'origin' && !isTissueKind(kind)) continue
      seen.add(name)
      unique.push({ meshName: name, kind, distance: hit.distance })
    }
    if (unique.length === 0) return []
    const first = unique[0]!
    const side = meshPickSide(first.meshName)
    const stack: ViewPickHit[] = [first]
    for (let i = 1; i < unique.length; i++) {
      const next = unique[i]!
      if (next.distance - first.distance > PICK_MAX_DEPTH) break
      const nextSide = meshPickSide(next.meshName)
      if (side && nextSide && nextSide !== side) continue
      stack.push(next)
    }
    return stack
  }

  /**
   * Ease onto the selected meshes in View, from the catalog face.
   * Distance fits the band above or beside the study panel.
   */
  frameViewSelection(meshNames: string[], view: AnatomicalView = 'anterior'): void {
    if (!this.viewMode || meshNames.length === 0) return
    this.catalogView = view
    this.holdUserOrbit = false
    const token = ++this.frameToken
    this.framePending = true
    this.frameWhenReady(meshNames, view, token, 0, 'view')
  }

  private cancelViewFrame(): void {
    this.viewFrame = null
  }

  private tickViewFrame(dt: number): void {
    const frame = this.viewFrame
    if (!frame) return
    if (this.prefersReducedMotion()) {
      this.jumpViewPose(frame.endTarget, frame.endPos, frame.up)
      return
    }
    frame.elapsed += dt
    const u = Math.min(1, frame.elapsed / frame.duration)
    const e = u * u * (3 - 2 * u)
    this.controls.target.lerpVectors(frame.startTarget, frame.endTarget, e)
    this.camera.position.lerpVectors(frame.startPos, frame.endPos, e)
    this.camera.up.copy(frame.up)
    if (u >= 1) this.viewFrame = null
  }

  private applyViewLighting(on: boolean): void {
    if (on) {
      this.scene.background = new THREE.Color(LAB_GROUND)
      this.scene.fog = null
      this.hemiLight.color.setHex(0xf2ece4)
      this.hemiLight.groundColor.setHex(0x2a241c)
      this.hemiLight.intensity = 0.95
      this.keyLight.color.setHex(0xfff6ea)
      this.keyLight.intensity = 1.45
      this.keyLight.position.set(4.2, 7.2, 5.5)
      this.fillLight.color.setHex(0xb8c4d4)
      this.fillLight.intensity = 0.62
      this.fillLight.position.set(-5.5, 3, -2)
      this.rimLight.color.setHex(0xd8e4f4)
      this.rimLight.intensity = 0.48
      this.rimLight.position.set(-1, 3.5, -8)
      this.bounceLight.intensity = 0.28
      this.renderer.toneMappingExposure = 1.05
    } else {
      this.scene.background = new THREE.Color(LAB_GROUND)
      this.scene.fog = this.quizFog
      this.hemiLight.color.setHex(0xcfe4ff)
      this.hemiLight.groundColor.setHex(0x1a2030)
      this.hemiLight.intensity = 1.1
      this.keyLight.color.setHex(0xffffff)
      this.keyLight.intensity = 1.25
      this.keyLight.position.set(3, 8, 5)
      this.fillLight.color.setHex(0x88aacc)
      this.fillLight.intensity = 0.5
      this.fillLight.position.set(-5, 2, -3)
      this.rimLight.color.setHex(0xaaccff)
      this.rimLight.intensity = 0.35
      this.rimLight.position.set(0, 2, -8)
      this.bounceLight.intensity = 0
      this.renderer.toneMappingExposure = 1.15
    }
  }

  setViewDisplay(opts: {
    subjectFilter?: ViewSubjectFilter
    muscleLayer?: MuscleLayerFilter
    cartilageVisible?: boolean
    ligamentsVisible?: boolean
    tissueVisible?: boolean
    landmarksVisible?: boolean
  }): void {
    if (opts.subjectFilter) this.viewSubjectFilter = opts.subjectFilter
    if (opts.muscleLayer) this.muscleLayerFilter = opts.muscleLayer
    if (opts.cartilageVisible !== undefined) this.cartilageVisible = opts.cartilageVisible
    if (opts.ligamentsVisible !== undefined) this.ligamentsVisible = opts.ligamentsVisible
    if (opts.tissueVisible !== undefined) this.tissueVisible = opts.tissueVisible
    if (opts.landmarksVisible !== undefined) this.landmarksVisible = opts.landmarksVisible
    if (this.viewMode) {
      this.applyViewPresentation()
      void this.ensureViewDrawnOrigins().then(() => {
        if (!this.viewMode || this.disposed) return
        this.applyViewPresentation()
      })
    }
  }

  setLook(look: MaterialLook): void {
    // View has no X-ray control. A drill can still change look once View is closed.
    this.look = this.viewMode ? 'solid' : look
    this.applyViewLighting(this.look === 'solid')
    if (this.viewMode) this.applyViewPresentation()
    else this.applySubjectVisibility()
  }

  getLook(): MaterialLook {
    return this.look
  }

  isCartilageVisible(): boolean {
    return this.cartilageVisible
  }

  isLigamentsVisible(): boolean {
    return this.ligamentsVisible
  }

  isTissueVisible(): boolean {
    return this.tissueVisible
  }

  isLandmarksVisible(): boolean {
    return this.landmarksVisible
  }

  getViewSubjectFilter(): ViewSubjectFilter {
    return this.viewSubjectFilter
  }

  getMuscleLayerFilter(): MuscleLayerFilter {
    return this.muscleLayerFilter
  }

  /** True if at least one currently selected mesh is still visible. */
  hasViewSelection(): boolean {
    return this.viewSelected.size > 0
  }

  viewSelectionVisible(): boolean {
    if (this.viewSelected.size === 0) return true
    // Hide keeps the selection so Show can bring the muscle back.
    if (this.hideSelected) return true
    for (const name of this.viewSelected) {
      const mesh = this.meshByName.get(name)
      if (mesh?.visible) return true
    }
    return false
  }

  private meshShownInView(name: string, kind: MeshKind): boolean {
    if (kind === 'origin') return false
    const selected = this.viewSelected.has(name)
    if (this.hideSelected && kind === 'muscle' && selected) return false
    if (this.selectionMode === 'isolate' && this.viewSelected.size > 0) {
      if (selected) {
        if (kind === 'ligament') return this.ligamentsVisible
        if (kind === 'tendon' || kind === 'fascia') return this.tissueVisible
        return true
      }
      return this.isolateKeep.has(name)
    }
    // Attachments keeps cartilage, ligaments, and tendon/fascia when their chips are on.
    // Muscles stay off in that filter so the origin films can be read on the bone.
    // All / Mid / Deep still peel muscles in Both and Muscles.
    if (kind === 'cartilage') return this.cartilageVisible
    if (kind === 'ligament') return this.ligamentsVisible
    if (kind === 'tendon' || kind === 'fascia') return this.tissueVisible
    if (kind === 'bone') return this.viewSubjectFilter !== 'muscles'
    if (this.viewSubjectFilter === 'bones' || this.viewSubjectFilter === 'attachments') return false
    return muscleVisibleAtLayer(name, this.muscleLayerFilter)
  }

  private applyViewPresentation(): void {
    if (this.kneeCase) {
      this.applyKneeLook()
      return
    }
    if (this.ankleCase) {
      this.applyAnkleLook()
      return
    }
    const hasSel = this.viewSelected.size > 0
    for (const [name, mat] of this.materials) {
      const kind = this.kindByName.get(name) ?? 'bone'
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const isCartilage = kind === 'cartilage'
      const isDiaphragm = name === 'diaphragm'
      const selected = hasSel && this.viewSelected.has(name)
      const dim = contextIsDimmed({
        hasSelection: hasSel,
        selected,
        mode: this.selectionMode,
        hideSelected: this.hideSelected,
        related: this.isolateKeep.has(name),
      })

      if (isTissueKind(kind)) {
        const shown = this.meshShownInView(name, kind)
        mesh.visible = shown
        if (!shown) {
          mat.needsUpdate = true
          continue
        }
        if (this.look === 'xray') {
          this.applyPalette(mat, selected ? VIEW_TISSUE_SELECTED : VIEW_TISSUE_XRAY, {
            transparent: !selected,
            depthWrite: selected,
          })
          if (dim) {
            mat.opacity = this.fadedOpacity(name, 0.08)
            mat.transparent = true
            mat.depthWrite = false
          }
        } else {
          const pal = selected ? VIEW_TISSUE_SELECTED : VIEW_TISSUE
          mat.color.setHex(pal.color)
          mat.emissive.setHex(pal.emissive)
          mat.emissiveIntensity = pal.emissiveIntensity
          mat.roughness = pal.roughness
          mat.metalness = pal.metalness
          mat.transparent = dim || pal.opacity < 1
          mat.opacity = dim ? this.fadedOpacity(name, 0.08) : pal.opacity
          mat.depthWrite = selected || !dim
          // Attachments browse keeps the IT band solid, so films behind it stay hidden.
          const tract = name === 'it_tract_l' || name === 'it_tract_r'
          if (tract && this.viewSubjectFilter === 'attachments' && !selected && !dim) {
            mat.transparent = false
            mat.opacity = 1
            mat.depthWrite = true
          }
        }
        mesh.renderOrder = selected ? 10 : 3
        mat.polygonOffset = true
        mat.polygonOffsetFactor = -2
        mat.polygonOffsetUnits = -2
        mat.needsUpdate = true
        continue
      }

      if (isDiaphragm) {
        const shown = this.viewSubjectFilter !== 'muscles' && !(this.selectionMode === 'isolate' && hasSel)
        mesh.visible = shown
        mat.color.setHex(0x8a6a6a)
        mat.emissive.setHex(0x000000)
        mat.emissiveIntensity = 0
        mat.transparent = true
        mat.opacity = hasSel ? 0.04 : 0.14
        mat.depthWrite = false
        mat.roughness = 0.8
        mat.metalness = 0
        mesh.renderOrder = 0
        mat.needsUpdate = true
        continue
      }

      if (kind === 'origin') {
        this.paintOriginInView(mesh, mat, name, hasSel)
        continue
      }

      const shown = this.meshShownInView(name, kind)
      mesh.visible = shown
      if (!shown) {
        mat.needsUpdate = true
        continue
      }

      if (this.look === 'xray') {
        if (kind === 'muscle') {
          this.applyPalette(mat, selected ? MUSCLE_TARGET : MUSCLE_XRAY, {
            transparent: !selected,
            depthWrite: selected,
          })
          if (dim) {
            mat.opacity = this.fadedOpacity(name, VIEW_DIM_OPACITY_MUSCLE)
            mat.transparent = true
            mat.depthWrite = false
          }
          mesh.renderOrder = selected ? 10 : 2
        } else if (isCartilage) {
          this.applyPalette(mat, selected ? VIEW_CARTILAGE_SELECTED : CARTILAGE, {
            transparent: true,
            depthWrite: selected,
          })
          if (dim) mat.opacity = this.fadedOpacity(name, 0.06)
          mesh.renderOrder = selected ? 10 : 1
        } else {
          this.applyPalette(mat, selected ? TARGET : GHOST, {
            transparent: !selected,
            depthWrite: selected,
          })
          if (dim) {
            mat.opacity = this.fadedOpacity(name, VIEW_DIM_OPACITY_BONE)
            mat.transparent = true
            mat.depthWrite = false
          }
          mesh.renderOrder = selected ? 10 : 1
        }
        mat.needsUpdate = true
        continue
      }

      if (kind === 'muscle') {
        const pal = selected ? VIEW_MUSCLE_SELECTED : VIEW_MUSCLE
        mat.color.setHex(pal.color)
        mat.emissive.setHex(pal.emissive)
        mat.emissiveIntensity = pal.emissiveIntensity
        mat.roughness = pal.roughness
        mat.metalness = pal.metalness
        // A packed origin stays in the selection for its label and film.
        // The belly still highlights, the same as a muscle with no footprint.
        mat.transparent = dim
        mat.opacity = dim ? this.fadedOpacity(name, VIEW_DIM_OPACITY_MUSCLE) : 1
        mat.depthWrite = !dim
        mesh.renderOrder = selected ? 10 : 2
      } else if (isCartilage) {
        const pal = selected ? VIEW_CARTILAGE_SELECTED : VIEW_CARTILAGE
        mat.color.setHex(pal.color)
        mat.emissive.setHex(pal.emissive)
        mat.emissiveIntensity = pal.emissiveIntensity
        mat.roughness = pal.roughness
        mat.metalness = pal.metalness
        mat.transparent = true
        mat.opacity = dim ? this.fadedOpacity(name, 0.06) : pal.opacity
        mat.depthWrite = selected || !dim
        mesh.renderOrder = selected ? 10 : 1
      } else {
        const pal = selected ? VIEW_BONE_SELECTED : VIEW_BONE
        mat.color.setHex(pal.color)
        mat.emissive.setHex(pal.emissive)
        mat.emissiveIntensity = pal.emissiveIntensity
        mat.roughness = pal.roughness
        mat.metalness = pal.metalness
        mat.transparent = dim
        mat.opacity = dim ? this.fadedOpacity(name, VIEW_DIM_OPACITY_BONE) : 1
        mat.depthWrite = !dim
        mesh.renderOrder = selected ? 10 : 1
      }
      mat.needsUpdate = true
    }
  }

  private clearViewMarkers(): void {
    const remove: CSS2DObject[] = []
    this.markerGroup.traverse((o) => {
      if (o instanceof CSS2DObject) remove.push(o)
    })
    for (const o of remove) {
      o.parent?.remove(o)
      o.element.remove()
    }
    while (this.markerGroup.children.length > 0) {
      const child = this.markerGroup.children[0]!
      this.markerGroup.remove(child)
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose()
        const mat = child.material
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
        else mat.dispose()
      }
    }
  }

  /** Site name on the real footprint, not a pin standing in for a missing area. */
  private placeFootprintLabel(meshNames: string[], text: string, kind: 'origin' | 'insertion' = 'origin'): void {
    const clean = text.trim()
    if (!clean) return
    const pts = this.sampleMeshes(meshNames, 600)
    if (pts.length === 0) return
    const acc = new THREE.Vector3()
    for (const p of pts) acc.add(p)
    acc.divideScalar(pts.length)
    const outward = acc.clone()
    if (outward.lengthSq() < 1e-8) outward.set(0, 1, 0)
    else outward.normalize()
    this.addMarker(acc, outward, kind, clean, meshNames)
  }

  private placeAttachmentMarkers(sites: ViewAttachmentSite[]): void {
    this.body.updateMatrixWorld(true)
    const placed: {
      point: THREE.Vector3
      outward: THREE.Vector3
      kind: 'origin' | 'insertion'
      label: string
    }[] = []
    for (const site of sites) {
      const hit = this.nearestAttachmentPoint(site.muscleMeshes, site.boneMeshes, site.prefer)
      if (!hit) {
        console.warn('[view] no attachment point for', site.label, site.muscleMeshes, site.boneMeshes)
        continue
      }
      placed.push({ point: hit.point, outward: hit.outward, kind: site.kind, label: site.label })
    }
    // Origin and insertion often land on nearly the same screen point
    // (gluteus maximus: sacrum over femur). Shift the origin up and toward
    // the midline, and the insertion down and outward, so the pills clear.
    const nudged = new Set<number>()
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!
        const b = placed[j]!
        if (a.kind === b.kind || nudged.has(i) || nudged.has(j)) continue
        if (a.point.distanceTo(b.point) > 0.35) continue
        const origin = a.kind === 'origin' ? a : b
        const insertion = a.kind === 'insertion' ? a : b
        const side = Math.sign(origin.point.x || insertion.point.x) || 1
        origin.point.y += 0.08
        origin.point.x -= side * 0.06
        insertion.point.y -= 0.12
        insertion.point.x += side * 0.1
        nudged.add(i)
        nudged.add(j)
      }
    }
    for (const pin of placed) this.addMarker(pin.point, pin.outward, pin.kind, pin.label)
  }

  /**
   * Sample vertices on the named muscle and bone meshes and return the
   * closest pair. The pin sits on the bone surface, nudged slightly toward
   * the muscle so it is not buried. This is a nearest-point approximation
   * on these BodyParts3D meshes, not a clinical landmark coordinate.
   */
  private nearestAttachmentPoint(
    muscleNames: string[],
    boneNames: string[],
    prefer?: ViewPrefer,
  ): { point: THREE.Vector3; outward: THREE.Vector3 } | null {
    const musclePts = this.sampleMeshes(muscleNames, 2200)
    const bonePts = this.sampleMeshes(boneNames, 2200)
    if (musclePts.length === 0 && bonePts.length === 0) return null

    // Prefer the closest muscle–bone pair. If only one set exists, fall
    // back to that set's centroid (should almost never happen if names are right).
    if (musclePts.length > 0 && bonePts.length > 0) {
      let bestD = Infinity
      const muscleOf: THREE.Vector3[] = new Array(bonePts.length)
      const distOf = new Float64Array(bonePts.length)
      distOf.fill(Infinity)
      for (const m of musclePts) {
        for (let i = 0; i < bonePts.length; i++) {
          const d = m.distanceToSquared(bonePts[i]!)
          if (d < distOf[i]!) {
            distOf[i] = d
            muscleOf[i] = m
          }
          if (d < bestD) bestD = d
        }
      }
      // Among bone vertices nearly as close as the nearest pair, honour an
      // authored anatomical direction (e.g. cranial end of the patella).
      // Threshold is in world units (body height ≈ 4.2 ≈ 1.7 m).
      const margin = Math.max(bestD, 0.018 * 0.018) // ≥ ~18 mm in model scale, or the nearest gap
      const thresh = bestD + margin
      let bestB = bonePts[0]!
      let bestM = muscleOf[0] ?? musclePts[0]!
      let bestScore = -Infinity
      for (let i = 0; i < bonePts.length; i++) {
        if (distOf[i]! > thresh) continue
        const b = bonePts[i]!
        const score = prefer ? this.preferScore(b, prefer) : -distOf[i]!
        if (score > bestScore) {
          bestScore = score
          bestB = b
          bestM = muscleOf[i] ?? bestM
        }
      }
      const outward = this._scratchA.copy(bestM).sub(bestB)
      if (outward.lengthSq() < 1e-8) outward.set(0, 1, 0)
      else outward.normalize()
      const point = bestB.clone().addScaledVector(outward, 0.028)
      return { point, outward: outward.clone() }
    }

    const pts = musclePts.length > 0 ? musclePts : bonePts
    const acc = this._scratchA.set(0, 0, 0)
    for (const q of pts) acc.add(q)
    acc.divideScalar(pts.length)
    // Use the vertex farthest from the centroid in a direction away from
    // the body centre as a last-resort surface point — not a landmark.
    let best = pts[0]!
    let bestD = -1
    for (const q of pts) {
      const d = q.distanceToSquared(acc)
      if (d > bestD) {
        bestD = d
        best = q
      }
    }
    const outward = this._scratchB.copy(best).sub(acc)
    if (outward.lengthSq() < 1e-8) outward.set(0, 1, 0)
    else outward.normalize()
    return { point: best.clone().addScaledVector(outward, 0.028), outward: outward.clone() }
  }

  /** World axes after UPRIGHT_EULER: cranial +Y, anterior +Z, +X toward the model's left. */
  private preferScore(p: THREE.Vector3, prefer: ViewPrefer): number {
    switch (prefer) {
      case 'cranial':
        return p.y
      case 'caudal':
        return -p.y
      case 'anterior':
        return p.z
      case 'posterior':
        return -p.z
      case 'lateral':
        return Math.abs(p.x)
      case 'medial':
        return -Math.abs(p.x)
    }
  }

  private sampleMeshes(names: string[], maxPoints: number): THREE.Vector3[] {
    const meshes: THREE.Mesh[] = []
    for (const n of names) {
      const m = this.meshByName.get(n)
      if (m) meshes.push(m)
    }
    if (meshes.length === 0) return []
    const per = Math.max(80, Math.floor(maxPoints / meshes.length))
    const out: THREE.Vector3[] = []
    for (const mesh of meshes) {
      const pos = mesh.geometry.getAttribute('position')
      if (!pos) continue
      mesh.updateWorldMatrix(true, false)
      const count = pos.count
      const stride = Math.max(1, Math.ceil(count / per))
      for (let i = 0; i < count; i += stride) {
        const v = new THREE.Vector3().fromBufferAttribute(pos, i)
        mesh.localToWorld(v)
        out.push(v)
      }
    }
    return out
  }

  /** Visible screen box of one film, using faces that point at the camera. */
  private filmScreenRect(name: string): ScreenRect | null {
    const mesh = this.meshByName.get(name)
    const pos = mesh?.geometry.getAttribute('position')
    if (!mesh || !pos) return null
    const normals = mesh.geometry.getAttribute('normal')
    mesh.updateWorldMatrix(true, false)
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
    const layer = this.labelRenderer.domElement.getBoundingClientRect()
    if (layer.width < 2 || layer.height < 2) return null
    const v = new THREE.Vector3()
    const n = new THREE.Vector3()
    const toCam = new THREE.Vector3()
    const facing: ScreenRect[] = []
    const all: ScreenRect[] = []
    const stride = Math.max(1, Math.floor(pos.count / 140))
    for (let i = 0; i < pos.count; i += stride) {
      v.fromBufferAttribute(pos, i)
      mesh.localToWorld(v)
      let faces = true
      if (normals) {
        n.fromBufferAttribute(normals, i).applyMatrix3(normalMatrix)
        if (n.lengthSq() > 1e-8) {
          n.normalize()
          toCam.copy(this.camera.position).sub(v)
          faces = toCam.lengthSq() > 1e-8 && n.dot(toCam.normalize()) >= 0.15
        }
      }
      v.project(this.camera)
      if (v.z < -1 || v.z > 1) continue
      const point = {
        left: layer.left + (v.x * 0.5 + 0.5) * layer.width,
        top: layer.top + (-v.y * 0.5 + 0.5) * layer.height,
        right: 0,
        bottom: 0,
      }
      all.push(point)
      if (faces) facing.push(point)
    }
    const used = facing.length >= 3 ? facing : all
    if (used.length < 3) return null
    let left = Infinity
    let top = Infinity
    let right = -Infinity
    let bottom = -Infinity
    for (const point of used) {
      left = Math.min(left, point.left)
      right = Math.max(right, point.left)
      top = Math.min(top, point.top)
      bottom = Math.max(bottom, point.top)
    }
    if (right - left < 2 || bottom - top < 2) return null
    return { left, top, right, bottom }
  }

  /** Screen boxes of the films currently drawn. Scene QA checks labels stay off them. */
  filmScreenRects(): Array<{
    name: string
    kind: 'origin' | 'insertion'
    left: number
    top: number
    right: number
    bottom: number
  }> {
    const out: Array<{
      name: string
      kind: 'origin' | 'insertion'
      left: number
      top: number
      right: number
      bottom: number
    }> = []
    for (const [name, mesh] of this.meshByName) {
      if (this.kindByName.get(name) !== 'origin' || !mesh.visible) continue
      const rect = this.filmScreenRect(name)
      if (!rect) continue
      out.push({
        name,
        kind: name.startsWith('insertion_') ? 'insertion' : 'origin',
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        right: Math.round(rect.right),
        bottom: Math.round(rect.bottom),
      })
    }
    return out.sort((a, b) => a.name.localeCompare(b.name))
  }

  private addMarker(
    worldPoint: THREE.Vector3,
    outward: THREE.Vector3,
    kind: 'origin' | 'insertion',
    label: string,
    meshNames: string[] = [],
  ): void {
    // Labels only — no 3D spheres or stems, which hide the attachment.
    // The inner pin carries the offset. CSS2DRenderer rewrites the anchor transform.
    const group = new THREE.Group()
    group.position.copy(worldPoint)

    const anchor = document.createElement('div')
    anchor.className = 'view-pin-anchor'
    const el = document.createElement('div')
    el.className = `view-pin view-pin--${kind}`
    el.textContent = label
    el.dataset.meshes = meshNames.join(' ')
    el.style.pointerEvents = 'none'
    anchor.appendChild(el)
    const tag = new CSS2DObject(anchor)
    // Sit the word just off the surface so it marks the site without covering it.
    tag.position.copy(outward).multiplyScalar(0.05)
    group.add(tag)

    this.markerGroup.add(group)
  }

  /** Pull origin and insertion labels apart and fully inside the open model area. */
  private settleViewLabels(): void {
    if (!this.viewMode || this.markerGroup.children.length === 0) return
    const pins: HTMLElement[] = []
    this.markerGroup.traverse((obj) => {
      if (!(obj instanceof CSS2DObject)) return
      const pin = obj.element.querySelector<HTMLElement>('.view-pin')
      if (!pin) return
      if (!pin.classList.contains('view-pin--origin') && !pin.classList.contains('view-pin--insertion')) return
      pins.push(pin)
    })
    if (pins.length === 0) return
    for (const pin of pins) {
      pin.style.setProperty('--pin-nudge-x', '0px')
      pin.style.setProperty('--pin-nudge-y', '0px')
    }
    const safe = this.labelSafeRect()
    if (safe.right - safe.left < 48 || safe.bottom - safe.top < 28) return
    const boxes: LabelBox[] = []
    const live: HTMLElement[] = []
    for (const pin of pins) {
      const rect = pin.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) continue
      live.push(pin)
      const names = (pin.dataset.meshes ?? '').split(/\s+/).filter(Boolean)
      const avoid = names.flatMap((name) => {
        const film = this.filmScreenRect(name)
        return film ? [film] : []
      })
      boxes.push({
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        kind: pin.classList.contains('view-pin--insertion') ? 'insertion' : 'origin',
        avoid,
      })
    }
    if (live.length === 0) return
    const nudges = layoutLabels(boxes, safe, 8, this.labelObstacles())
    live.forEach((pin, index) => {
      const nudge = nudges[index]
      if (!nudge) return
      pin.style.setProperty('--pin-nudge-x', `${nudge.dx.toFixed(1)}px`)
      pin.style.setProperty('--pin-nudge-y', `${nudge.dy.toFixed(1)}px`)
    })
  }

  private labelSafeRect(): ScreenRect {
    const layer = this.labelRenderer.domElement.getBoundingClientRect()
    const margin = 8
    const safe: ScreenRect = {
      left: layer.left + margin,
      top: layer.top + margin,
      right: layer.right - margin,
      bottom: layer.bottom - margin,
    }
    const phone = window.matchMedia('(max-width: 900px)').matches
    const raiseTop = (selector: string) => {
      const el = document.querySelector(selector)
      if (!(el instanceof HTMLElement) || el.hidden) return
      const rect = el.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      if (rect.bottom > safe.top && rect.top < layer.top + layer.height * 0.55) {
        safe.top = Math.max(safe.top, rect.bottom + margin)
      }
    }
    raiseTop('.chrome--top')
    if (phone) raiseTop('#view-search')
    const panel = document.querySelector('#view-panel')
    if (panel instanceof HTMLElement && !panel.hidden) {
      const rect = panel.getBoundingClientRect()
      if (phone && rect.top < safe.bottom) safe.bottom = Math.min(safe.bottom, rect.top - margin)
      if (!phone && rect.left > layer.left + layer.width * 0.4) safe.right = Math.min(safe.right, rect.left - margin)
    }
    return safe
  }

  /** The settings chip sits in the model corner. Labels move off it. */
  private labelObstacles(): ScreenRect[] {
    const settings = document.querySelector('#view-settings')
    if (!(settings instanceof HTMLElement) || settings.hidden) return []
    const rect = settings.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) return []
    return [{ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }]
  }

  /**
   * Screen-space occlusion of the 3D view, in CSS pixels.
   * Touch quiz and View pass the chips, HUD, keyboard, and study panel.
   * Desktop quiz passes enabled=false and keeps a full-frame camera.
   */
  setFramingInsets(insets: FramingInsets, enabled: boolean): void {
    const next: FramingInsets = {
      top: Math.max(0, insets.top),
      right: Math.max(0, insets.right),
      bottom: Math.max(0, insets.bottom),
      left: Math.max(0, insets.left),
    }
    const changed = this.framingEnabled !== enabled || insetsChanged(this.framingTarget, enabled ? next : ZERO_INSETS, 6)
    this.framingEnabled = enabled
    this.framingTarget = enabled ? next : { ...ZERO_INSETS }
    // The view offset and the fit distance read different copies. Keep them
    // on the same band; the camera pose still eases into the new distance.
    this.framingCurrent.top = this.framingTarget.top
    this.framingCurrent.right = this.framingTarget.right
    this.framingCurrent.bottom = this.framingTarget.bottom
    this.framingCurrent.left = this.framingTarget.left
    if (!changed) return
    if (this.userOrbiting) {
      this.pendingRefit = true
      return
    }
    this.refitFramedDistance()
  }

  async whenPoseSettled(): Promise<void> {
    await this.ensureViewDrawnOrigins()
    if (this.viewMode && !this.disposed) {
      this.placeStoredSelectionMarkers()
      this.paintViewFrame()
    }
    return new Promise((resolve) => {
      const start = performance.now()
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        resolve()
      }
      // requestAnimationFrame can stall in headless Chrome after a screenshot.
      // The time cap has to live on a timer, or a stalled frame never resolves.
      const timer = window.setTimeout(finish, 4000)
      const tick = () => {
        if (settled || this.disposed) {
          finish()
          return
        }
        const c = this.framingCurrent
        const t = this.framingTarget
        const insetsDone =
          Math.abs(c.top - t.top) < 0.6 &&
          Math.abs(c.bottom - t.bottom) < 0.6 &&
          Math.abs(c.left - t.left) < 0.6 &&
          Math.abs(c.right - t.right) < 0.6
        if (
          (!this.framePending && !this.viewFrame && insetsDone && this.ligamentPromptReady()) ||
          performance.now() - start > 3500
        ) {
          finish()
          return
        }
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
  }

  getFramingReport(): FramingReport {
    const view = this.camera.view
    const offset = this.camera.position.clone().sub(this.controls.target)
    const round = (v: THREE.Vector3) => ({
      x: Number(v.x.toFixed(3)),
      y: Number(v.y.toFixed(3)),
      z: Number(v.z.toFixed(3)),
    })
    return {
      viewId: this.catalogView || this.lastViewId,
      distance: Number(offset.length().toFixed(3)),
      offsetX: view?.enabled ? Math.round(view.offsetX) : 0,
      offsetY: view?.enabled ? Math.round(view.offsetY) : 0,
      occluderCount: this.occluderIds.size,
      spinning: this.spinning,
      yaw: Number(this.spin.rotation.y.toFixed(3)),
      framingEnabled: this.framingEnabled,
      camera: round(this.camera.position),
      target: round(this.controls.target),
      insets: {
        top: Math.round(this.framingCurrent.top),
        right: Math.round(this.framingCurrent.right),
        bottom: Math.round(this.framingCurrent.bottom),
        left: Math.round(this.framingCurrent.left),
      },
      fillPct: this.currentFillPct(),
    }
  }

  /** How much of the visible band the projected box occupies, on the tighter axis. */
  private currentFillPct(): number {
    const ext = this.framedExtents
    if (!ext) return 0
    const w = Math.max(this.viewWidth, 1)
    const h = Math.max(this.viewHeight, 1)
    const insets = this.activeInsets('current')
    const band = visibleBand(w, h, insets)
    const dist = Math.max(this.camera.position.distanceTo(this.controls.target) - ext.depth, 0.05)
    const vFov = (this.camera.fov * Math.PI) / 180
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * (w / h))
    const worldH = 2 * dist * Math.tan(vFov / 2) * (band.height / h)
    const worldW = 2 * dist * Math.tan(hFov / 2) * (band.width / w)
    const fillH = (ext.halfHeight * 2) / Math.max(worldH, 1e-4)
    const fillW = (ext.halfWidth * 2) / Math.max(worldW, 1e-4)
    return Math.round(Math.max(fillH, fillW) * 100)
  }

  private fadedOpacity(name: string, opacity: number): number {
    return this.occluderIds.has(name) ? Math.min(opacity, OCCLUDER_OPACITY) : opacity
  }

  /** Layout viewport changes (keyboard, rotation) do not always emit window resize. */
  private readViewSize(): boolean {
    const parent = this.mainCanvas.parentElement
    const w = parent?.clientWidth || window.innerWidth
    const h = parent?.clientHeight || window.innerHeight
    if (Math.abs(w - this.viewWidth) < 4 && Math.abs(h - this.viewHeight) < 4) return false
    this.viewWidth = w
    this.viewHeight = h
    this.camera.aspect = w / Math.max(h, 1)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
    this.labelRenderer.setSize(w, h)
    return true
  }

  /**
   * A medial view of a hip ligament. The usual fit pulls back until the
   * camera sits inside the other hip. Stop just past this side's midline,
   * which is far enough for the notch band to fill the frame.
   */
  private medialCavityDistance(box: THREE.Box3, dir: THREE.Vector3, center: THREE.Vector3): number {
    const fitted = this.distanceForBox(box, dir, 0.6, 0.05, VIEW_MIN_DISTANCE)
    if (Math.abs(dir.x) < 0.2 || Math.abs(center.x) < 0.04) return Math.max(fitted, VIEW_MIN_DISTANCE)
    const justPastMidline = (Math.abs(center.x) / Math.abs(dir.x)) * 1.22
    const cavity = Math.max(justPastMidline, VIEW_MIN_DISTANCE)
    return Math.min(Math.max(fitted, VIEW_MIN_DISTANCE), cavity)
  }

  /** Fit the part's real projected box into the visible band. */
  private distanceForBox(
    box: THREE.Box3,
    dir: THREE.Vector3,
    fill?: number,
    contextHalf = this.frameContextHalf,
    minDistance = VIEW_MIN_DISTANCE + 0.05,
  ): number {
    this.readViewSize()
    const w = Math.max(this.viewWidth, 1)
    const h = Math.max(this.viewHeight, 1)
    const insets = this.activeInsets('target')
    const band = visibleBand(w, h, insets)
    const size = box.getSize(this._scratchA)
    const ext = boxViewExtents(
      { x: size.x * 0.5, y: size.y * 0.5, z: size.z * 0.5 },
      { x: dir.x, y: dir.y, z: dir.z },
    )
    this.framedExtents = ext
    const limiting = Math.min(band.width, band.height)
    // A strip under ~90px (phone landscape with a tall keyboard) cannot hold
    // an oversized target. Fit the whole box into that strip, even if the
    // part is then small. A slightly taller short band can still use 120px
    // so the part stays readable.
    const minBandPx = limiting < 90 ? 0 : limiting < 120 ? 120 : 0
    return fitDistanceToExtents({
      halfWidth: ext.halfWidth,
      halfHeight: ext.halfHeight,
      depth: ext.depth,
      fovDeg: this.camera.fov,
      canvasWidth: w,
      canvasHeight: h,
      bandWidth: band.width,
      bandHeight: band.height,
      fill: fill ?? (this.ligamentClearanceBottom > 0 ? 0.7 : this.ankleCase ? ANKLE_FRAME_FILL : 0.66),
      marginPx: 12,
      minBandPx,
      // A carpal-sized part stays far enough to keep the neighbouring bones in frame.
      contextHalf,
      minDistance,
      // A ~50px strip needs a much longer pull-back before a thigh or the
      // erector spinae fits inside it. Taller bands keep the usual cap.
      maxDistance: limiting < 90 ? 48 : 14,
    })
  }

  private refitFramedDistance(): void {
    const posing = this.viewFrame
    const box = this.framedBox
    if (!box || box.isEmpty()) return
    const from = posing
      ? posing.endPos.clone().sub(posing.endTarget)
      : this.camera.position.clone().sub(this.controls.target)
    if (from.lengthSq() < 1e-8) from.set(0, 0.12, 1)
    const dir = from.clone().normalize()
    const dist =
      this.catalogView === 'medial' && !this.studyFrameLocked
        ? this.medialCavityDistance(box, dir, posing ? posing.endTarget : this.controls.target)
        : this.distanceForBox(
            box,
            dir,
            this.ligamentClearanceBottom > 0 ? 0.7 : this.studyFrameLocked ? 0.78 : undefined,
          )
    const pivot = posing ? posing.endTarget : this.controls.target
    from.setLength(dist)
    const endPos = pivot.clone().add(from)
    this.focusDist = dist
    if (posing) {
      posing.endPos.copy(endPos)
      return
    }
    if (endPos.distanceTo(this.camera.position) < Math.max(0.04, dist * 0.015)) return
    this.startViewPose(pivot.clone(), endPos, 0.34)
  }

  private prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  private jumpViewPose(endTarget: THREE.Vector3, endPos: THREE.Vector3, up: THREE.Vector3): void {
    this.controls.target.copy(endTarget)
    this.camera.position.copy(endPos)
    this.camera.up.copy(up)
    this.viewFrame = null
  }

  private startViewPose(
    endTarget: THREE.Vector3,
    endPos: THREE.Vector3,
    duration: number,
    up?: THREE.Vector3,
  ): void {
    const poseUp = (up ?? new THREE.Vector3(0, 1, 0)).clone()
    if (this.prefersReducedMotion()) {
      this.jumpViewPose(endTarget, endPos, poseUp)
      return
    }
    this.viewFrame = {
      startTarget: this.controls.target.clone(),
      endTarget: endTarget.clone(),
      startPos: this.camera.position.clone(),
      endPos: endPos.clone(),
      elapsed: 0,
      duration,
      up: poseUp,
    }
  }

  private lerpFramingInsets(dt: number): void {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 9)
    const target = this.framingTarget
    const current = this.framingCurrent
    for (const key of ['top', 'right', 'bottom', 'left'] as const) {
      const delta = target[key] - current[key]
      if (Math.abs(delta) < 0.4) current[key] = target[key]
      else current[key] += delta * k
    }
  }

  /** Insets the fit and the view offset actually use, including a ligament prompt clearance. */
  private activeInsets(which: 'current' | 'target'): FramingInsets {
    const base = this.framingEnabled
      ? which === 'current'
        ? this.framingCurrent
        : this.framingTarget
      : { top: 0, right: 0, bottom: 0, left: 0 }
    return {
      top: Math.max(base.top, this.ligamentClearanceTop),
      right: base.right,
      bottom: Math.max(base.bottom, this.ligamentClearanceBottom),
      left: base.left,
    }
  }

  private ligamentPromptReady(): boolean {
    if (this.subject !== 'ligaments' || this.viewMode || this.targetIds.size === 0) return true
    return this.ligamentClearanceMeasured
  }

  /**
   * After the catalog pose settles, lift a ligament whose screen box crosses
   * the prompt. The decision is latched for that target and prompt size so
   * the lift does not undo itself once the band has moved clear.
   */
  private relaxLigamentPrompt(): void {
    if (this.subject !== 'ligaments' || this.viewMode || this.ankleCase) {
      this.ligamentClearanceTop = 0
      this.ligamentClearanceBottom = 0
      this.ligamentLiftPx = 0
      this.ligamentClearanceKey = ''
      this.ligamentClearanceMeasured = true
      return
    }
    if (this.viewFrame || this.framePending || this.targetIds.size === 0) return
    const prompt = document.querySelector<HTMLElement>('#prompt-block')
    if (!prompt || prompt.hidden) {
      this.ligamentClearanceMeasured = true
      return
    }
    const canvas = this.mainCanvas.getBoundingClientRect()
    const promptRect = prompt.getBoundingClientRect()
    if (promptRect.height < 8 || canvas.height < 8) return
    const key = `${[...this.targetIds].sort().join(',')}|${Math.round(promptRect.top)}|${Math.round(promptRect.height)}|${Math.round(canvas.width)}x${Math.round(canvas.height)}`
    if (key !== this.ligamentClearanceKey) {
      this.ligamentClearanceKey = key
      this.ligamentClearanceTop = 0
      this.ligamentClearanceBottom = 0
      this.ligamentLiftPx = 0
      this.ligamentClearanceMeasured = false
      return
    }
    if (this.ligamentClearanceMeasured) return
    const screen = this.targetLigamentScreen(canvas)
    if (!screen) {
      this.ligamentClearanceMeasured = true
      return
    }
    const chrome = document.querySelector<HTMLElement>('#chrome-top')
    let chromeBottom = canvas.top
    if (chrome && !chrome.hidden) {
      const rect = chrome.getBoundingClientRect()
      if (rect.height > 4) chromeBottom = rect.bottom
    }
    const shift = ligamentPromptClearance({
      canvasBottom: canvas.bottom,
      promptTop: promptRect.top,
      promptBottom: promptRect.bottom,
      promptLeft: promptRect.left,
      promptRight: promptRect.right,
      bandTop: screen.top,
      bandBottom: screen.bottom,
      bandLeft: screen.left,
      bandRight: screen.right,
      chromeBottom,
    })
    this.ligamentLiftPx = shift.lift
    this.ligamentClearanceBottom = shift.bottom
    this.ligamentClearanceTop =
      shift.bottom > 0 ? Math.max(0, chromeBottom - canvas.top + 8) : 0
    this.ligamentClearanceMeasured = true
  }

  /** Screen box of the asked ligament, in client pixels. */
  private targetLigamentScreen(canvas: DOMRect): { top: number; bottom: number; left: number; right: number } | null {
    const box = new THREE.Box3()
    let any = false
    for (const name of this.targetIds) {
      if (this.kindByName.get(name) !== 'ligament') continue
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      box.expandByObject(mesh)
      any = true
    }
    if (!any || box.isEmpty()) return null
    const v = this._scratchA
    let top = Infinity
    let bottom = -Infinity
    let left = Infinity
    let right = -Infinity
    const project = (x: number, y: number, z: number) => {
      v.set(x, y, z).project(this.camera)
      if (v.z < -1 || v.z > 1) return
      const sx = canvas.left + (v.x * 0.5 + 0.5) * canvas.width
      const sy = canvas.top + (-v.y * 0.5 + 0.5) * canvas.height
      top = Math.min(top, sy)
      bottom = Math.max(bottom, sy)
      left = Math.min(left, sx)
      right = Math.max(right, sx)
    }
    // The mesh itself, not the box corners. A corner past the camera can
    // stick into the prompt when the white band does not.
    let projected = false
    for (const name of this.targetIds) {
      if (this.kindByName.get(name) !== 'ligament') continue
      const mesh = this.meshByName.get(name)
      const pos = mesh?.geometry.getAttribute('position')
      if (!mesh || !pos) continue
      mesh.updateWorldMatrix(true, false)
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
        project(v.x, v.y, v.z)
        projected = true
      }
    }
    if (!projected) {
      project(box.min.x, box.min.y, box.min.z)
      project(box.max.x, box.max.y, box.max.z)
    }
    if (!Number.isFinite(top)) return null
    return { top, bottom, left, right }
  }

  private applyFramingOffset(): void {
    this.readViewSize()
    // A pointerdown without a pointerup (focus changes, headless taps) leaves
    // the orbit flag set and freezes the camera on a stale band.
    const pointers = (this.controls as unknown as { _pointers?: unknown[] })._pointers
    if (this.userOrbiting && (!pointers || pointers.length === 0)) {
      this.userOrbiting = false
      this.holdUserOrbit = false
      if (this.pendingRefit) this.pendingRefit = false
    }
    this.relaxLigamentPrompt()
    // Insets and the layout viewport can change after the first fit. Keep the
    // distance on the current band until the user is actually dragging.
    if (!this.userOrbiting && !this.holdUserOrbit) this.refitFramedDistance()
    const w = this.viewWidth
    const h = this.viewHeight
    if (w < 2 || h < 2) return
    const c = this.activeInsets('current')
    const idle =
      c.top < 0.5 && c.right < 0.5 && c.bottom < 0.5 && c.left < 0.5 && this.ligamentLiftPx < 0.5
    if (idle) {
      if (this.camera.view?.enabled) this.camera.clearViewOffset()
      return
    }
    const band = visibleBand(w, h, c)
    const off = viewOffsetForBand(w, h, band)
    off.offsetY += this.ligamentLiftPx
    this.camera.setViewOffset(off.fullWidth, off.fullHeight, off.offsetX, off.offsetY, off.width, off.height)
  }

  private scoreDirection(
    center: THREE.Vector3,
    radius: number,
    dir: THREE.Vector3,
    names: string[],
  ): { ratio: number; occluded: number; occluders: string[] } {
    const target = new Set(names)
    const kind = this.kindByName.get(names[0] ?? '') ?? 'bone'
    const up = Math.abs(dir.y) > 0.85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)
    const tangent = new THREE.Vector3().crossVectors(dir, up).normalize()
    const bitangent = new THREE.Vector3().crossVectors(dir, tangent).normalize()
    const reach = Math.max(radius * 3.2, 0.9)
    const samples: Array<{ at: THREE.Vector3; w: number }> = [
      { at: center.clone(), w: 2 },
      { at: center.clone().addScaledVector(tangent, radius * 0.42), w: 1 },
      { at: center.clone().addScaledVector(tangent, radius * -0.42), w: 1 },
      { at: center.clone().addScaledVector(bitangent, radius * 0.42), w: 1 },
      { at: center.clone().addScaledVector(bitangent, radius * -0.42), w: 1 },
    ]
    const meshes: THREE.Object3D[] = []
    const reachLimit = reach + radius * 1.4
    const scale = new THREE.Vector3()
    const worldCenter = new THREE.Vector3()
    const ordered = [...this.meshByName.values()].sort((a, b) => a.name.localeCompare(b.name))
    for (const mesh of ordered) {
      // Visibility and the previous question's fade are not part of the angle.
      if (mesh.name === 'diaphragm') continue
      const meshKind = this.kindByName.get(mesh.name) ?? 'bone'
      if (meshKind !== kind && !target.has(mesh.name)) continue
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
      const sphere = mesh.geometry.boundingSphere
      if (!sphere) continue
      worldCenter.copy(sphere.center).applyMatrix4(mesh.matrixWorld)
      mesh.getWorldScale(scale)
      const worldR = sphere.radius * Math.max(scale.x, scale.y, scale.z)
      if (worldCenter.distanceTo(center) > reachLimit + worldR) continue
      meshes.push(mesh)
    }
    let weight = 0
    let visible = 0
    let occluded = 0
    const blocked = new Map<string, number>()
    const savedFar = this.raycaster.far
    for (const sample of samples) {
      const origin = sample.at.clone().addScaledVector(dir, reach)
      this.raycaster.set(origin, sample.at.clone().sub(origin).normalize())
      this.raycaster.far = reach + radius * 0.35
      const hits = this.raycaster.intersectObjects(meshes, false)
      weight += sample.w
      let sawBlocker = false
      for (const hit of hits) {
        const hitName = hit.object.name
        if (!hitName) continue
        if (target.has(hitName)) {
          visible += sample.w
          if (sawBlocker) occluded += sample.w
          break
        }
        if ((this.kindByName.get(hitName) ?? 'bone') === kind) {
          blocked.set(hitName, (blocked.get(hitName) ?? 0) + sample.w)
          sawBlocker = true
        }
      }
    }
    this.raycaster.far = savedFar
    return {
      ratio: weight > 0 ? visible / weight : 0,
      occluded: weight > 0 ? occluded / weight : 0,
      occluders: [...blocked.keys()].sort(),
    }
  }

  async enterAnkleCase(): Promise<void> {
    await this.ensureLigamentsLoaded()
    if (this.disposed) return
    this.ankleProfile = 'lateral'
    this.highLight = 'none'
    this.studyFrameLocked = false
    this.ankleCase = true
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    this.buildAnklePivot()
    this.ankleEmphasis = 'both'
    this.ankleLigamentsVisible = true
    this.applyAnklePose(anklePoseAt(0))
    this.frameAnkle()
  }

  exitAnkleCase(): void {
    if (!this.ankleCase && !this.anklePivot) return
    this.ankleMotion = null
    if (this.anklePivot) this.anklePivot.rotation.set(0, 0, 0)
    this.anklePivot?.updateMatrixWorld(true)
    for (const home of this.ankleHomes) {
      home.parent.attach(home.mesh)
    }
    this.ankleHomes = []
    if (this.anklePivot) {
      this.anklePivot.removeFromParent()
      this.anklePivot = null
    }
    this.ankleCase = false
    this.ankleProfile = 'lateral'
    this.highLight = 'none'
    this.highSpan = 'mortise'
    this.achillesLight = 'tendon'
    this.achillesSpan = 'heel'
    this.lisfrancLight = 'dorsal'
    this.lisfrancSpan = 'dorsal'
    this.ankleEmphasis = 'none'
    this.ankleLabelsWanted = false
    this.studyFrameLocked = false
    this.clearAnkleLabels()
    this.targetIds = new Set()
    this.framedBox = null
    this.framedExtents = null
    this.cancelViewFrame()
    if (!this.viewMode) {
      this.controls.enablePan = false
      this.controls.minDistance = DEFAULT_MIN_DISTANCE
    }
    this.applySubjectVisibility()
  }

  isAnkleCase(): boolean {
    return this.ankleCase
  }

  isHighAnkleCase(): boolean {
    return this.ankleCase && this.ankleProfile === 'high'
  }

  isAchillesCase(): boolean {
    return this.ankleCase && this.ankleProfile === 'achilles'
  }

  isLisfrancCase(): boolean {
    return this.ankleCase && this.ankleProfile === 'lisfranc'
  }

  /**
   * High-ankle stage. Same loaded ligaments as the lateral case, framed on
   * the mortise. No inversion cue: this mechanism is not on the model.
   */
  async enterHighAnkleCase(): Promise<void> {
    await this.ensureLigamentsLoaded()
    if (this.disposed) return
    for (const name of HIGH_ANKLE_RIGHT_LIGAMENTS) {
      const mesh = this.meshByName.get(name)
      if (mesh) applyLigamentDisplayTreatment(mesh)
    }
    this.ankleProfile = 'high'
    this.highLight = 'none'
    this.highSpan = 'mortise'
    this.ankleCase = true
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    this.buildAnklePivot()
    this.ankleEmphasis = 'none'
    this.ankleLigamentsVisible = true
    this.ankleLabelsWanted = false
    this.applyAnklePose(anklePoseAt(0))
    this.frameHighAnkle('mortise')
  }

  /** Light a syndesmosis set and frame the mortise, or a taller calf for the Squeeze test. */
  setHighAnkleFocus(light: HighAnkleLight, span: HighAnkleSpan): void {
    if (!this.ankleCase || this.ankleProfile !== 'high') return
    this.highLight = light
    this.highSpan = span
    this.ankleLabelsWanted = false
    this.applyAnkleLook()
    this.frameHighAnkle(span)
  }

  /**
   * Achilles stage. The packed calcaneal tendon stays in its resting seat.
   * No tear gap, no region bands, and no new mesh.
   */
  async enterAchillesCase(): Promise<void> {
    this.ankleProfile = 'achilles'
    this.achillesLight = 'tendon'
    this.achillesSpan = 'heel'
    this.ankleCase = true
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    await Promise.all([
      this.ensureLigamentsLoaded(),
      this.ensureTendonsLoaded(),
      this.ensureMusclesLoaded(),
    ])
    if (this.disposed || !this.ankleCase || this.ankleProfile !== 'achilles') return
    this.buildAnklePivot()
    this.ankleEmphasis = 'none'
    this.ankleLigamentsVisible = true
    this.ankleLabelsWanted = false
    this.applyAnklePose(anklePoseAt(0))
    this.frameAchilles(this.achillesSpan)
  }

  /** Light the tendon, or the tendon and the calf, and frame the posterior heel. */
  setAchillesFocus(light: AchillesLight, span: AchillesSpan): void {
    if (!this.ankleCase || this.ankleProfile !== 'achilles') return
    this.achillesLight = light
    this.achillesSpan = span
    this.ankleLabelsWanted = false
    this.applyAnkleLook()
    this.frameAchilles(span)
  }

  /**
   * Lisfranc stage. The three packed groupings stay in their resting seats.
   * Nothing is repacked, inflated, or labelled on the mesh.
   */
  async enterLisfrancCase(): Promise<void> {
    this.ankleProfile = 'lisfranc'
    this.lisfrancLight = 'dorsal'
    this.lisfrancSpan = 'dorsal'
    this.ankleCase = true
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    await Promise.all([this.ensureLigamentsLoaded(), this.ensureTendonsLoaded()])
    if (this.disposed || !this.ankleCase || this.ankleProfile !== 'lisfranc') return
    this.buildAnklePivot()
    this.ankleEmphasis = 'none'
    this.ankleLigamentsVisible = true
    this.ankleLabelsWanted = false
    this.applyAnklePose(anklePoseAt(0))
    this.frameLisfranc(this.lisfrancSpan)
  }

  /** Light one Lisfranc grouping and frame the right midfoot. */
  setLisfrancFocus(light: LisfrancLight, span: LisfrancSpan): void {
    if (!this.ankleCase || this.ankleProfile !== 'lisfranc') return
    this.lisfrancLight = light
    this.lisfrancSpan = span
    this.ankleLabelsWanted = false
    this.applyAnkleLook()
    this.frameLisfranc(span)
  }

  /**
   * ACL rupture. The packed ligament stays where the knee registration put it.
   * Nothing is inflated, reseated, or painted with a tear.
   */
  async enterKneeCase(): Promise<void> {
    this.kneeCase = true
    this.kneeLight = 'acl'
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    await this.ensureLigamentsLoaded()
    if (this.disposed || !this.kneeCase) return
    this.applyKneeLook()
    this.frameKnee()
  }

  exitKneeCase(): void {
    if (!this.kneeCase) return
    this.kneeCase = false
    this.kneeLight = 'acl'
    this.studyFrameLocked = false
    this.targetIds = new Set()
    this.framedBox = null
    this.framedExtents = null
    this.cancelViewFrame()
    if (!this.viewMode) {
      this.controls.enablePan = false
      this.controls.minDistance = DEFAULT_MIN_DISTANCE
    }
    this.applySubjectVisibility()
  }

  isKneeCase(): boolean {
    return this.kneeCase
  }

  /** Keep the same knee frame. The triad card may also show the medial meniscus. */
  setKneeFocus(light: AclLight): void {
    if (!this.kneeCase) return
    this.kneeLight = light
    this.applyKneeLook()
    this.frameKnee()
  }

  pickKnee(clientX: number, clientY: number): { hit: AclHit; meshName: string } | null {
    if (!this.kneeCase) return null
    const rect = this.mainCanvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const targets: THREE.Object3D[] = []
    for (const mesh of this.meshByName.values()) {
      if (!mesh.visible) continue
      const kind = this.kindByName.get(mesh.name)
      const mat = this.materials.get(mesh.name)
      // Faded whole-body bones stay on screen as context. They are not targets.
      if ((kind === 'bone' || kind === 'cartilage') && mat && mat.opacity < 0.2) continue
      targets.push(mesh)
    }
    const hits = this.raycaster.intersectObjects(targets, false)
    let first: { hit: AclHit; meshName: string; distance: number } | null = null
    for (const hit of hits) {
      const obj = hit.object
      if (!(obj instanceof THREE.Mesh) || !obj.name) continue
      const kind = this.kindByName.get(obj.name)
      if (kind !== 'ligament' && kind !== 'bone' && kind !== 'cartilage') continue
      first = { hit: classifyAclMesh(obj.name), meshName: obj.name, distance: hit.distance }
      break
    }
    const ribbons = ['acl_r', 'acl_l', 'pcl_r', 'lcl_r', 'med_meniscus_r', 'lat_meniscus_r']
    const near = this.nearestRightLigament(0.012, ribbons)
    const firstKind = first ? this.kindByName.get(first.meshName) : null
    const firstIsSoft = firstKind === 'ligament' || firstKind === 'cartilage'
    // A thin ribbon can sit just off a bone ray. Do not let that pull a tap
    // through a closer ligament onto the one behind it.
    const slack = firstIsSoft ? 0.004 : 0.02
    if (near && (first == null || near.distance <= first.distance + slack)) {
      return { hit: classifyAclMesh(near.name), meshName: near.name }
    }
    return first ? { hit: first.hit, meshName: first.meshName } : null
  }

  setAnkleEmphasis(emphasis: AnkleEmphasis): void {
    this.ankleEmphasis = emphasis
    if (this.ankleCase) this.applyAnkleLook()
  }

  /** Short ATFL / CFL tags on the Learn ligaments step. Hidden with the unrigged meshes. */
  setAnkleLigamentLabels(visible: boolean): void {
    this.ankleLabelsWanted = visible
    if (this.ankleCase) this.syncAnkleLabels()
    else this.clearAnkleLabels()
  }

  /** Play the inversion + plantarflexion motion once, from neutral back to neutral. */
  replayAnkleMotion(): void {
    if (!this.ankleCase) return
    this.ankleMotion = { t: 0, duration: 5.2, playing: true }
    this.applyAnklePose(anklePoseAt(0))
  }

  /** Hold a pose without playing. `u` is 0–1 on the same curve as replay. */
  holdAnklePose(u: number): void {
    if (!this.ankleCase) return
    this.ankleMotion = null
    this.applyAnklePose(anklePoseAt(u))
  }

  pickAnkle(clientX: number, clientY: number): { hit: AnkleHit; meshName: string } | null {
    if (!this.ankleCase || this.ankleProfile !== 'lateral') return null
    return this.pickLigamentCase(clientX, clientY, classifyAnkleMesh, ['atfl_r', 'cfl_r', 'deltoid_r'])
  }

  pickHighAnkle(clientX: number, clientY: number): { hit: HighAnkleHit; meshName: string } | null {
    if (!this.ankleCase || this.ankleProfile !== 'high') return null
    return this.pickLigamentCase(clientX, clientY, classifyHighAnkleMesh, HIGH_ANKLE_RIGHT_LIGAMENTS)
  }

  pickLisfranc(clientX: number, clientY: number): { hit: LisfrancHit; meshName: string } | null {
    if (!this.ankleCase || this.ankleProfile !== 'lisfranc') return null
    const rect = this.mainCanvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const targets: THREE.Object3D[] = []
    for (const mesh of this.meshByName.values()) {
      if (mesh.visible) targets.push(mesh)
    }
    const hits = this.raycaster.intersectObjects(targets, false)
    let first: { hit: LisfrancHit; meshName: string; distance: number } | null = null
    for (const hit of hits) {
      const obj = hit.object
      if (!(obj instanceof THREE.Mesh) || !obj.name) continue
      const kind = this.kindByName.get(obj.name)
      if (kind !== 'ligament' && kind !== 'bone' && kind !== 'tendon') continue
      first = { hit: classifyLisfrancMesh(obj.name), meshName: obj.name, distance: hit.distance }
      break
    }
    const ribbons = [
      'dorsal_tmt_r',
      'plantar_tmt_r',
      'cuneometatarsal_io_r',
      ...LISFRANC_CONTRAST,
    ]
    const near = this.nearestRightLigament(0.016, ribbons)
    if (near && (first == null || near.distance <= first.distance + 0.03)) {
      return { hit: classifyLisfrancMesh(near.name), meshName: near.name }
    }
    return first ? { hit: first.hit, meshName: first.meshName } : null
  }

  pickAchilles(clientX: number, clientY: number): { hit: AchillesHit; meshName: string } | null {
    if (!this.ankleCase || this.ankleProfile !== 'achilles') return null
    const rect = this.mainCanvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const targets: THREE.Object3D[] = []
    for (const mesh of this.meshByName.values()) {
      if (mesh.visible) targets.push(mesh)
    }
    const hits = this.raycaster.intersectObjects(targets, false)
    let first: { hit: AchillesHit; meshName: string; distance: number } | null = null
    let tendon: { hit: AchillesHit; meshName: string; distance: number } | null = null
    for (const hit of hits) {
      const obj = hit.object
      if (!(obj instanceof THREE.Mesh) || !obj.name) continue
      const kind = this.kindByName.get(obj.name)
      if (kind !== 'ligament' && kind !== 'bone' && kind !== 'muscle' && kind !== 'tendon') continue
      const picked = { hit: classifyAchillesMesh(obj.name), meshName: obj.name, distance: hit.distance }
      if (!first) first = picked
      if (!tendon && picked.hit === 'tendon') tendon = picked
      if (first && tendon) break
    }
    // The free tendon is a thin cord on the heel. Prefer it when the ray is
    // on it, and let a calf muscle that is clearly in front keep the tap.
    if (tendon && (!first || tendon.distance <= first.distance + 0.012)) {
      return { hit: tendon.hit, meshName: tendon.meshName }
    }
    const near = this.nearestRightLigament(0.014, ACHILLES_CONTRAST_LIGAMENTS)
    if (near && (first == null || near.distance <= first.distance + 0.02)) {
      return { hit: classifyAchillesMesh(near.name), meshName: near.name }
    }
    return first ? { hit: first.hit, meshName: first.meshName } : null
  }

  private pickLigamentCase<T extends string>(
    clientX: number,
    clientY: number,
    classify: (name: string) => T,
    ribbons: readonly string[],
  ): { hit: T; meshName: string } | null {
    if (!this.ankleCase) return null
    const rect = this.mainCanvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const targets: THREE.Object3D[] = []
    for (const mesh of this.meshByName.values()) {
      if (mesh.visible) targets.push(mesh)
    }
    const hits = this.raycaster.intersectObjects(targets, false)
    let first: { hit: T; meshName: string; distance: number } | null = null
    for (const hit of hits) {
      const obj = hit.object
      if (!(obj instanceof THREE.Mesh) || !obj.name) continue
      const kind = this.kindByName.get(obj.name)
      if (kind !== 'ligament' && kind !== 'bone') continue
      first = { hit: classify(obj.name), meshName: obj.name, distance: hit.distance }
      break
    }
    // The licensed ribbons are only a few millimetres thick. A ray through the
    // middle of one often misses every vertex and hits the fibula behind it.
    // Measure distance to the triangles, and prefer that ligament when the ray
    // is on the ribbon. The fibular shaft stays far enough away to read as bone.
    const near = this.nearestRightLigament(0.014, ribbons)
    if (near && (first == null || near.distance <= first.distance + 0.03)) {
      return { hit: classify(near.name), meshName: near.name }
    }
    return first ? { hit: first.hit, meshName: first.meshName } : null
  }

  /** Closest named ligament surface to the current ray, in world units. */
  private nearestRightLigament(maxRadial: number, names: readonly string[]): { name: string; distance: number } | null {
    const ray = this.raycaster.ray
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const c = new THREE.Vector3()
    const hit = new THREE.Vector3()
    let bestName = ''
    let bestRadial = Infinity
    let bestAlong = 0
    const consider = (name: string, radial: number, along: number) => {
      if (along < 0 || radial > maxRadial || radial >= bestRadial) return
      bestName = name
      bestRadial = radial
      bestAlong = along
    }
    for (const name of names) {
      const mesh = this.meshByName.get(name)
      if (!mesh?.visible) continue
      const pos = mesh.geometry.getAttribute('position')
      const index = mesh.geometry.getIndex()
      if (!pos) continue
      mesh.updateWorldMatrix(true, false)
      const triCount = index ? index.count / 3 : Math.floor(pos.count / 3)
      for (let t = 0; t < triCount; t++) {
        const ia = index ? index.getX(t * 3) : t * 3
        const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1
        const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2
        a.fromBufferAttribute(pos as THREE.BufferAttribute, ia).applyMatrix4(mesh.matrixWorld)
        b.fromBufferAttribute(pos as THREE.BufferAttribute, ib).applyMatrix4(mesh.matrixWorld)
        c.fromBufferAttribute(pos as THREE.BufferAttribute, ic).applyMatrix4(mesh.matrixWorld)
        if (ray.intersectTriangle(a, b, c, false, hit)) {
          consider(name, 0, hit.sub(ray.origin).dot(ray.direction))
          continue
        }
        for (const [p0, p1] of [
          [a, b],
          [b, c],
          [c, a],
        ] as const) {
          const gap = raySegmentGap(ray, p0, p1)
          consider(name, gap.radial, gap.along)
        }
      }
    }
    return bestName ? { name: bestName, distance: bestAlong } : null
  }

  /**
   * A screen point on this mesh where the case pick returns that mesh.
   * Used to tell a visible ligament from one hidden behind the condyle.
   */
  private visibleSurfacePick(name: string): string | null {
    const mesh = this.meshByName.get(name)
    if (!mesh?.visible) return null
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return null
    const canvas = this.mainCanvas.getBoundingClientRect()
    if (canvas.width <= 0 || canvas.height <= 0) return null
    mesh.updateWorldMatrix(true, false)
    const stride = Math.max(1, Math.floor(pos.count / 24))
    const sample = new THREE.Vector3()
    for (let i = 0; i < pos.count; i += stride) {
      sample.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      const ndc = sample.clone().project(this.camera)
      if (ndc.z <= -1 || ndc.z >= 1) continue
      const x = canvas.left + (ndc.x * 0.5 + 0.5) * canvas.width
      const y = canvas.top + (-ndc.y * 0.5 + 0.5) * canvas.height
      if (x < canvas.left + 2 || y < canvas.top + 2 || x > canvas.right - 2 || y > canvas.bottom - 2) continue
      const picked = this.pickKnee(x, y)
      if (picked?.meshName === name) return picked.hit
    }
    return null
  }

  getKneeReport(): {
    active: boolean
    spinning: boolean
    light: AclLight
    camera: { x: number; y: number; z: number }
    target: { x: number; y: number; z: number }
    pan: boolean
    points: Record<string, { x: number; y: number; z: number } | null>
    screen: Record<string, { x: number; y: number; inFrame: boolean } | null>
    picks: Record<string, string | null>
    aclColor: string
    aclOpacity: number
    seat: { femoralMeanMm: number | null; tibialMeanMm: number | null }
  } {
    const round = (v: THREE.Vector3) => ({
      x: +v.x.toFixed(4),
      y: +v.y.toFixed(4),
      z: +v.z.toFixed(4),
    })
    const centerOf = (name: string) => {
      const mesh = this.meshByName.get(name)
      if (!mesh) return null
      mesh.updateWorldMatrix(true, false)
      const box = new THREE.Box3().setFromObject(mesh)
      if (box.isEmpty()) return null
      return round(box.getCenter(new THREE.Vector3()))
    }
    const names = ['acl_r', 'acl_l', 'pcl_r', 'lcl_r', 'femur_r', 'tibia_r', 'patella_r', 'med_meniscus_r']
    const points: Record<string, { x: number; y: number; z: number } | null> = {}
    for (const name of names) points[name] = centerOf(name)
    const canvas = this.mainCanvas.getBoundingClientRect()
    const project = (name: string) => {
      const mesh = this.meshByName.get(name)
      if (!mesh || canvas.width <= 0) return null
      mesh.updateWorldMatrix(true, false)
      const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())
      center.project(this.camera)
      return {
        x: Math.round(canvas.left + (center.x * 0.5 + 0.5) * canvas.width),
        y: Math.round(canvas.top + (-center.y * 0.5 + 0.5) * canvas.height),
        z: center.z,
      }
    }
    const screen: Record<string, { x: number; y: number; inFrame: boolean } | null> = {}
    for (const name of names) {
      const at = project(name)
      if (!at) {
        screen[name] = null
        continue
      }
      const inFrame =
        at.z > -1 &&
        at.z < 1 &&
        at.x >= canvas.left + 2 &&
        at.y >= canvas.top + 2 &&
        at.x <= canvas.right - 2 &&
        at.y <= canvas.bottom - 2
      screen[name] = { x: at.x, y: at.y, inFrame }
    }
    const picks: Record<string, string | null> = {}
    for (const name of ['acl_r', 'acl_l', 'pcl_r', 'lcl_r', 'med_meniscus_r', 'femur_r']) {
      const visible = name === 'acl_r' ? this.visibleSurfacePick(name) : null
      if (visible) {
        picks[name] = visible
        continue
      }
      const anchor = this.meshFacingCamera(name)
      if (!anchor || canvas.width <= 0) {
        picks[name] = null
        continue
      }
      const ndc = anchor.clone().project(this.camera)
      const at = {
        x: Math.round(canvas.left + (ndc.x * 0.5 + 0.5) * canvas.width),
        y: Math.round(canvas.top + (-ndc.y * 0.5 + 0.5) * canvas.height),
      }
      picks[name] = this.pickKnee(at.x, at.y)?.hit ?? null
    }
    const aclMat = this.materials.get('acl_r')
    return {
      active: this.kneeCase,
      spinning: this.spinning,
      light: this.kneeLight,
      camera: round(this.camera.position),
      target: round(this.controls.target),
      pan: this.controls.enablePan,
      points,
      screen,
      picks,
      aclColor: aclMat ? `#${aclMat.color.getHexString()}` : '',
      aclOpacity: aclMat ? +aclMat.opacity.toFixed(2) : 0,
      seat: {
        femoralMeanMm: this.meanGapMm('acl_r', 0.66, 1, ['femur_r']),
        tibialMeanMm: this.meanGapMm('acl_r', 0, 0.34, ['tibia_r']),
      },
    }
  }

  getAnkleReport(): {
    active: boolean
    ligaments: boolean
    pose: { plantar: number; invert: number } | null
    camera: { x: number; y: number; z: number }
    target: { x: number; y: number; z: number }
    pan: boolean
    viewId: string
    points: Record<string, { x: number; y: number; z: number } | null>
    picks: Record<string, string | null>
    roll: { lateralY: number; medialY: number } | null
    /** World Y of the patient's lateral direction. Negative means that side points down. */
    lateralAxisY: number | null
    labels: { atfl: boolean; cfl: boolean }
    inflate: number
    spinning: boolean
    screen: Record<string, { x: number; y: number; inFrame?: boolean } | null>
    profile: 'lateral' | 'high' | 'achilles' | 'lisfranc'
    span: 'lateral' | HighAnkleSpan | AchillesSpan | LisfrancSpan
    framed: { minY: number; maxY: number; centerY: number } | null
    tibia: { minY: number; maxY: number } | null
    /** Packed-tendon seat, in millimetres. Null outside the Achilles case. */
    seat: { distalMeanMm: number | null; proximalMeanMm: number | null } | null
  } {
    const round = (v: THREE.Vector3) => ({
      x: +v.x.toFixed(4),
      y: +v.y.toFixed(4),
      z: +v.z.toFixed(4),
    })
    const centerOf = (name: string) => {
      const mesh = this.meshByName.get(name)
      if (!mesh) return null
      mesh.updateWorldMatrix(true, false)
      const box = new THREE.Box3().setFromObject(mesh)
      if (box.isEmpty()) return null
      return round(box.getCenter(new THREE.Vector3()))
    }
    const points: Record<string, { x: number; y: number; z: number } | null> = {}
    const picks: Record<string, string | null> = {}
    for (const name of [
      'atfl_r',
      'cfl_r',
      'deltoid_r',
      'talus_r',
      'fibula_r',
      'tibia_r',
      'metatarsal5_r',
      'metatarsal1_r',
      'phal_foot_dist_1_r',
      'aitfl_r',
      'pitfl_r',
      'trans_tibfib_r',
      'ptfl_r',
      'calcaneal_r',
      'gastroc_med_r',
      'gastroc_lat_r',
      'soleus_r',
      'calcaneus_r',
      'dorsal_tmt_r',
      'plantar_tmt_r',
      'cuneometatarsal_io_r',
      'cuneiform_med_r',
      'cuboid_r',
    ]) {
      points[name] = centerOf(name)
    }
    const canvas = this.mainCanvas.getBoundingClientRect()
    const project = (name: string) => {
      const mesh = this.meshByName.get(name)
      if (!mesh || canvas.width <= 0) return null
      mesh.updateWorldMatrix(true, false)
      const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())
      center.project(this.camera)
      return {
        x: Math.round(canvas.left + (center.x * 0.5 + 0.5) * canvas.width),
        y: Math.round(canvas.top + (-center.y * 0.5 + 0.5) * canvas.height),
      }
    }
    const pickNames: ReadonlyArray<readonly [string, number]> =
      this.ankleProfile === 'lisfranc'
        ? [
            ['dorsal_tmt_r', 0.5],
            ['plantar_tmt_r', 0.5],
            ['cuneometatarsal_io_r', 0.5],
            ['cuneiform_med_r', 0.5],
            ['metatarsal2_r', 0.2],
            ['atfl_r', 0.5],
            ['calcaneal_r', 0.45],
          ]
        : this.ankleProfile === 'achilles'
        ? [
            ['calcaneal_r', 0.48],
            ['gastroc_med_r', 0.62],
            ['gastroc_lat_r', 0.62],
            ['soleus_r', 0.5],
            ['calcaneus_r', 0.55],
            ['atfl_r', 0.5],
            ['cfl_r', 0.5],
          ]
        : this.ankleProfile === 'high'
          ? [
              ['aitfl_r', 0.5],
              ['pitfl_r', 0.5],
              ['trans_tibfib_r', 0.5],
              ['atfl_r', 0.5],
              ['cfl_r', 0.5],
              ['ptfl_r', 0.5],
              ['deltoid_r', 0.5],
              ['fibula_r', 0.5],
              ['tibia_r', 0.5],
            ]
          : [
              ['atfl_r', 0.5],
              ['cfl_r', 0.5],
              ['fibula_r', 0.5],
            ]
    for (const [name, yFrac] of pickNames) {
      const anchor =
        this.ankleProfile === 'achilles'
          ? this.meshSurfaceAnchor(name, yFrac)
          : this.ankleProfile === 'lisfranc'
            ? this.meshFacingCamera(name)
            : this.meshAnchor(name, yFrac)
      if (!anchor || canvas.width <= 0) {
        picks[name] = null
        continue
      }
      const ndc = anchor.clone().project(this.camera)
      const at = {
        x: Math.round(canvas.left + (ndc.x * 0.5 + 0.5) * canvas.width),
        y: Math.round(canvas.top + (-ndc.y * 0.5 + 0.5) * canvas.height),
      }
      picks[name] =
        this.ankleProfile === 'lisfranc'
          ? (this.pickLisfranc(at.x, at.y)?.hit ?? null)
          : this.ankleProfile === 'achilles'
            ? (this.pickAchilles(at.x, at.y)?.hit ?? null)
            : this.ankleProfile === 'high'
              ? (this.pickHighAnkle(at.x, at.y)?.hit ?? null)
              : (this.pickAnkle(at.x, at.y)?.hit ?? null)
    }
    const screen: Record<string, { x: number; y: number; inFrame?: boolean } | null> = {}
    for (const name of [
      'talus_r',
      'atfl_r',
      'calcaneus_r',
      'aitfl_r',
      'pitfl_r',
      'trans_tibfib_r',
      'tibia_r',
      'calcaneal_r',
      'gastroc_med_r',
      'gastroc_lat_r',
      'soleus_r',
      'dorsal_tmt_r',
      'plantar_tmt_r',
      'cuneometatarsal_io_r',
      'cuneiform_med_r',
      'cuneiform_int_r',
      'cuboid_r',
      'metatarsal1_r',
      'metatarsal2_r',
    ]) {
      const at = project(name)
      if (!at || canvas.width <= 0) {
        screen[name] = null
        continue
      }
      const inFrame =
        at.x >= canvas.left + 2 &&
        at.y >= canvas.top + 2 &&
        at.x <= canvas.right - 2 &&
        at.y <= canvas.bottom - 2
      screen[name] = { ...at, inFrame }
    }
    const tibiaMesh = this.meshByName.get('tibia_r')
    let tibia: { minY: number; maxY: number } | null = null
    if (tibiaMesh) {
      tibiaMesh.updateWorldMatrix(true, false)
      const tibiaBox = new THREE.Box3().setFromObject(tibiaMesh)
      if (!tibiaBox.isEmpty()) {
        tibia = { minY: +tibiaBox.min.y.toFixed(4), maxY: +tibiaBox.max.y.toFixed(4) }
      }
    }
    const framed = this.framedBox && !this.framedBox.isEmpty()
      ? {
          minY: +this.framedBox.min.y.toFixed(4),
          maxY: +this.framedBox.max.y.toFixed(4),
          centerY: +this.framedBox.getCenter(new THREE.Vector3()).y.toFixed(4),
        }
      : null
    return {
      active: this.ankleCase,
      ligaments: ANKLE_LIGAMENT_MESHES.every((name) => this.meshByName.has(name)),
      pose: this.anklePivot
        ? { plantar: this.anklePivot.rotation.x, invert: Math.abs(this.anklePivot.rotation.z) }
        : null,
      camera: round(this.camera.position),
      target: round(this.controls.target),
      pan: this.controls.enablePan,
      viewId: this.lastViewId,
      points,
      picks,
      roll: this.calcaneusRoll(),
      lateralAxisY: this.anklePivot ? +(-this.anklePivot.matrixWorld.elements[1]).toFixed(4) : null,
      labels: this.ankleLabelState(),
      inflate: LIGAMENT_INFLATE_MM,
      spinning: this.spinning,
      screen,
      profile: this.ankleProfile,
      span:
        this.ankleProfile === 'high'
          ? this.highSpan
          : this.ankleProfile === 'achilles'
            ? this.achillesSpan
            : this.ankleProfile === 'lisfranc'
              ? this.lisfrancSpan
              : 'lateral',
      framed,
      tibia,
      seat:
        this.ankleProfile === 'achilles'
          ? {
              distalMeanMm: this.meanGapMm('calcaneal_r', 0, 0.34, ['calcaneus_r']),
              proximalMeanMm: this.meanGapMm('calcaneal_r', 0.66, 1, ACHILLES_RIGHT_CALF),
            }
          : null,
    }
  }

  /**
   * Apply the same resume-spin policy as the OrbitControls `end` timeout.
   * QA uses this so a hook report does not have to wait 1.8s.
   */
  simulateControlsEnd(): void {
    this.resumeIdleSpinAfterControlsEnd()
  }

  private resumeIdleSpinAfterControlsEnd(): void {
    if (
      shouldResumeIdleSpinAfterControlsEnd({
        disposed: this.disposed,
        viewMode: this.viewMode,
        ankleCase: this.ankleCase,
        studyCase: this.studyCase,
        kneeCase: this.kneeCase,
        targetCount: this.targetIds.size,
      })
    ) {
      this.spinning = true
    }
  }

  /**
   * Lowest point on the lateral half of the calcaneus versus the medial half.
   * Patient right is −X, so the lateral half is the smaller local X.
   */
  private calcaneusRoll(): { lateralY: number; medialY: number } | null {
    const mesh = this.meshByName.get('calcaneus_r')
    const pos = mesh?.geometry.getAttribute('position')
    if (!mesh || !pos) return null
    mesh.updateWorldMatrix(true, false)
    let minX = Infinity
    let maxX = -Infinity
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      if (x < minX) minX = x
      if (x > maxX) maxX = x
    }
    const mid = (minX + maxX) / 2
    const p = new THREE.Vector3()
    let lateralY = Infinity
    let medialY = Infinity
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos as THREE.BufferAttribute, i)
      const side = p.x < mid ? 'lateral' : 'medial'
      p.applyMatrix4(mesh.matrixWorld)
      if (side === 'lateral') lateralY = Math.min(lateralY, p.y)
      else medialY = Math.min(medialY, p.y)
    }
    if (!Number.isFinite(lateralY) || !Number.isFinite(medialY)) return null
    return { lateralY: +lateralY.toFixed(4), medialY: +medialY.toFixed(4) }
  }

  private async ensureLigamentsLoaded(): Promise<void> {
    if (this.ligamentsLoaded) return
    if (this.ligamentsLoading) return this.ligamentsLoading
    this.ligamentsLoading = this.loadLigamentsInternal()
    await this.ligamentsLoading
  }

  /** Tendons and fascia. The ligament drill does not draw them. */
  private async ensureTissueLoaded(): Promise<void> {
    await Promise.all([
      this.ensureLigamentsLoaded(),
      this.ensureTendonsLoaded(),
      this.ensureFasciaLoaded(),
    ])
  }

  private async ensureTendonsLoaded(): Promise<void> {
    if (this.tendonsLoaded) return
    if (this.tendonsLoading) return this.tendonsLoading
    this.tendonsLoading = this.loadTendonsInternal()
    await this.tendonsLoading
  }

  private async ensureFasciaLoaded(): Promise<void> {
    if (this.fasciaLoaded) return
    if (this.fasciaLoading) return this.fasciaLoading
    this.fasciaLoading = this.loadFasciaInternal()
    await this.fasciaLoading
  }

  /** Attachment films. The bone menu, landmarks drill, and default View do not draw them. */
  private async ensureAttachmentsLoaded(): Promise<void> {
    if (this.attachmentsLoaded) return
    if (this.attachmentsLoading) return this.attachmentsLoading
    this.attachmentsLoading = this.loadAttachmentsInternal()
    await this.attachmentsLoading
  }

  /** Landmark discs. The attachments drill and default View do not draw them. */
  private async ensureLandmarksLoaded(): Promise<void> {
    if (this.landmarksLoaded) return
    if (this.landmarksLoading) return this.landmarksLoading
    this.landmarksLoading = this.loadLandmarksInternal()
    await this.landmarksLoading
  }

  /**
   * View draws attachment films on the Attachments filter and on a selection
   * that shows them. Landmark discs draw only on the Attachments filter.
   */
  async ensureViewDrawnOrigins(): Promise<void> {
    if (!this.viewMode) return
    const jobs: Promise<void>[] = []
    if (this.viewNeedsAttachments()) jobs.push(this.ensureAttachmentsLoaded())
    if (this.viewNeedsLandmarks()) jobs.push(this.ensureLandmarksLoaded())
    if (jobs.length > 0) await Promise.all(jobs)
  }

  private viewNeedsAttachments(): boolean {
    if (this.viewSubjectFilter === 'attachments') return true
    if (!this.showAttachments || this.viewSelected.size === 0) return false
    if (this.selectionIncludesMuscle) return true
    for (const name of this.viewSelected) {
      if (this.kindByName.get(name) === 'origin' && !name.startsWith('landmark_')) return true
    }
    return false
  }

  private viewNeedsLandmarks(): boolean {
    return this.landmarksVisible && this.viewSubjectFilter === 'attachments'
  }

  private async loadLigamentsInternal(): Promise<void> {
    const ligamentUrls = await fetchManifest('models/extra/ligaments/manifest.json')
    if (ligamentUrls.length > 0) {
      await this.loadGroup(new GLTFLoader(), ligamentUrls, 'ligament', 'ligaments', 'bones')
    }
    this.inflateLoadedLigaments()
    this.ligamentsLoaded = true
  }

  private async loadTendonsInternal(): Promise<void> {
    const tendonUrls = await fetchManifest('models/extra/tendons/manifest.json')
    if (tendonUrls.length > 0) {
      await this.loadGroup(new GLTFLoader(), tendonUrls, 'tendon', 'tendons', 'bones')
    }
    this.tendonsLoaded = true
  }

  private async loadFasciaInternal(): Promise<void> {
    const fasciaUrls = await fetchManifest('models/extra/tissue/manifest.json')
    if (fasciaUrls.length > 0) {
      await this.loadGroup(new GLTFLoader(), fasciaUrls, 'fascia', 'tissue', 'bones')
    }
    this.fasciaLoaded = true
  }

  private async loadAttachmentsInternal(): Promise<void> {
    if (this.attachmentUrls.length === 0) {
      this.attachmentUrls = await fetchManifest('models/extra/attachments/manifest.json')
    }
    if (this.attachmentUrls.length > 0) {
      await this.loadGroup(new GLTFLoader(), this.attachmentUrls, 'origin', 'attachments', 'bones')
    }
    this.attachmentsLoaded = true
    if (this.disposed) return
    if (this.viewMode) this.applyViewPresentation()
    else this.applySubjectVisibility()
  }

  private async loadLandmarksInternal(): Promise<void> {
    const landmarkUrls = await fetchManifest('models/extra/landmarks/manifest.json')
    if (landmarkUrls.length > 0) {
      await this.loadGroup(new GLTFLoader(), landmarkUrls, 'origin', 'landmarks', 'bones')
    }
    this.landmarksLoaded = true
    if (this.disposed) return
    if (this.viewMode) this.applyViewPresentation()
    else this.applySubjectVisibility()
  }

  /**
   * Fatten the licensed ligaments in place after they are parented to the
   * scaled body. The packed GLBs are not rewritten.
   */
  private inflateLoadedLigaments(): void {
    if (this.ligamentsInflated) return
    for (const name of ANKLE_LIGAMENT_MESHES) {
      const mesh = this.meshByName.get(name)
      if (!mesh || mesh.userData.ligamentInflated) continue
      applyLigamentDisplayTreatment(mesh)
    }
    this.ligamentsInflated = true
  }

  private buildAnklePivot(): void {
    if (this.anklePivot) return
    const talus = this.meshByName.get('talus_r')
    if (!talus) return
    const pivot = new THREE.Group()
    pivot.name = 'right-ankle-pivot'
    pivot.rotation.order = 'XYZ'
    this.spin.add(pivot)
    this.spin.updateMatrixWorld(true)
    talus.updateWorldMatrix(true, false)
    const center = new THREE.Box3().setFromObject(talus).getCenter(new THREE.Vector3())
    pivot.position.copy(center)
    pivot.updateMatrixWorld(true)
    for (const name of RIGHT_FOOT_BONES) {
      const mesh = this.meshByName.get(name)
      const parent = mesh?.parent
      if (!mesh || !parent) continue
      this.ankleHomes.push({ mesh, parent })
      pivot.attach(mesh)
    }
    this.anklePivot = pivot
  }

  /** Mortise, or the lower half of the shin. The full tibia is not the frame. */
  private frameHighAnkle(span: HighAnkleSpan): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const box = new THREE.Box3()
    for (const name of HIGH_ANKLE_FRAME_MESHES) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      box.expandByObject(mesh)
    }
    const fraction = HIGH_ANKLE_SHAFT[span]
    for (const name of ['tibia_r', 'fibula_r'] as const) {
      const clip = this.distalShaftBox(name, fraction)
      if (clip) box.union(clip)
    }
    if (box.isEmpty()) {
      this.frameAnkle()
      return
    }
    const size = box.getSize(new THREE.Vector3())
    box.expandByScalar(Math.max(0.01, Math.max(size.x, size.y, size.z) * 0.06))
    this.frameLockedBox(box, 'lateral')
  }

  /** Distal fraction of a long bone. min.y is the ankle end on this Y-up skeleton. */
  private distalShaftBox(name: string, fraction: number): THREE.Box3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const full = new THREE.Box3().setFromObject(mesh)
    if (full.isEmpty()) return null
    const height = full.max.y - full.min.y
    if (!(height > 0)) return null
    const box = full.clone()
    box.max.y = full.min.y + height * fraction
    return box.max.y > box.min.y ? box : null
  }

  /** Posterior right heel. The calf clip uses vertices, so the knee width is not the frame. */
  private frameAchilles(span: AchillesSpan): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const box = new THREE.Box3()
    for (const name of ACHILLES_FRAME_MESHES) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      box.expandByObject(mesh)
    }
    const fraction = ACHILLES_CALF_FRACTION[span]
    for (const name of ACHILLES_RIGHT_CALF) {
      const clip = this.distalVertexBox(name, fraction)
      if (clip) box.union(clip)
    }
    if (box.isEmpty()) return
    const size = box.getSize(new THREE.Vector3())
    box.expandByScalar(Math.max(0.012, Math.max(size.x, size.y, size.z) * 0.08))
    this.frameLockedBox(box, 'posterior')
  }

  /**
   * Right midfoot. Dorsal looks down on the top of the foot. Plantar looks
   * up at the sole. The interval frame is closer, for the short bands
   * between the bones. Metatarsal shafts are clipped to their bases.
   * The packed meshes are not moved.
   */
  private frameLisfranc(span: LisfrancSpan): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const box = new THREE.Box3()
    const names =
      span === 'plantar'
        ? ['plantar_tmt_r', 'cuneiform_med_r', 'cuneiform_int_r', 'cuneiform_lat_r', 'cuboid_r']
        : span === 'interval'
          ? ['cuneometatarsal_io_r', 'cuneiform_med_r', 'cuneiform_int_r', 'metatarsal2_r']
          : ['dorsal_tmt_r', 'cuneometatarsal_io_r', 'cuneiform_med_r', 'cuneiform_int_r', 'cuneiform_lat_r', 'cuboid_r']
    for (const name of names) {
      if (span === 'interval' && name === 'metatarsal2_r') continue
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      box.expandByObject(mesh)
    }
    if (span !== 'interval') {
      const anchor = box.isEmpty() ? null : box.getCenter(new THREE.Vector3())
      if (anchor) {
        for (const name of LISFRANC_METATARSALS) {
          const clip = this.nearPointBox(name, anchor, LISFRANC_BASE_FRACTION)
          if (clip) box.union(clip)
        }
      }
    } else {
      const clip = this.nearPointBox('metatarsal2_r', box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()), 0.34)
      if (clip) box.union(clip)
    }
    if (box.isEmpty()) return
    const size = box.getSize(new THREE.Vector3())
    const pad = span === 'interval' ? 0.08 : 0.06
    box.expandByScalar(Math.max(0.006, Math.max(size.x, size.y, size.z) * pad))
    // Right foot: medial is +X, toes are +Z, the sole is −Y.
    // Dorsal looks down on the top of the midfoot. Plantar looks up at the
    // sole, with toes toward the top of the screen so the roll stays readable.
    const dir =
      span === 'plantar'
        ? new THREE.Vector3(0.16, -0.92, -0.28)
        : span === 'interval'
          ? new THREE.Vector3(0.2, 0.94, 0.22)
          : new THREE.Vector3(0.3, 0.9, 0.26)
    const up = span === 'plantar' ? new THREE.Vector3(0, 0.2, 1) : undefined
    const view = span === 'plantar' ? 'posterior' : 'anterior'
    const context = span === 'interval' ? 0.02 : 0.028
    this.frameLockedBox(box, view, dir, up, context)
  }

  /**
   * Right knee, close enough to read the packed ACL.
   * The camera moves. The ligament and the bones stay where they were packed.
   * The patella sits in front of the whole ligament, so an anterior camera
   * looks at bone. From behind, the ACL is the surface in the notch.
   */
  private frameKnee(): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const box = new THREE.Box3()
    const femur = this.endShaftBox('femur_r', 'min', ACL_JOINT_FRACTION.femur)
    const tibia = this.endShaftBox('tibia_r', 'max', ACL_JOINT_FRACTION.tibia)
    if (femur) box.union(femur)
    if (tibia) box.union(tibia)
    for (const name of ['acl_r', 'pcl_r']) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      box.expandByObject(mesh)
    }
    if (box.isEmpty()) return
    const size = box.getSize(new THREE.Vector3())
    box.expandByScalar(Math.max(0.006, Math.max(size.x, size.y, size.z) * 0.08))
    // The patella covers the ACL from the front. From the posteromedial
    // side the packed band faces the camera. Patient right is −X, anterior is +Z.
    const dir = new THREE.Vector3(0.4, 0.04, -1)
    this.frameLockedBox(box, 'posterior', dir, undefined, 0.012)
  }

  /** Keep the knee end of a long bone. `min` is the distal end on this Y-up skeleton. */
  private endShaftBox(name: string, end: 'min' | 'max', fraction: number): THREE.Box3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const full = new THREE.Box3().setFromObject(mesh)
    if (full.isEmpty()) return null
    const height = full.max.y - full.min.y
    if (!(height > 0)) return null
    const box = full.clone()
    if (end === 'min') box.max.y = full.min.y + height * fraction
    else box.min.y = full.max.y - height * fraction
    return box.max.y > box.min.y ? box : null
  }

  /**
   * Gold on the right ACL only. Neighbours stay quieter. No grade colour
   * and no tear gap. The packed vertices are not rewritten.
   */
  private applyKneeLook(): void {
    const neutral = this.kneeLight === 'neutral'
    const hot = new Set<string>(neutral ? [] : ['acl_r'])
    const quiet = new Set<string>([...ACL_QUIET_LIGAMENTS, 'acl_l', ...(neutral ? ['acl_r'] : [])])
    const meniscus = this.kneeLight === 'triad' ? new Set<string>(ACL_MEDIAL_MENISCUS) : new Set<string>()
    const context = new Set<string>(ACL_CONTEXT_BONES)
    const paintHot = (mat: THREE.MeshStandardMaterial, mesh: THREE.Mesh) => {
      mat.color.setHex(LIGAMENT_LOOK.atfl.color)
      mat.emissive.setHex(LIGAMENT_LOOK.atfl.emissive)
      mat.emissiveIntensity = LIGAMENT_LOOK.atfl.emissiveIntensity
      mat.opacity = 1
      mat.transparent = false
      mat.depthWrite = true
      mat.roughness = 0.42
      mat.metalness = 0.02
      mat.side = THREE.DoubleSide
      mat.polygonOffset = true
      mat.polygonOffsetFactor = -2
      mat.polygonOffsetUnits = -2
      mesh.renderOrder = 16
      mat.needsUpdate = true
    }
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name) ?? 'bone'
      if (kind === 'muscle' || kind === 'fascia' || kind === 'tendon' || kind === 'origin' || name === 'diaphragm') {
        mesh.visible = false
        continue
      }
      if (kind === 'cartilage') {
        mesh.visible = meniscus.has(name)
        if (!mesh.visible) continue
        mat.color.setHex(0x7f9398)
        mat.emissive.setHex(0x1c3034)
        mat.emissiveIntensity = 0.12
        mat.opacity = 0.72
        mat.transparent = true
        mat.depthWrite = false
        mat.roughness = 0.5
        mat.metalness = 0.02
        mat.side = THREE.DoubleSide
        mesh.renderOrder = 8
        mat.needsUpdate = true
        continue
      }
      if (kind === 'ligament') {
        const shown = hot.has(name) || quiet.has(name)
        mesh.visible = shown
        if (!shown) continue
        if (hot.has(name)) {
          paintHot(mat, mesh)
          continue
        }
        mat.color.setHex(LIGAMENT_DIM.color)
        mat.emissive.setHex(LIGAMENT_DIM.emissive)
        mat.emissiveIntensity = LIGAMENT_DIM.emissiveIntensity
        mat.opacity = name === 'acl_l' ? 0.38 : LIGAMENT_DIM.opacity
        mat.transparent = true
        mat.depthWrite = false
        mat.roughness = 0.46
        mat.metalness = 0.02
        mat.side = THREE.DoubleSide
        mesh.renderOrder = 12
        mat.needsUpdate = true
        continue
      }
      mesh.visible = true
      if (context.has(name)) {
        this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
        mesh.renderOrder = 2
      } else {
        this.applyPalette(mat, BONE_CONTEXT_FADE, { transparent: true, depthWrite: false })
        mat.opacity = 0.07
        mesh.renderOrder = 0
      }
    }
  }

  /** Vertices of a mesh that sit in the fraction closest to `toward`. */
  private nearPointBox(name: string, toward: THREE.Vector3, keep: number): THREE.Box3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return null
    const step = Math.max(1, Math.floor(pos.count / 4000))
    const p = new THREE.Vector3()
    let min = Infinity
    let max = -Infinity
    for (let i = 0; i < pos.count; i += step) {
      p.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      const d = p.distanceTo(toward)
      if (d < min) min = d
      if (d > max) max = d
    }
    if (!Number.isFinite(min) || !(max > min)) return null
    const limit = min + (max - min) * Math.min(1, Math.max(0.05, keep))
    const box = new THREE.Box3()
    for (let i = 0; i < pos.count; i += step) {
      p.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      if (p.distanceTo(toward) <= limit) box.expandByPoint(p)
    }
    return box.isEmpty() ? null : box
  }

  /** World box of the distal fraction of a mesh, from its own vertices. */
  private distalVertexBox(name: string, fraction: number): THREE.Box3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return null
    const full = new THREE.Box3().setFromObject(mesh)
    const height = full.max.y - full.min.y
    if (!(height > 0)) return null
    const limit = full.min.y + height * fraction
    const box = new THREE.Box3()
    const p = new THREE.Vector3()
    const step = Math.max(1, Math.floor(pos.count / 5000))
    for (let i = 0; i < pos.count; i += step) {
      p.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      if (p.y <= limit) box.expandByPoint(p)
    }
    return box.isEmpty() ? null : box
  }

  /**
   * A vertex on the side facing the camera. The Lisfranc packs are separate
   * short bands, so the bounding-box centre can sit on bone in a gap.
   */
  private meshFacingCamera(name: string): THREE.Vector3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return this.meshAnchor(name, 0.5)
    const sample = new THREE.Vector3()
    let best: THREE.Vector3 | null = null
    let bestD = Infinity
    const stride = Math.max(1, Math.floor(pos.count / 700))
    for (let i = 0; i < pos.count; i += stride) {
      sample.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      const d = sample.distanceToSquared(this.camera.position)
      if (d < bestD) {
        bestD = d
        best = sample.clone()
      }
    }
    return best ?? this.meshAnchor(name, 0.5)
  }

  /** Box center in XZ, at a fraction of the mesh height. 0 is the distal end. */
  private meshAnchor(name: string, yFrac: number): THREE.Vector3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const box = new THREE.Box3().setFromObject(mesh)
    if (box.isEmpty()) return null
    const point = box.getCenter(new THREE.Vector3())
    point.y = box.min.y + (box.max.y - box.min.y) * yFrac
    return point
  }

  /**
   * A real vertex near the requested height, on the posterior surface.
   * The Achilles cord is thinner than its bounding box, so a box centre
   * can sit inside the heel and miss the tendon.
   */
  private meshSurfaceAnchor(name: string, yFrac: number): THREE.Vector3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const pos = mesh.geometry.getAttribute('position')
    const box = new THREE.Box3().setFromObject(mesh)
    if (!pos || box.isEmpty()) return this.meshAnchor(name, yFrac)
    const y = box.min.y + (box.max.y - box.min.y) * yFrac
    const band = Math.max((box.max.y - box.min.y) * 0.08, 0.008)
    const sample = new THREE.Vector3()
    let best: THREE.Vector3 | null = null
    const stride = Math.max(1, Math.floor(pos.count / 900))
    for (let i = 0; i < pos.count; i += stride) {
      sample.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      if (Math.abs(sample.y - y) > band) continue
      if (!best || sample.z < best.z) best = sample.clone()
    }
    return best ?? this.meshAnchor(name, yFrac)
  }

  /**
   * Mean nearest-vertex gap, in millimetres of the packed frame.
   * Stride keeps the check cheap. It is a seat check, not a new fit.
   */
  private meanGapMm(
    source: string,
    yMinFrac: number,
    yMaxFrac: number,
    targets: readonly string[],
  ): number | null {
    const mesh = this.meshByName.get(source)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const pos = mesh.geometry.getAttribute('position')
    if (!pos) return null
    const full = new THREE.Box3().setFromObject(mesh)
    const height = full.max.y - full.min.y
    if (!(height > 0)) return null
    const y0 = full.min.y + height * yMinFrac
    const y1 = full.min.y + height * yMaxFrac
    const clouds: THREE.Vector3[] = []
    const sample = new THREE.Vector3()
    for (const name of targets) {
      const other = this.meshByName.get(name)
      if (!other) continue
      other.updateWorldMatrix(true, false)
      const op = other.geometry.getAttribute('position')
      if (!op) continue
      const step = Math.max(1, Math.floor(op.count / 700))
      for (let i = 0; i < op.count; i += step) {
        clouds.push(sample.fromBufferAttribute(op as THREE.BufferAttribute, i).applyMatrix4(other.matrixWorld).clone())
      }
    }
    if (clouds.length === 0) return null
    const step = Math.max(1, Math.floor(pos.count / 900))
    let sum = 0
    let n = 0
    const q = new THREE.Vector3()
    for (let i = 0; i < pos.count; i += step) {
      q.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(mesh.matrixWorld)
      if (q.y < y0 || q.y > y1) continue
      let best = Infinity
      for (const c of clouds) {
        const d = q.distanceToSquared(c)
        if (d < best) best = d
      }
      if (Number.isFinite(best)) {
        sum += Math.sqrt(best)
        n += 1
      }
    }
    if (n === 0) return null
    const scale = Math.abs(this.body.scale.x) || 1
    return +((sum / n) / scale).toFixed(2)
  }

  private paintHighAnkleLigament(name: string, mesh: THREE.Mesh, mat: THREE.MeshStandardMaterial): void {
    const shown = (HIGH_ANKLE_RIGHT_LIGAMENTS as readonly string[]).includes(name) && this.ankleLigamentsVisible
    mesh.visible = shown
    if (!shown) return
    const hotNames = highAnkleHotMeshes(this.highLight)
    const hot = this.highLight === 'none' || hotNames.includes(name)
    const role = ligamentRole(name)
    const pal = role === 'other' ? LIGAMENT_LOOK.aitfl : LIGAMENT_LOOK[role]
    if (hot) {
      mat.color.setHex(pal.color)
      mat.emissive.setHex(pal.emissive)
      mat.emissiveIntensity = pal.emissiveIntensity
      mat.opacity = 1
    } else {
      mat.color.setHex(LIGAMENT_DIM.color)
      mat.emissive.setHex(LIGAMENT_DIM.emissive)
      mat.emissiveIntensity = LIGAMENT_DIM.emissiveIntensity
      mat.opacity = LIGAMENT_DIM.opacity
    }
    mat.transparent = !hot
    mat.depthWrite = hot
    mat.roughness = 0.42
    mat.metalness = 0.02
    mat.side = THREE.DoubleSide
    mat.polygonOffset = true
    mat.polygonOffsetFactor = -2
    mat.polygonOffsetUnits = -2
    mesh.renderOrder = 12
    mat.needsUpdate = true
  }

  private frameAnkle(): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const token = ++this.frameToken
    this.framePending = true
    const names = ANKLE_FRAME_MESHES.filter((name) => this.meshByName.has(name))
    this.frameWhenReady(names, 'lateral', token, 0, 'quiz')
  }

  private applyAnklePose(pose: AnklePose): void {
    if (!this.anklePivot) return
    // +X drops the forefoot (plantarflexion). +Z rolls the right foot so the
    // lateral border goes down (inversion). Checked against the pivot axes.
    this.anklePivot.rotation.set(pose.plantarRad, 0, pose.inversionRad)
    this.ankleLigamentsVisible = pose.ligamentsVisible
    this.applyAnkleLook()
  }

  private tickAnkleMotion(dt: number): void {
    const motion = this.ankleMotion
    if (!motion?.playing || !this.ankleCase) return
    motion.t += dt
    const u = Math.min(1, motion.t / motion.duration)
    this.applyAnklePose(anklePoseAt(u))
    if (u >= 1) motion.playing = false
  }

  private applyAnkleLook(): void {
    if (this.ankleProfile === 'achilles') {
      this.paintAchillesLook()
      this.clearAnkleLabels()
      return
    }
    if (this.ankleProfile === 'lisfranc') {
      this.paintLisfrancLook()
      this.clearAnkleLabels()
      return
    }
    const context = new Set<string>(ANKLE_CONTEXT_BONES)
    const emphasized = new Set<string>()
    if (this.ankleEmphasis === 'atfl' || this.ankleEmphasis === 'both') emphasized.add('atfl_r')
    if (this.ankleEmphasis === 'cfl' || this.ankleEmphasis === 'both') emphasized.add('cfl_r')
    if (this.ankleEmphasis === 'deltoid') emphasized.add('deltoid_r')
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name) ?? 'bone'
      if (kind === 'muscle' || kind === 'cartilage' || kind === 'origin' || name === 'diaphragm') {
        mesh.visible = false
        continue
      }
      if (isTissueKind(kind)) {
        if (this.ankleProfile === 'high') {
          this.paintHighAnkleLigament(name, mesh, mat)
          continue
        }
        const ankleLig = (ANKLE_LIGAMENT_MESHES as readonly string[]).includes(name)
        const right = name.endsWith('_r')
        mesh.visible = ankleLig && right && this.ankleLigamentsVisible
        const hot = emphasized.size === 0 || emphasized.has(name)
        const role = ligamentRole(name)
        const pal = role === 'other' ? LIGAMENT_LOOK.atfl : LIGAMENT_LOOK[role]
        if (hot) {
          mat.color.setHex(pal.color)
          mat.emissive.setHex(pal.emissive)
          mat.emissiveIntensity = pal.emissiveIntensity
          mat.opacity = 1
        } else {
          mat.color.setHex(LIGAMENT_DIM.color)
          mat.emissive.setHex(LIGAMENT_DIM.emissive)
          mat.emissiveIntensity = LIGAMENT_DIM.emissiveIntensity
          mat.opacity = LIGAMENT_DIM.opacity
        }
        mat.transparent = !hot
        mat.depthWrite = hot
        mat.roughness = 0.42
        mat.metalness = 0.02
        mat.side = THREE.DoubleSide
        mat.polygonOffset = true
        mat.polygonOffsetFactor = -2
        mat.polygonOffsetUnits = -2
        mesh.renderOrder = 12
        mat.needsUpdate = true
        continue
      }
      mesh.visible = true
      if (context.has(name)) {
        this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
        mesh.renderOrder = 2
      } else {
        this.applyPalette(mat, BONE_CONTEXT_FADE, { transparent: true, depthWrite: false })
        mat.opacity = 0.07
        mesh.renderOrder = 0
      }
    }
    this.syncAnkleLabels()
  }

  /**
   * Right midfoot. The dorsal pack is the gold target. The plantar pack and
   * the short interosseous bands stay visible and unlabelled. No band is
   * painted on, and no mesh is moved.
   */
  private paintLisfrancLook(): void {
    const packs = new Set<string>([
      ...LISFRANC_DORSAL_MESHES,
      ...LISFRANC_PLANTAR_MESHES,
      ...LISFRANC_INTEROSSEOUS_MESHES,
    ])
    const contrast = new Set<string>(LISFRANC_CONTRAST)
    const midfoot = new Set<string>(LISFRANC_MIDFOOT_BONES)
    const hotDorsal = this.lisfrancLight === 'dorsal'
    const hotPlantar = this.lisfrancLight === 'plantar'
    const hotInterval = this.lisfrancLight === 'interval'
    const paintRibbon = (mat: THREE.MeshStandardMaterial, mesh: THREE.Mesh, hot: boolean, quiet: number) => {
      if (hot) {
        mat.color.setHex(LIGAMENT_LOOK.atfl.color)
        mat.emissive.setHex(LIGAMENT_LOOK.atfl.emissive)
        mat.emissiveIntensity = LIGAMENT_LOOK.atfl.emissiveIntensity
        mat.opacity = 1
        mat.transparent = false
        mat.depthWrite = true
      } else {
        mat.color.setHex(LIGAMENT_LOOK.atfl.color)
        mat.emissive.setHex(LIGAMENT_LOOK.atfl.emissive)
        mat.emissiveIntensity = 0.16
        mat.opacity = quiet
        mat.transparent = true
        mat.depthWrite = quiet > 0.7
      }
      mat.roughness = 0.42
      mat.metalness = 0.02
      mat.side = THREE.DoubleSide
      mat.polygonOffset = true
      mat.polygonOffsetFactor = -2
      mat.polygonOffsetUnits = -2
      mesh.renderOrder = hot ? 16 : 12
      mat.needsUpdate = true
    }
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name) ?? 'bone'
      if (kind === 'muscle' || kind === 'cartilage' || kind === 'fascia' || kind === 'origin' || name === 'diaphragm') {
        mesh.visible = false
        continue
      }
      if (kind === 'ligament' || kind === 'tendon') {
        const isPack = packs.has(name)
        const isContrast =
          contrast.has(name) ||
          name === 'calcaneal_l' ||
          name === 'atfl_l' ||
          name === 'cfl_l' ||
          name === 'ptfl_l' ||
          name === 'deltoid_l' ||
          name === 'aitfl_l' ||
          name === 'pitfl_l' ||
          name === 'trans_tibfib_l'
        mesh.visible = (isPack || isContrast) && this.ankleLigamentsVisible
        if (!mesh.visible) continue
        if (!isPack) {
          mat.color.setHex(LIGAMENT_DIM.color)
          mat.emissive.setHex(LIGAMENT_DIM.emissive)
          mat.emissiveIntensity = LIGAMENT_DIM.emissiveIntensity
          mat.opacity = name.endsWith('_l') ? 0.28 : 0.48
          mat.transparent = true
          mat.depthWrite = false
          mat.roughness = 0.42
          mat.metalness = 0.02
          mat.side = THREE.DoubleSide
          mesh.renderOrder = 11
          mat.needsUpdate = true
          continue
        }
        if (name.endsWith('_l')) {
          paintRibbon(mat, mesh, false, 0.34)
          continue
        }
        if (name.startsWith('dorsal_tmt_')) paintRibbon(mat, mesh, hotDorsal, hotInterval ? 0.38 : 0.72)
        else if (name.startsWith('plantar_tmt_')) paintRibbon(mat, mesh, hotPlantar, 0.62)
        else paintRibbon(mat, mesh, hotInterval, hotInterval ? 0.92 : 0.58)
        continue
      }
      mesh.visible = true
      const rightFoot = name.endsWith('_r') && (midfoot.has(name) || name.startsWith('metatarsal') || name.startsWith('phal_foot_') || name === 'talus_r' || name === 'calcaneus_r' || name === 'navicular_r')
      if (midfoot.has(name) || rightFoot) {
        this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
        mesh.renderOrder = 2
      } else if (name.endsWith('_l') && (name.startsWith('cuneiform_') || name.startsWith('metatarsal') || name.startsWith('cuboid') || name === 'talus_l' || name === 'calcaneus_l')) {
        this.applyPalette(mat, VIEW_BONE, { transparent: true, depthWrite: false })
        mat.opacity = 0.22
        mesh.renderOrder = 1
      } else {
        this.applyPalette(mat, BONE_CONTEXT_FADE, { transparent: true, depthWrite: false })
        mat.opacity = 0.07
        mesh.renderOrder = 0
      }
    }
  }

  /**
   * Posterior heel. The tendon is the gold cord. Calf muscles stay visible.
   * Region bands are not painted. The tendon geometry is not moved.
   */
  private paintAchillesLook(): void {
    const hot = new Set<string>(achillesHotMeshes(this.achillesLight))
    const calf = new Set<string>(ACHILLES_CALF_MESHES)
    const tendons = new Set<string>(ACHILLES_TENDON_MESHES)
    const ligaments = new Set<string>(ACHILLES_CONTRAST_LIGAMENTS)
    const context = new Set<string>(ACHILLES_CONTEXT_BONES)
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name) ?? 'bone'
      if (kind === 'cartilage' || kind === 'origin' || name === 'diaphragm') {
        mesh.visible = false
        continue
      }
      if (kind === 'muscle') {
        const shown = calf.has(name)
        mesh.visible = shown
        if (!shown) continue
        const right = name.endsWith('_r')
        if (hot.has(name)) {
          this.applyPalette(mat, MUSCLE_TARGET, { transparent: false, depthWrite: true })
          mesh.renderOrder = 8
        } else {
          this.applyPalette(mat, VIEW_MUSCLE, { transparent: true, depthWrite: right })
          mat.opacity = right ? 0.62 : 0.28
          mat.emissive.setHex(0x000000)
          mat.emissiveIntensity = 0
          mesh.renderOrder = 4
        }
        mat.needsUpdate = true
        continue
      }
      if (kind === 'tendon') {
        const shown = tendons.has(name)
        mesh.visible = shown
        if (!shown) continue
        const isHot = hot.has(name)
        this.applyPalette(mat, isHot ? VIEW_TISSUE_SELECTED : VIEW_TISSUE, {
          transparent: !isHot,
          depthWrite: true,
        })
        if (!isHot) mat.opacity = 0.4
        mat.polygonOffset = true
        mat.polygonOffsetFactor = -2
        mat.polygonOffsetUnits = -2
        mesh.renderOrder = 16
        mat.needsUpdate = true
        continue
      }
      if (kind === 'ligament' || kind === 'fascia') {
        const shown = ligaments.has(name)
        mesh.visible = shown
        if (!shown) continue
        mat.color.setHex(LIGAMENT_DIM.color)
        mat.emissive.setHex(LIGAMENT_DIM.emissive)
        mat.emissiveIntensity = LIGAMENT_DIM.emissiveIntensity
        mat.opacity = 0.45
        mat.transparent = true
        mat.depthWrite = false
        mat.roughness = 0.42
        mat.metalness = 0.02
        mat.side = THREE.DoubleSide
        mesh.renderOrder = 12
        mat.needsUpdate = true
        continue
      }
      mesh.visible = true
      if (context.has(name)) {
        this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
        mesh.renderOrder = 2
      } else {
        this.applyPalette(mat, BONE_CONTEXT_FADE, { transparent: true, depthWrite: false })
        mat.opacity = 0.07
        mesh.renderOrder = 0
      }
    }
  }

  private ankleLabelState(): { atfl: boolean; cfl: boolean } {
    const show = ankleLigamentLabelsVisible(this.ankleLigamentsVisible, this.ankleLabelsWanted)
    const visible = (name: string) => {
      if (!show) return false
      const el = this.ankleLabelGroup.getObjectByName(`label-${name}`)
      return !!(el && el.visible)
    }
    return { atfl: visible('atfl_r'), cfl: visible('cfl_r') }
  }

  private clearAnkleLabels(): void {
    const remove: CSS2DObject[] = []
    this.ankleLabelGroup.traverse((o) => {
      if (o instanceof CSS2DObject) remove.push(o)
    })
    for (const o of remove) {
      o.parent?.remove(o)
      o.element.remove()
    }
    while (this.ankleLabelGroup.children.length > 0) {
      this.ankleLabelGroup.remove(this.ankleLabelGroup.children[0]!)
    }
  }

  private syncAnkleLabels(): void {
    const show = this.ankleCase && ankleLigamentLabelsVisible(this.ankleLigamentsVisible, this.ankleLabelsWanted)
    if (!show) {
      this.clearAnkleLabels()
      return
    }
    if (this.ankleLabelGroup.children.length === 0) this.placeAnkleLabels()
    this.ankleLabelGroup.visible = true
    for (const child of this.ankleLabelGroup.children) child.visible = true
  }

  private placeAnkleLabels(): void {
    this.clearAnkleLabels()
    this.body.updateMatrixWorld(true)
    for (const name of ['atfl_r', 'cfl_r'] as const) {
      const mesh = this.meshByName.get(name)
      const text = ligamentLabel(name)
      if (!mesh || !text) continue
      mesh.updateWorldMatrix(true, false)
      const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())
      // Sit the tag just off the band: further lateral (−X on the right ankle),
      // ATFL a little anterior/cranial, CFL a little plantar/posterior.
      if (name === 'atfl_r') center.set(center.x - 0.028, center.y + 0.018, center.z + 0.022)
      else center.set(center.x - 0.028, center.y - 0.022, center.z - 0.012)
      const el = document.createElement('div')
      el.className = `view-pin view-pin--ligament view-pin--${text.toLowerCase()}`
      el.textContent = text
      el.style.pointerEvents = 'none'
      const tag = new CSS2DObject(el)
      tag.name = `label-${name}`
      tag.position.copy(center)
      this.ankleLabelGroup.add(tag)
    }
  }

  async enterStudyCase(): Promise<void> {
    this.studyCase = true
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    await this.ensureMusclesLoaded()
    if (!this.studyCase || this.disposed) return
    this.applyStudyLook()
  }

  exitStudyCase(): void {
    if (!this.studyCase && this.studyPivots.length === 0 && !this.specialTest) return
    this.specialTest = null
    this.specialMotion = null
    this.clearStudyPivots()
    this.studyCase = false
    this.studyCue = 'none'
    this.studyHighlight = new Set()
    this.studyQuiet = new Set()
    this.studyHide = new Set()
    this.studyContext = new Set()
    this.targetIds = new Set()
    this.framedBox = null
    this.framedExtents = null
    this.cancelViewFrame()
    if (!this.viewMode) {
      this.controls.enablePan = false
      this.controls.minDistance = DEFAULT_MIN_DISTANCE
    }
    this.applySubjectVisibility()
  }

  isStudyCase(): boolean {
    return this.studyCase
  }

  /** Highlight packed meshes, seat them on the cue, and frame rest plus peak. */
  setStudyFocus(focus: StudyFocus): void {
    if (!this.studyCase) return
    this.clearStudyPivots()
    this.studyHighlight = new Set(focus.highlight)
    this.studyQuiet = new Set(focus.quiet ?? [])
    this.studyHide = new Set(focus.hide)
    this.studyContext = new Set(focus.context)
    this.studyCue = focus.cue
    this.studyMotionU = 0
    this.buildStudyPivots(focus.cue)
    this.applyStudyLook()
    this.bindStudyMuscles()
    this.frameStudyEnvelope(focus)
  }

  /** Play the current cue from its start pose to the end pose and hold it. */
  replayStudyCue(): void {
    if (!this.studyCase || this.studyCue === 'none') return
    this.studyMotionU = 0
    this.studyMotion = { t: 0, duration: 2.5, playing: true, cue: this.studyCue }
    this.applyStudyPose(limbPoseAt(this.studyCue, 0))
    this.applyStudyLook()
  }

  /** Hold a cue without playing. `u` is 0 at the start and 1 at the end. */
  holdStudyCue(u: number): void {
    if (!this.studyCase) return
    this.studyMotion = null
    this.studyMotionU = u
    this.applyStudyPose(limbPoseAt(this.studyCue, u))
    this.applyStudyLook()
  }


  /** Enter the special-test stage: muscles, ligaments, tendons and fascia loaded. */
  async enterSpecialTests(): Promise<void> {
    this.studyCase = true
    this.spinning = false
    this.spin.rotation.y = 0
    this.viewMode = false
    this.targetIds = new Set()
    this.controls.enablePan = true
    this.controls.screenSpacePanning = true
    this.controls.minDistance = VIEW_MIN_DISTANCE
    await Promise.all([this.ensureMusclesLoaded(), this.ensureTissueLoaded()])
  }

  isSpecialTest(): boolean {
    return this.specialTest !== null
  }

  /** Pose the existing right-side meshes for one special test and frame it. */
  setSpecialTest(test: SpecialTest, view: SpecialViewMode, softTissue: boolean): void {
    if (!this.studyCase) return
    this.clearStudyPivots()
    this.specialMotion = null
    this.specialTest = test
    this.specialView = view
    this.specialSoftTissue = softTissue
    this.studyCue = 'none'
    this.studyHighlight = new Set(test.highlight)
    this.studyQuiet = new Set()
    this.studyHide = new Set()
    this.studyContext = new Set(test.context)
    this.buildSpecialPivots(test)
    if (test.id === 'silfverskiold') {
      // The Silfverskiold start pose is no longer the model rest pose, so bind
      // the tendon (and record pivot rest) on the untouched rest pose first.
      // Otherwise later steps deform the tendon from the rotated start.
      this.applySpecialLook()
      this.bindStudyMuscles()
      this.bindSpecialTendon(test)
      this.applySpecialPose(0)
    } else {
      this.applySpecialPose(0)
      this.applySpecialLook()
      this.bindStudyMuscles()
      this.bindSpecialTendon(test)
    }
    this.frameSpecial()
    this.applySpecialPose(0)
  }

  /**
   * Silfverskiöld: the Achilles tendon is one rigid mesh. Parented to the foot
   * it swung off the calf whenever the foot dorsiflexed. Bind its lower end to
   * the heel (foot pivot) and its upper part to the shank, blending between,
   * so it stays on the heel and along the back of the leg.
   */
  private bindSpecialTendon(test: SpecialTest): void {
    if (test.id !== 'silfverskiold' || this.studyPivots.length < 2) return
    const mesh = this.meshByName.get('calcaneal_r')
    if (!mesh) return
    const pos = mesh.geometry.getAttribute('position')
    if (!pos || pos.count < 3) return
    mesh.updateWorldMatrix(true, false)
    const count = pos.count
    const restWorld = new Float32Array(count * 3)
    const pivotA = new Int16Array(count)
    const pivotB = new Int16Array(count)
    const blend = new Float32Array(count)
    const ys = new Float32Array(count)
    const v = new THREE.Vector3()
    let minY = Infinity
    let maxY = -Infinity
    for (let i = 0; i < count; i += 1) {
      v.fromBufferAttribute(pos, i)
      mesh.localToWorld(v)
      restWorld[i * 3] = v.x
      restWorld[i * 3 + 1] = v.y
      restWorld[i * 3 + 2] = v.z
      ys[i] = v.y
      minY = Math.min(minY, v.y)
      maxY = Math.max(maxY, v.y)
    }
    const span = Math.max(maxY - minY, 1e-4)
    for (let i = 0; i < count; i += 1) {
      const h = ((ys[i] ?? minY) - minY) / span
      // Foot pivot is 1, shank pivot is 0.
      pivotA[i] = 1
      pivotB[i] = 0
      blend[i] = h <= 0.12 ? 0 : h >= 0.42 ? 1 : (h - 0.12) / 0.3
    }
    const original = mesh.geometry
    const clone = original.clone()
    mesh.geometry = clone
    this.studySkins.push({ mesh, original, clone, restWorld, pivotA, pivotB, t: blend })
  }

  /** Change close / isolate / only-bone / full and soft-tissue visibility. */
  setSpecialView(view: SpecialViewMode, softTissue: boolean): void {
    if (!this.specialTest) return
    this.specialView = view
    this.specialSoftTissue = softTissue
    this.applySpecialLook()
    this.frameSpecial()
  }

  /** Play the procedure from setup to release (about 4 seconds). */
  replaySpecialTest(): void {
    if (!this.specialTest) return
    this.specialU = 0
    this.specialMotion = { t: 0, duration: 4, playing: true }
    this.applySpecialPose(0)
  }

  /** Hold the procedure at unit time u. Used by QA screenshots. */
  holdSpecialTest(u: number): void {
    if (!this.specialTest) return
    this.specialMotion = null
    this.applySpecialPose(u)
  }

  getSpecialReport(): {
    active: boolean
    testId: string | null
    view: SpecialViewMode
    softTissue: boolean
    playing: boolean
    u: number
    caption: string
    highlighted: string[]
    visibleHighlight: string[]
    camera: { x: number; y: number; z: number }
    target: { x: number; y: number; z: number }
  } {
    const round = (v: THREE.Vector3) => ({
      x: +v.x.toFixed(4),
      y: +v.y.toFixed(4),
      z: +v.z.toFixed(4),
    })
    return {
      active: this.specialTest !== null,
      testId: this.specialTest?.id ?? null,
      view: this.specialView,
      softTissue: this.specialSoftTissue,
      playing: Boolean(this.specialMotion?.playing),
      u: +this.specialU.toFixed(4),
      caption: this.specialCaption,
      highlighted: [...(this.specialTest?.highlight ?? [])],
      visibleHighlight: (this.specialTest?.highlight ?? []).filter(
        (name) => this.meshByName.get(name)?.visible,
      ),
      camera: round(this.camera.position),
      target: round(this.controls.target),
    }
  }

  private buildSpecialPivots(test: SpecialTest): void {
    const built: THREE.Group[] = []
    for (const spec of test.pivots) {
      const world = this.anchorPoint(spec.anchor, spec.end, spec.midline ?? 0)
      const pivot = new THREE.Group()
      pivot.name = `special-pivot-${built.length}`
      pivot.rotation.order = 'XYZ'
      pivot.userData.seatBones = spec.meshes
      const parent =
        spec.parent !== undefined && built[spec.parent] ? built[spec.parent]! : this.spin
      parent.add(pivot)
      parent.updateMatrixWorld(true)
      if (world) pivot.position.copy(parent.worldToLocal(world.clone()))
      pivot.userData.restPosition = pivot.position.clone()
      pivot.updateMatrixWorld(true)
      for (const name of spec.meshes) {
        const mesh = this.meshByName.get(name)
        const meshParent = mesh?.parent
        if (!mesh || !meshParent || meshParent === pivot) continue
        this.studyHomes.push({ mesh, parent: meshParent })
        pivot.attach(mesh)
      }
      this.studyPivots.push(pivot)
      built.push(pivot)
    }
  }

  private applySpecialPose(u: number): void {
    const test = this.specialTest
    if (!test) return
    this.specialU = u
    const { pose, caption } = specialPoseAt(test, u)
    pose.forEach((t, i) => {
      const pivot = this.studyPivots[i]
      if (!pivot) return
      pivot.rotation.set(t.rot[0], t.rot[1], t.rot[2])
      const rest = pivot.userData.restPosition as THREE.Vector3 | undefined
      if (rest) {
        // Move is in body axes; the pivot parent carries the upright pose,
        // so convert through the parent's world rotation only.
        const parent = pivot.parent
        const offset = new THREE.Vector3(t.move[0], t.move[1], t.move[2])
        if (parent) {
          parent.updateMatrixWorld(true)
          const q = new THREE.Quaternion()
          parent.getWorldQuaternion(q)
          offset.applyQuaternion(q.invert())
        }
        pivot.position.copy(rest).add(offset)
      }
    })
    this.deformStudyMuscles()
    if (caption !== this.specialCaption) {
      this.specialCaption = caption
      this.onSpecialCaption?.(caption)
    }
  }

  private tickSpecialMotion(dt: number): void {
    const motion = this.specialMotion
    if (!motion?.playing || !this.specialTest) return
    motion.t += dt
    const u = Math.min(1, motion.t / motion.duration)
    this.applySpecialPose(u)
    if (u >= 1) motion.playing = false
  }

  private frameSpecial(): void {
    const test = this.specialTest
    if (!test) return
    if (this.specialView === 'full') {
      this.holdUserOrbit = false
      this.spinning = false
      this.spin.rotation.y = 0
      this.studyFrameLocked = false
      this.frameFullBody()
      return
    }
    // Close view centres on the target structure with a fixed half-extent,
    // sampled across the procedure so the moving target stays in frame.
    // (Framing the whole frame list pulled patellar grind / Ober / Thompson
    // back to a small whole leg.)
    const focusName = test.focus ?? test.highlight[0] ?? 'patella_r'
    const half = test.focusHalf ?? 0.16
    const box = new THREE.Box3()
    for (const key of test.keys) {
      this.applySpecialPose(key.u)
      if (test.frameParts) {
        for (const name of test.frameParts) {
          const part = this.meshByName.get(name)
          if (!part) continue
          part.updateWorldMatrix(true, false)
          box.expandByObject(part)
        }
        continue
      }
      const mesh = this.meshByName.get(focusName)
      if (!mesh) continue
      mesh.updateWorldMatrix(true, false)
      const centre = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())
      box.union(
        new THREE.Box3(centre.clone().addScalar(-half), centre.clone().addScalar(half)),
      )
    }
    if (test.frameParts && !box.isEmpty()) {
      const size = box.getSize(new THREE.Vector3())
      box.expandByScalar(Math.max(0.02, Math.max(size.x, size.y, size.z) * 0.08))
    }
    this.applySpecialPose(this.specialU)
    if (box.isEmpty()) return
    this.frameLockedBox(box, test.view)
  }

  /**
   * Close: target lit, context bones solid, surroundings faded.
   * Isolate: target and its bones only. Only bone: bones, no soft tissue.
   * Full: whole body, target lit. Soft tissue toggles muscle/tissue context
   * in close and full views. Attachment films and landmark discs stay hidden
   * here; the View controls that govern them are unchanged.
   */
  private applySpecialLook(): void {
    const test = this.specialTest
    if (!test) return
    const highlight = new Set(test.highlight)
    const context = new Set(test.context)
    const view = this.specialView
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name) ?? 'bone'
      if (kind === 'origin' || name === 'diaphragm') {
        mesh.visible = false
        continue
      }
      if (highlight.has(name)) {
        mesh.visible = view !== 'only-bone' || kind === 'bone'
        const pal =
          kind === 'muscle'
            ? MUSCLE_TARGET
            : kind === 'cartilage'
              ? VIEW_CARTILAGE_SELECTED
              : isTissueKind(kind)
                ? VIEW_TISSUE_SELECTED
                : VIEW_BONE_SELECTED
        this.applyPalette(mat, pal, { transparent: false, depthWrite: true })
        mesh.renderOrder = 10
        continue
      }
      if (kind === 'bone') {
        if (test.hideLeft && view === 'close' && name.endsWith('_l')) {
          mesh.visible = false
          continue
        }
        if (context.has(name) || view === 'full') {
          mesh.visible = true
          this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
          mesh.renderOrder = 2
        } else if (view === 'isolate' || view === 'only-bone') {
          mesh.visible = false
        } else {
          mesh.visible = true
          this.applyPalette(mat, BONE_CONTEXT_FADE, { transparent: true, depthWrite: false })
          mat.opacity = 0.07
          mesh.renderOrder = 0
        }
        continue
      }
      // Surrounding soft tissue: muscles, ligaments, tendons, fascia, cartilage.
      // Close view: right-side soft tissue only, faint, so the other leg and
      // the tan ligament/fascia mass cannot cover the target (windlass).
      const rightSide = name.endsWith('_r') || /_r\d+$/.test(name)
      const showSoft =
        this.specialSoftTissue &&
        (view === 'full' || (view === 'close' && rightSide))
      mesh.visible = showSoft
      if (!showSoft) continue
      if (kind === 'muscle') {
        this.applyPalette(mat, MUSCLE_CONTEXT_FADE, { transparent: true, depthWrite: false })
        mat.opacity = view === 'full' ? 0.25 : 0.1
        mesh.renderOrder = 2
      } else if (kind === 'cartilage') {
        this.applyPalette(mat, VIEW_CARTILAGE, { transparent: true, depthWrite: false })
        mat.opacity = view === 'full' ? 0.6 : 0.35
        mesh.renderOrder = 4
      } else {
        this.applyPalette(mat, VIEW_TISSUE, { transparent: true, depthWrite: false })
        mat.opacity = view === 'full' ? 0.4 : 0.22
        mesh.renderOrder = 6
      }
    }
  }

  pickStudy(clientX: number, clientY: number): { hit: string; meshName: string } | null {
    if (!this.studyCase) return null
    const rect = this.mainCanvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const targets: THREE.Object3D[] = []
    for (const mesh of this.meshByName.values()) {
      if (mesh.visible) targets.push(mesh)
    }
    const hits = this.raycaster.intersectObjects(targets, false)
    let firstSolid: { hit: string; meshName: string; distance: number } | null = null
    let firstHighlight: { hit: string; meshName: string; distance: number } | null = null
    for (const hit of hits) {
      const obj = hit.object
      if (!(obj instanceof THREE.Mesh) || !obj.name) continue
      const kind = this.kindByName.get(obj.name) ?? 'bone'
      if (kind !== 'muscle' && kind !== 'bone') continue
      const picked = { hit: classifyStudyMesh(obj.name, kind), meshName: obj.name, distance: hit.distance }
      const mat = this.materials.get(obj.name)
      const ghost = kind === 'muscle' && !!mat && mat.opacity < 0.4 && !this.studyHighlight.has(obj.name)
      if (this.studyHighlight.has(obj.name) && !firstHighlight) firstHighlight = picked
      if (!ghost && !firstSolid) firstSolid = picked
      if (firstSolid && firstHighlight) break
    }
    // A ghost in front of the lit muscle should not steal the tap.
    if (firstHighlight && (!firstSolid || firstHighlight.distance <= firstSolid.distance + 0.035)) {
      return { hit: firstHighlight.hit, meshName: firstHighlight.meshName }
    }
    return firstSolid ? { hit: firstSolid.hit, meshName: firstSolid.meshName } : null
  }

  getStudyReport(): {
    active: boolean
    spinning: boolean
    yaw: number
    cue: LimbCue
    playing: boolean
    motionU: number
    seated: { skins: number; rides: number }
    pose: { primary: number; knee: number }
    highlighted: string[]
    quiet: string[]
    camera: { x: number; y: number; z: number }
    target: { x: number; y: number; z: number }
    pan: boolean
    viewId: string
    points: Record<string, { x: number; y: number; z: number } | null>
    screen: Record<string, { x: number; y: number; inFrame: boolean } | null>
    picks: Record<string, string | null>
  } {
    const round = (v: THREE.Vector3) => ({
      x: +v.x.toFixed(4),
      y: +v.y.toFixed(4),
      z: +v.z.toFixed(4),
    })
    const names = [
      'femur_r',
      'tibia_r',
      'talus_r',
      'calcaneus_r',
      'metatarsal1_r',
      'phal_foot_dist_1_r',
      'humerus_r',
      'radius_r',
      'metacarpal3_r',
      'phal_hand_dist_middle_r',
      ...this.studyHighlight,
      ...this.studyQuiet,
    ]
    const points: Record<string, { x: number; y: number; z: number } | null> = {}
    const screen: Record<string, { x: number; y: number; inFrame: boolean } | null> = {}
    const canvasRect = this.mainCanvas.getBoundingClientRect()
    for (const name of names) {
      const mesh = this.meshByName.get(name)
      if (!mesh) {
        points[name] = null
        screen[name] = null
        continue
      }
      mesh.updateWorldMatrix(true, false)
      const box = new THREE.Box3().setFromObject(mesh)
      if (box.isEmpty()) {
        points[name] = null
        screen[name] = null
        continue
      }
      const center = box.getCenter(new THREE.Vector3())
      points[name] = round(center)
      const ndc = center.clone().project(this.camera)
      const x = canvasRect.left + (ndc.x * 0.5 + 0.5) * canvasRect.width
      const y = canvasRect.top + (-ndc.y * 0.5 + 0.5) * canvasRect.height
      const inFrame =
        ndc.z > -1 &&
        ndc.z < 1 &&
        x >= canvasRect.left + 2 &&
        y >= canvasRect.top + 2 &&
        x <= canvasRect.right - 2 &&
        y <= canvasRect.bottom - 2
      screen[name] = { x: +x.toFixed(1), y: +y.toFixed(1), inFrame }
    }
    const picks: Record<string, string | null> = {}
    const canvas = this.mainCanvas.getBoundingClientRect()
    for (const name of this.studyHighlight) {
      const mesh = this.meshByName.get(name)
      if (!mesh || canvas.width <= 0) {
        picks[name] = null
        continue
      }
      mesh.updateWorldMatrix(true, false)
      const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3())
      center.project(this.camera)
      if (center.z > 1) {
        picks[name] = null
        continue
      }
      const sx = canvas.left + (center.x * 0.5 + 0.5) * canvas.width
      const sy = canvas.top + (-center.y * 0.5 + 0.5) * canvas.height
      picks[name] = this.pickStudy(sx, sy)?.hit ?? null
    }
    return {
      active: this.studyCase,
      spinning: this.spinning,
      yaw: +this.spin.rotation.y.toFixed(4),
      cue: this.studyCue,
      playing: Boolean(this.studyMotion?.playing),
      motionU: +this.studyMotionU.toFixed(4),
      seated: { ...this.studySeatCount },
      pose: { primary: +this.studyPose.primary.toFixed(4), knee: +this.studyPose.knee.toFixed(4) },
      highlighted: [...this.studyHighlight].sort(),
      quiet: [...this.studyQuiet].sort(),
      camera: round(this.camera.position),
      target: round(this.controls.target),
      pan: this.controls.enablePan,
      viewId: this.lastViewId,
      points,
      screen,
      picks,
    }
  }

  private frameStudy(names: readonly string[], view: StudyFocus['view']): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const token = ++this.frameToken
    this.framePending = true
    const present = names.filter((name) => this.meshByName.has(name))
    this.frameWhenReady(present, view, token, 0, 'quiz')
  }

  private anchorPoint(name: string, end: PivotEnd, midline: number): THREE.Vector3 | null {
    const mesh = this.meshByName.get(name)
    if (!mesh) return null
    mesh.updateWorldMatrix(true, false)
    const box = new THREE.Box3().setFromObject(mesh)
    if (box.isEmpty()) return null
    const size = box.getSize(new THREE.Vector3())
    const point = box.getCenter(new THREE.Vector3())
    if (end === 'proximal') point.y = box.max.y - size.y * 0.06
    if (end === 'distal') point.y = box.min.y + size.y * 0.06
    point.x += size.x * midline
    return point
  }

  private buildStudyPivots(cue: LimbCue): void {
    let primary: THREE.Group | null = null
    for (const spec of pivotsFor(cue)) {
      const world = this.anchorPoint(spec.anchor, spec.end, spec.midline)
      if (!world) continue
      const pivot = new THREE.Group()
      pivot.name = `study-pivot-${spec.id}`
      pivot.rotation.order = 'XYZ'
      pivot.userData.seatBones = spec.bones
      const parent = spec.parent === 'primary' && primary ? primary : this.spin
      parent.add(pivot)
      parent.updateMatrixWorld(true)
      pivot.position.copy(parent.worldToLocal(world.clone()))
      pivot.updateMatrixWorld(true)
      for (const bone of spec.bones) {
        const mesh = this.meshByName.get(bone)
        const meshParent = mesh?.parent
        if (!mesh || !meshParent || meshParent === pivot) continue
        this.studyHomes.push({ mesh, parent: meshParent })
        pivot.attach(mesh)
      }
      this.studyPivots.push(pivot)
      if (spec.id === 'primary') primary = pivot
    }
  }

  private clearStudyPivots(): void {
    this.studyMotion = null
    this.studyMotionU = 0
    for (const pivot of this.studyPivots) {
      pivot.rotation.set(0, 0, 0)
      const rest = pivot.userData.restPosition as THREE.Vector3 | undefined
      if (rest) pivot.position.copy(rest)
    }
    for (const pivot of this.studyPivots) pivot.updateMatrixWorld(true)
    this.clearStudySkins()
    // A mesh claimed by two pivots (foot bones in the shank and foot pivots)
    // records two homes; only the first is its real parent. Restoring every
    // record left meshes parented to a removed pivot — the detached foot.
    const restored = new Set<THREE.Mesh>()
    for (const home of this.studyHomes) {
      if (restored.has(home.mesh)) continue
      restored.add(home.mesh)
      home.parent.attach(home.mesh)
    }
    this.studyHomes = []
    for (const pivot of this.studyPivots) pivot.removeFromParent()
    this.studyPivots = []
    this.studyPivotRestInv = []
    this.studyPose = limbPoseAt(this.studyCue, 0)
    this.studyFrameLocked = false
  }

  private applyStudyPose(pose: LimbPose): void {
    this.studyPose = pose
    const primary = this.studyPivots[0]
    const knee = this.studyPivots[1]
    if (primary) {
      if (pose.axis === 'z') primary.rotation.set(0, 0, pose.primary)
      else primary.rotation.set(pose.primary, 0, 0)
    }
    if (knee) knee.rotation.set(pose.knee, 0, 0)
    this.deformStudyMuscles()
  }

  private tickStudyMotion(dt: number): void {
    const motion = this.studyMotion
    if (!motion?.playing || !this.studyCase) return
    motion.t += dt
    const u = Math.min(1, motion.t / motion.duration)
    this.studyMotionU = u
    this.applyStudyPose(limbPoseAt(motion.cue, u))
    if (u >= 1) motion.playing = false
  }

  private pivotIndexForBone(name: string): number {
    for (let i = 0; i < this.studyPivots.length; i += 1) {
      const bones = this.studyPivots[i]?.userData.seatBones as readonly string[] | undefined
      if (bones?.includes(name)) return i
    }
    return -1
  }

  private seatBoxFrom(box: THREE.Box3, pivot: number): SeatBox {
    return {
      pivot,
      minX: box.min.x,
      minY: box.min.y,
      minZ: box.min.z,
      maxX: box.max.x,
      maxY: box.max.y,
      maxZ: box.max.z,
    }
  }

  /** Seat visible muscles on the bones they already touch. Highlights may bend; other limb muscles ride the segment their centre sits on. */
  private bindStudyMuscles(): void {
    this.clearStudySkins()
    this.studySeatCount = { skins: 0, rides: 0 }
    if ((this.studyCue === 'none' && !this.specialTest) || this.studyPivots.length === 0) return
    const moving = new Set<string>()
    for (const pivot of this.studyPivots) {
      const bones = pivot.userData.seatBones as readonly string[] | undefined
      if (bones) for (const name of bones) moving.add(name)
    }
    const boneBoxes: SeatBox[] = []
    const movingUnion = new THREE.Box3()
    for (const [name, mesh] of this.meshByName) {
      if ((this.kindByName.get(name) ?? 'bone') !== 'bone') continue
      mesh.updateWorldMatrix(true, false)
      const box = new THREE.Box3().setFromObject(mesh)
      if (box.isEmpty()) continue
      boneBoxes.push(this.seatBoxFrom(box, this.pivotIndexForBone(name)))
      if (moving.has(name)) movingUnion.union(box)
    }
    if (movingUnion.isEmpty() || boneBoxes.length === 0) return
    movingUnion.expandByScalar(0.12)
    for (const [name, mesh] of this.meshByName) {
      if ((this.kindByName.get(name) ?? '') !== 'muscle') continue
      const highlighted = this.studyHighlight.has(name)
      // Special tests: highlighted muscles stay put. Skinning them to the
      // pivots dragged the gastrocnemius across the shin in Silfverskiöld.
      if (highlighted && this.specialTest) continue
      if (!highlighted && !mesh.visible) continue
      mesh.updateWorldMatrix(true, false)
      const box = new THREE.Box3().setFromObject(mesh)
      if (box.isEmpty() || !movingUnion.intersectsBox(box)) continue
      if (highlighted) this.seatHighlight(mesh, boneBoxes)
      else this.seatGhost(mesh, box, boneBoxes)
    }
    for (const pivot of this.studyPivots) pivot.updateMatrixWorld(true)
    this.studyPivotRestInv = this.studyPivots.map((pivot) => new THREE.Matrix4().copy(pivot.matrixWorld).invert())
  }

  private attachToPivot(mesh: THREE.Mesh, pivotIndex: number): void {
    const pivot = this.studyPivots[pivotIndex]
    const parent = mesh.parent
    if (!pivot || !parent || parent === pivot) return
    this.studyHomes.push({ mesh, parent })
    pivot.attach(mesh)
    this.studySeatCount.rides += 1
  }

  private seatGhost(mesh: THREE.Mesh, box: THREE.Box3, bones: readonly SeatBox[]): void {
    const center = box.getCenter(new THREE.Vector3())
    const inf = seatInfluence(bones, center.x, center.y, center.z)
    if (inf.pivotA < 0 || inf.t > 0.2) return
    let near = Infinity
    for (const bone of bones) {
      if (bone.pivot !== inf.pivotA) continue
      near = Math.min(near, boxDistance(bone, center.x, center.y, center.z))
    }
    if (near > 0.08) return
    this.attachToPivot(mesh, inf.pivotA)
  }

  private seatHighlight(mesh: THREE.Mesh, bones: readonly SeatBox[]): void {
    const pos = mesh.geometry.getAttribute('position')
    if (!pos || pos.count < 3) return
    const count = pos.count
    const pivotA = new Int16Array(count)
    const pivotB = new Int16Array(count)
    const blend = new Float32Array(count)
    const restWorld = new Float32Array(count * 3)
    const v = new THREE.Vector3()
    mesh.updateWorldMatrix(true, false)
    let mixed = false
    let follow = -2
    for (let i = 0; i < count; i += 1) {
      v.fromBufferAttribute(pos, i)
      mesh.localToWorld(v)
      const inf = seatInfluence(bones, v.x, v.y, v.z)
      pivotA[i] = inf.pivotA
      pivotB[i] = inf.pivotB
      blend[i] = inf.t
      const o = i * 3
      restWorld[o] = v.x
      restWorld[o + 1] = v.y
      restWorld[o + 2] = v.z
      if (inf.t > 0.12 || (follow !== -2 && follow !== inf.pivotA)) mixed = true
      else if (follow === -2) follow = inf.pivotA
    }
    if (!mixed) {
      if (follow >= 0) this.attachToPivot(mesh, follow)
      return
    }
    const original = mesh.geometry
    const clone = original.clone()
    mesh.geometry = clone
    this.studySkins.push({
      mesh,
      original,
      clone,
      restWorld,
      pivotA,
      pivotB,
      t: blend,
    })
    this.studySeatCount.skins += 1
  }

  private clearStudySkins(): void {
    for (const skin of this.studySkins) {
      if (skin.mesh.geometry === skin.clone) skin.mesh.geometry = skin.original
      skin.clone.dispose()
    }
    this.studySkins = []
  }

  private deformStudyMuscles(): void {
    if (this.studySkins.length === 0 || this.studyPivotRestInv.length !== this.studyPivots.length) return
    const deltas = this.studyPivots.map((pivot, index) => {
      pivot.updateMatrixWorld(true)
      const restInv = this.studyPivotRestInv[index]
      return restInv ? new THREE.Matrix4().copy(pivot.matrixWorld).multiply(restInv) : new THREE.Matrix4()
    })
    const rest = new THREE.Vector3()
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const inv = new THREE.Matrix4()
    for (const skin of this.studySkins) {
      const pos = skin.mesh.geometry.getAttribute('position')
      if (!pos) continue
      skin.mesh.updateWorldMatrix(true, false)
      inv.copy(skin.mesh.matrixWorld).invert()
      for (let i = 0; i < pos.count; i += 1) {
        const o = i * 3
        rest.set(skin.restWorld[o] ?? 0, skin.restWorld[o + 1] ?? 0, skin.restWorld[o + 2] ?? 0)
        a.copy(rest)
        const pa = skin.pivotA[i] ?? -1
        const deltaA = pa >= 0 ? deltas[pa] : undefined
        if (deltaA) a.applyMatrix4(deltaA)
        const tb = skin.t[i] ?? 0
        if (tb > 0) {
          b.copy(rest)
          const pb = skin.pivotB[i] ?? -1
          const deltaB = pb >= 0 ? deltas[pb] : undefined
          if (deltaB) b.applyMatrix4(deltaB)
          a.lerp(b, tb)
        }
        a.applyMatrix4(inv)
        pos.setXYZ(i, a.x, a.y, a.z)
      }
      pos.needsUpdate = true
      skin.mesh.geometry.computeVertexNormals()
      skin.mesh.geometry.computeBoundingBox()
      skin.mesh.geometry.computeBoundingSphere()
    }
  }

  /** Fit the camera to the limb at both ends of the cue so the peak stays in frame. */
  private frameStudyEnvelope(focus: StudyFocus): void {
    this.holdUserOrbit = false
    this.spinning = false
    this.spin.rotation.y = 0
    const names = new Set<string>([
      ...focus.frame,
      ...focus.highlight,
      ...(focus.quiet ?? []),
      ...focus.context,
      ...pivotsFor(focus.cue).flatMap((spec) => spec.bones),
    ])
    const box = new THREE.Box3()
    const samples = focus.cue === 'none' ? [0] : [0, 1]
    for (const u of samples) {
      this.applyStudyPose(limbPoseAt(focus.cue, u))
      for (const name of names) {
        const mesh = this.meshByName.get(name)
        if (!mesh) continue
        mesh.updateWorldMatrix(true, false)
        box.expandByObject(mesh)
      }
    }
    this.studyMotionU = 0
    this.applyStudyPose(limbPoseAt(focus.cue, 0))
    if (box.isEmpty()) {
      this.frameStudy([...focus.frame], focus.view)
      return
    }
    const size = box.getSize(new THREE.Vector3())
    box.expandByScalar(Math.max(0.045, Math.max(size.x, size.y, size.z) * 0.06))
    this.frameLockedBox(box, focus.view)
  }

  private frameLockedBox(
    box: THREE.Box3,
    view: StudyFocus['view'],
    direction?: THREE.Vector3,
    up?: THREE.Vector3,
    contextHalf?: number,
  ): void {
    this.frameToken += 1
    this.framePending = false
    this.studyFrameLocked = true
    this.catalogView = view
    const center = box.getCenter(new THREE.Vector3())
    const side = sideFromBox(box.min.x, box.max.x)
    const toward = directionFor(view, side)
    const dir = direction ? direction.clone().normalize() : new THREE.Vector3(toward.x, toward.y, toward.z)
    this.occluderIds = new Set()
    this.lastViewId = view
    const dist = this.distanceForBox(box, dir, 0.78, contextHalf)
    const endPos = center.clone().addScaledVector(dir, dist)
    this.focusTarget.copy(center)
    this.focusDist = dist
    this.framedBox = box.clone()
    this.camera.up.copy(up ?? new THREE.Vector3(0, 1, 0))
    this.controls.minDistance = VIEW_MIN_DISTANCE
    this.startViewPose(center, endPos, 0.46, up)
  }

  private applyStudyLook(): void {
    const highlight = this.studyHighlight
    const quiet = this.studyQuiet
    const hide = this.studyHide
    const context = this.studyContext
    for (const [name, mat] of this.materials) {
      const mesh = this.meshByName.get(name)
      if (!mesh) continue
      const kind = this.kindByName.get(name) ?? 'bone'
      if (isTissueKind(kind) || kind === 'cartilage' || kind === 'origin' || name === 'diaphragm') {
        mesh.visible = false
        continue
      }
      if (kind === 'muscle') {
        if (hide.has(name) && !highlight.has(name) && !quiet.has(name)) {
          mesh.visible = false
          continue
        }
        mesh.visible = true
        if (highlight.has(name)) {
          this.applyPalette(mat, MUSCLE_TARGET, { transparent: false, depthWrite: true })
          mesh.renderOrder = 10
        } else if (quiet.has(name)) {
          this.applyPalette(mat, MUSCLE_QUIET, { transparent: true, depthWrite: false })
          mat.opacity = MUSCLE_QUIET.opacity
          mesh.renderOrder = 6
        } else {
          this.applyPalette(mat, MUSCLE_CONTEXT_FADE, { transparent: true, depthWrite: false })
          mat.opacity = 0.1
          mesh.renderOrder = 2
        }
        continue
      }
      mesh.visible = true
      if (context.has(name)) {
        this.applyPalette(mat, VIEW_BONE, { transparent: false, depthWrite: true })
        mesh.renderOrder = 2
      } else {
        this.applyPalette(mat, BONE_CONTEXT_FADE, { transparent: true, depthWrite: false })
        mat.opacity = 0.07
        mesh.renderOrder = 0
      }
    }
  }

  dispose(): void {
    this.disposed = true
    this.cancelViewFrame()
    window.removeEventListener('resize', this.resize)
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.mainCanvas.removeEventListener('webglcontextrestored', this.onContextRestored)
    this.clearViewMarkers()
    this.clearStudyPivots()
    this.clearAnkleLabels()
    this.ankleLabelGroup.removeFromParent()
    this.controls.dispose()
    this.renderer.dispose()
    this.labelRenderer.domElement.remove()
    for (const side of this.sideViews) side.renderer.dispose()
  }
}
