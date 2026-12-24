import './style.css'
import { assetUrl } from './assetUrl'
import {
  AXIAL_BONES,
  BONE_PARTS,
  BONE_REGIONS,
  FILTER_PRESETS,
  answersMatch,
  applyPreset,
  filterBones,
  filterCommonBones,
  shuffle,
  type AxialBone,
  type BonePart,
  type BoneRegion,
  type FilterPreset,
} from './data/axialBones'
import { type AnswerMatchMode } from './data/answerMatch'
import {
  acceptsTypedInput,
  choiceIsOfficial,
  fieldActionForArrival,
  gradeTypeChoice,
  orderTypeChoices,
  quizAnswerMode,
  type QuizAnswerMode,
} from './data/typeChoices'
import {
  MUSCLES,
  MUSCLE_REGIONS,
  filterCommonMuscles,
  filterMuscles,
  muscleAnswersMatch,
  muscleVisibleAtLayer,
  allViewMuscles,
  type Muscle,
  type MuscleRegion,
  type MuscleLayerFilter,
  type ViewOnlyMuscleRegion,
} from './data/muscles'
import { viewForBoneId, viewForMuscleId, viewForTissueId, type AnatomicalView } from './data/anatomicalViews'
import {
  HIP_ATTACHMENTS,
  attachmentMenuLabel,
  attachmentRegionLabel,
  attachmentRole,
  hipAttachmentById,
  hipAttachmentsForMuscle,
  matchAttachmentPrompt,
  promptMode,
  type AttachmentPrompt,
  type HipAttachment,
} from './data/hipAttachments'
import { CARTILAGE, type CartilageRegion } from './data/cartilage'
import { TISSUE, type TissueKind, type TissueRegion } from './data/tissue'
import { ligamentQuizById, ligamentQuizItems } from './data/ligamentQuiz'
import { BONE_LANDMARKS, type BoneLandmark } from './data/boneLandmarks'
import {
  SPECIAL_TESTS,
  SPECIAL_TEST_BY_ID,
  SPECIAL_VIEW_MODES,
  type SpecialTest,
  type SpecialViewMode,
} from './data/specialTests'
import { ThoraxScene, type FramingReport, type MaterialLook, type ViewSubjectFilter } from './scene/ThoraxScene'
import { ANKLE_INJURY_U } from './scene/anklePose'
import {
  ANKLE_LEARN,
  ANKLE_QUIZ,
  ankleTypeMatch,
  gradeAnkleTap,
  type AnkleQuizStep,
  type AnkleTypeStep,
} from './data/ankleSprain'
import {
  ACTION_LEARN,
  ACTION_QUIZ,
  actionTypeMatch,
  gradeActionTap,
  type ActionLearnCard,
  type ActionQuizStep,
  type ActionTypeStep,
  type StudyFocus,
} from './data/muscleActions'
import {
  HAMSTRING_LEARN,
  HAMSTRING_QUIZ,
  gradeHamstringTap,
  hamstringTypeMatch,
  type HamLearnCard,
  type HamQuizStep,
  type HamTypeStep,
} from './data/hamstringStrain'
import {
  HIGH_ANKLE_LEARN,
  HIGH_ANKLE_QUIZ,
  gradeHighAnkleTap,
  highAnkleTypeMatch,
  highAnkleTypeReject,
  type HighAnkleQuizStep,
  type HighAnkleTypeStep,
} from './data/highAnkleSprain'
import {
  ACHILLES_LEARN,
  ACHILLES_QUIZ,
  achillesTypeMatch,
  achillesTypeReject,
  gradeAchillesTap,
  type AchillesQuizStep,
  type AchillesTypeStep,
} from './data/achillesTendinopathy'
import {
  LISFRANC_LEARN,
  LISFRANC_QUIZ,
  LISFRANC_SOURCE_LEAD,
  LISFRANC_SOURCE_LINKS,
  LISFRANC_SOURCE_TAIL,
  gradeLisfrancTap,
  lisfrancTypeMatch,
  lisfrancTypeReject,
  type LisfrancLearnCard,
  type LisfrancQuizStep,
  type LisfrancTypeStep,
} from './data/lisfrancInjury'
import {
  PREVENTION_LEARN,
  PREVENTION_QUIZ,
  PREVENTION_SOURCES,
  preventionTypeMatch,
  preventionTypeReject,
  type PreventionLearnCard,
  type PreventionQuizStep,
  type PreventionTypeStep,
} from './data/injuryPrevention'
import {
  DEMANDS_LEARN,
  DEMANDS_QUIZ,
  DEMANDS_SOURCES,
  demandsTypeMatch,
  demandsTypeReject,
  type DemandsLearnCard,
  type DemandsQuizStep,
  type DemandsTypeStep,
} from './data/sportDemands'
import {
  FASTER_LEARN,
  FASTER_QUIZ,
  FASTER_SOURCES,
  fasterTypeMatch,
  fasterTypeReject,
  type FasterLearnCard,
  type FasterQuizStep,
  type FasterTypeStep,
} from './data/sportFaster'
import {
  STRONGER_LEARN,
  STRONGER_QUIZ,
  STRONGER_SOURCES,
  strongerTypeMatch,
  strongerTypeReject,
  type StrongerLearnCard,
  type StrongerQuizStep,
  type StrongerTypeStep,
} from './data/sportStronger'
import {
  LASTING_LEARN,
  LASTING_QUIZ,
  LASTING_SOURCES,
  lastingTypeMatch,
  lastingTypeReject,
  type LastingLearnCard,
  type LastingQuizStep,
  type LastingTypeStep,
} from './data/sportLasting'
import {
  CHANGING_LEARN,
  CHANGING_QUIZ,
  CHANGING_SOURCES,
  changingTypeMatch,
  changingTypeReject,
  type ChangingLearnCard,
  type ChangingQuizStep,
  type ChangingTypeStep,
} from './data/sportChanging'
import {
  RECOVERING_LEARN,
  RECOVERING_QUIZ,
  RECOVERING_SOURCES,
  recoveringTypeMatch,
  recoveringTypeReject,
  type RecoveringLearnCard,
  type RecoveringQuizStep,
  type RecoveringTypeStep,
} from './data/sportRecovering'
import {
  ACL_INLINE_LINKS,
  ACL_LEARN,
  ACL_QUIZ,
  ACL_SOURCE_LINKS,
  aclTypeMatch,
  aclTypeReject,
  gradeAclTap,
  type AclLearnCard,
  type AclQuizStep,
  type AclTypeStep,
} from './data/aclRupture'
import { insetsChanged, type FramingInsets } from './scene/framing'
import { playCorrectChime, playKeyTap, playWrongTick, unlockAudio } from './audio/chime'
import { getBoneView, getCartilageView, getMuscleView, getTissueView, type ViewAttachmentSite, type ViewSide } from './data/viewInfo'
import {
  isolateKeepNames,
  selectionHasAttachments,
  type SelectionViewMode,
} from './data/selectionView'
import {
  armKeyboardSession,
  initialKeyboardSession,
  probeTouchQuiz,
  resolveKeyboardInset,
  sanitizeTypedInput,
  shouldUseNativeSoftKeyboard,
  type KeyboardSession,
  type KeyboardViewport,
} from './input/quizKeyboard'
import { chromeForBookRead, chromeForRoom, labGround, type ChromeRoom } from './ui/chromeTheme'
import { bindDelegatedListTap, bindListTap } from './input/listTap'
import { bookCheckReady, bookShowsWrongMark, ensureItWas, tapCueFor, typedWordMarkup, untypedLetterClass, wrongMarkHtml } from './ui/wordMarks'
import {
  isModeDimmed,
  isModeSelected,
  playableCount,
  progressRatio,
  quizContextLabel,
  skipButtonLabel,
  startButtonLabel,
  startDisabledReason,
  type QuizActivity,
  type QuizSubject,
} from './ui/quizHud'
import {
  activityFace,
  noteRevision,
  parseRevision,
  revisionId,
  type RevisionId,
  type RevisionState,
} from './ui/revision'

/** Bonetype three-level model (+ Combined runs all back-to-back). */
type Level = 'see' | 'hint' | 'memory'
type PlayMode = 'combined' | Level

const LEVEL_ORDER: Level[] = ['see', 'hint', 'memory']
const REGION_LABEL: Record<BoneRegion, string> = {
  skull: 'SKULL',
  spine: 'SPINE',
  thorax: 'THORAX',
  upper: 'UPPER LIMB',
  lower: 'LOWER LIMB',
  pelvis: 'PELVIS',
}

const MUSCLE_REGION_LABEL: Record<MuscleRegion, string> = {
  neck_back: 'NECK & BACK',
  chest_abdomen: 'CHEST & ABDOMEN',
  shoulder_arm: 'SHOULDER & ARM',
  forearm_hand: 'FOREARM & HAND',
  hip_thigh: 'HIP & THIGH',
  lower_leg: 'LEG & FOOT',
}

const CARTILAGE_REGION_LABEL: Record<CartilageRegion, string> = {
  thorax: 'RIBS',
  spine: 'SPINE',
  nose: 'NOSE',
  larynx: 'LARYNX',
  knee: 'KNEE',
}

const TISSUE_REGION_LABEL: Record<TissueRegion, string> = {
  ankle: 'ANKLE',
  foot: 'FOOT',
  knee: 'KNEE',
  hip: 'HIP',
  pelvis: 'PELVIS',
  leg: 'LEG',
  wrist: 'WRIST',
}

const VIEW_MUSCLE_REGION_LABEL: Record<MuscleRegion | ViewOnlyMuscleRegion, string> = {
  ...MUSCLE_REGION_LABEL,
  head: 'HEAD',
}

type Subject = 'bones' | 'muscles' | 'attachments' | 'ligaments' | 'landmarks'

/** Unified quiz entry so HUD / match / highlight share one path. */
type QuizEntry = {
  id: string
  displayName: string
  hint: string
  meshNames: string[]
  regionLabel: string
  aliases: string[]
  match: (typed: string, mode?: AnswerMatchMode) => boolean
  /** Attachment drills ask the muscle name, then the site name. */
  prompts?: readonly AttachmentPrompt[]
  view?: AnatomicalView
}

const SESSION_COUNTS = [8, 12, 20, 0] as const // 0 = All

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <div class="stage"><canvas id="main-canvas"></canvas></div>
  <div class="side-views" id="side-views" hidden>
    <div class="side-view side-view--left"><canvas id="side-left"></canvas></div>
    <div class="side-view side-view--right"><canvas id="side-right"></canvas></div>
  </div>

  <div class="chrome chrome--top" id="chrome-top" hidden>
    <div class="chrome-left">
      <button type="button" class="pill pill--btn" id="btn-menu-top" title="Menu" aria-label="Menu" aria-expanded="false" aria-controls="menu-sheet">≡ <span class="menu-word">Menu</span></button>
      <div class="menu-sheet panel" id="menu-sheet" hidden>
        <button type="button" class="menu-sheet-btn" id="menu-restart">Restart</button>
        <button type="button" class="menu-sheet-btn" id="menu-change">Change set</button>
      </div>
    </div>
    <div class="chrome-context panel" id="chrome-context">
      <span class="quiz-context" id="quiz-context">Bones · memory</span>
      <span class="quiz-meter" id="quiz-meter">
        <span class="quiz-progress" id="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-label="Progress"><span class="quiz-progress-fill" id="quiz-progress-fill"></span></span>
        <span class="quiz-count" id="pill-round">0 / 0</span>
        <span class="quiz-round" id="quiz-round" hidden>round 1/3</span>
      </span>
    </div>
    <div class="chrome-center">
      <span><strong id="stat-acc">100%</strong> accuracy</span>
    </div>
    <div class="view-filter-group quiz-look" id="quiz-look" role="radiogroup" aria-label="Model look">
      <button type="button" class="view-filter-btn" data-look="xray" aria-pressed="false">X-ray</button>
      <button type="button" class="view-filter-btn view-filter-btn--on" data-look="solid" aria-pressed="true">Solid</button>
    </div>
  </div>

  <header class="book-mast" id="book-mast" hidden>
    <h1 class="book-lesson" id="book-lesson"></h1>
    <p class="book-progress" id="book-progress"></p>
  </header>
  <div class="status" id="status">Loading skeleton…</div>

  <!-- Start menu (bonetype-style glass panel) -->
  <div class="menu-overlay" id="menu-overlay">
    <div class="menu-panel" id="menu-panel" data-segment="lessons">
      <div class="menu-sticky">
      <header class="menu-header">
        <h1>Anatomy 3D</h1>
        <p class="menu-tag">Learn anatomy by seeing it, then typing it.</p>
      </header>
      <div class="segment" role="tablist" aria-label="Catalog">
        <button type="button" class="segment-btn" id="tab-lessons" role="tab" aria-selected="true" aria-controls="lessons-pane">Lessons</button>
        <button type="button" class="segment-btn" id="tab-drill" role="tab" aria-selected="false" aria-controls="drill-pane">Drill</button>
      </div>
      </div>
      <div class="menu-scroll" id="menu-scroll">

      <div id="lessons-pane" role="tabpanel" aria-labelledby="tab-lessons">
      <section class="menu-section">
        <h2>Explore</h2>
        <button type="button" class="mode-card mode-card--wide" id="btn-view">
          <span class="mode-key">V</span>
          <div>
            <span class="mode-title">View</span>
            <span class="mode-sub">solid model · tap a structure for a short description</span>
          </div>
        </button>
      </section>

      <section class="menu-section" id="sport-section">
        <h2>Sport</h2>
        <div class="region-groups" id="sport-modules">
          <div class="region-group" data-region="anatomy-of-movement">
            <h3 class="region-label">Anatomy of movement</h3>
            <div class="module-row" id="btn-muscle-actions">
              <div class="module-copy">
                <span class="mode-title">Muscle actions</span>
                <span class="mode-sub">lit muscle · joint motion with the muscle on the limb</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-muscle-actions-learn" data-revision="actions-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-muscle-actions-quiz" data-revision="actions-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
          </div>
          <div class="region-group" data-region="sport-performance">
            <h3 class="region-label">Sport performance</h3>
            <div class="module-row" id="btn-sport-demands">
              <div class="module-copy">
                <span class="mode-title">The demands of the sport</span>
                <span class="mode-sub">what the game asks of the body</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-sport-demands-learn" data-revision="demands-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-sport-demands-quiz" data-revision="demands-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-sport-faster">
              <div class="module-copy">
                <span class="mode-title">Getting faster</span>
                <span class="mode-sub">speed and acceleration</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-sport-faster-learn" data-revision="faster-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-sport-faster-quiz" data-revision="faster-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-sport-stronger">
              <div class="module-copy">
                <span class="mode-title">Getting stronger and more powerful</span>
                <span class="mode-sub">strength and power</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-sport-stronger-learn" data-revision="stronger-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-sport-stronger-quiz" data-revision="stronger-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-sport-lasting">
              <div class="module-copy">
                <span class="mode-title">Lasting longer</span>
                <span class="mode-sub">endurance and energy systems</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-sport-lasting-learn" data-revision="lasting-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-sport-lasting-quiz" data-revision="lasting-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-sport-changing">
              <div class="module-copy">
                <span class="mode-title">Changing direction</span>
                <span class="mode-sub">agility and movement quality</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-sport-changing-learn" data-revision="changing-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-sport-changing-quiz" data-revision="changing-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-sport-recovering">
              <div class="module-copy">
                <span class="mode-title">Recovering well</span>
                <span class="mode-sub">rest, load, staying ready</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-sport-recovering-learn" data-revision="recovering-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-sport-recovering-quiz" data-revision="recovering-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="menu-section" id="rehab-section">
        <h2>Rehab</h2>
        <div class="region-groups">
          <div class="region-group" data-region="prevention">
            <h3 class="region-label">Prevention</h3>
            <div class="module-row" id="btn-prevention-case">
              <div class="module-copy">
                <span class="mode-title">Injury prevention</span>
                <span class="mode-sub">warm-up, load, rest is training</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-prevention-case-learn" data-revision="prevention-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-prevention-case-quiz" data-revision="prevention-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
          </div>
          <div class="region-group" data-region="ankle-foot">
            <h3 class="region-label">Ankle &amp; foot</h3>
            <div class="module-row" id="btn-ankle-case">
              <div class="module-copy">
                <span class="mode-title">Lateral ankle sprain</span>
                <span class="mode-sub">soccer cut · inversion and plantarflexion</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-ankle-case-learn" data-revision="ankle-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-ankle-case-quiz" data-revision="ankle-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-high-ankle-case">
              <div class="module-copy">
                <span class="mode-title">High ankle sprain</span>
                <span class="mode-sub">soccer training · dorsiflexion, eversion, and tibial internal rotation</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-high-ankle-case-learn" data-revision="high-ankle-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-high-ankle-case-quiz" data-revision="high-ankle-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-lisfranc-case">
              <div class="module-copy">
                <span class="mode-title">Lisfranc injury</span>
                <span class="mode-sub">rugby game · axial load on a plantarflexed foot</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-lisfranc-case-learn" data-revision="lisfranc-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-lisfranc-case-quiz" data-revision="lisfranc-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
            <div class="module-row" id="btn-achilles-case">
              <div class="module-copy">
                <span class="mode-title">Achilles tendinopathy</span>
                <span class="mode-sub">leisure basketball · running and jumping</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-achilles-case-learn" data-revision="achilles-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-achilles-case-quiz" data-revision="achilles-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
          </div>
          <div class="region-group" data-region="thigh">
            <h3 class="region-label">Thigh</h3>
            <div class="module-row" id="btn-hamstring-case">
              <div class="module-copy">
                <span class="mode-title">Grade II hamstring strain</span>
                <span class="mode-sub">sprint · eccentric overload</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-hamstring-case-learn" data-revision="hamstring-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-hamstring-case-quiz" data-revision="hamstring-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
          </div>
          <div class="region-group" data-region="special-tests">
            <h3 class="region-label">Special tests</h3>
            <div class="module-row" id="btn-special-tests">
              <div class="module-copy">
                <span class="mode-title">Special test animations</span>
                <span class="mode-sub">knee · foot &amp; ankle · from the notes</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-special-tests-open"><span class="module-btn-label">Open</span></button>
              </div>
            </div>
          </div>
          <div class="region-group" data-region="knee">
            <h3 class="region-label">Knee</h3>
            <div class="module-row" id="btn-acl-rupture-case">
              <div class="module-copy">
                <span class="mode-title">ACL rupture</span>
                <span class="mode-sub">soccer · cutting and landing</span>
              </div>
              <div class="module-actions">
                <button type="button" class="module-btn" id="btn-acl-rupture-case-learn" data-revision="acl-learn"><span class="module-btn-label">Learn</span><span class="module-done" hidden>✓</span></button>
                <button type="button" class="module-btn module-btn--quiet" id="btn-acl-rupture-case-quiz" data-revision="acl-quiz"><span class="module-btn-label">Quiz</span><span class="module-done" hidden>✓</span></button>
              </div>
            </div>
          </div>
        </div>
      </section>
      </div>

      <div id="drill-pane" role="tabpanel" aria-labelledby="tab-drill">
      <section class="menu-section">
        <h2>Subject</h2>
        <div class="mode-grid mode-grid--subjects">
          <button type="button" class="mode-card mode-card--on" data-subject="bones" id="subject-bones" aria-pressed="true">
            <span class="mode-key">B</span>
            <span class="mode-title">Bones</span>
            <span class="mode-sub" id="subject-count">0 · 6 regions</span>
          </button>
          <button type="button" class="mode-card" data-subject="muscles" id="subject-muscles" aria-pressed="false">
            <span class="mode-key">M</span>
            <span class="mode-title">Muscles</span>
            <span class="mode-sub" id="muscle-count">0 · 5 regions</span>
          </button>
          <button type="button" class="mode-card mode-card--span" data-subject="attachments" id="subject-attachments" aria-pressed="false">
            <span class="mode-key">A</span>
            <span class="mode-title">Attachments</span>
            <span class="mode-sub" id="attachment-count">94 origins · 74 insertions</span>
          </button>
          <button type="button" class="mode-card mode-card--span" data-subject="landmarks" id="subject-landmarks" aria-pressed="false">
            <span class="mode-key">K</span>
            <span class="mode-title">Bone landmarks</span>
            <span class="mode-sub" id="landmark-count">99 landmarks</span>
          </button>
          <button type="button" class="mode-card mode-card--span" data-subject="ligaments" id="subject-ligaments" aria-pressed="false">
            <span class="mode-key">L</span>
            <span class="mode-title">Ligaments</span>
            <span class="mode-sub" id="ligament-count">24 ligaments</span>
          </button>
        </div>
      </section>

      <section class="menu-section">
        <h2>Mode</h2>
        <div class="mode-grid mode-grid--levels">
          <button type="button" class="mode-card mode-card--wide" data-mode="see">
            <div>
              <span class="mode-title">See it</span>
              <span class="mode-sub">Full name shown</span>
            </div>
          </button>
          <button type="button" class="mode-card mode-card--wide" data-mode="hint">
            <div>
              <span class="mode-title">Hint</span>
              <span class="mode-sub">First letter + meaning</span>
            </div>
          </button>
          <button type="button" class="mode-card mode-card--wide mode-card--on" data-mode="memory" id="mode-memory" aria-pressed="true">
            <div>
              <span class="mode-title">Memory</span>
              <span class="mode-sub">No hints</span>
            </div>
          </button>
        </div>
        <button type="button" class="mode-card mode-card--wide mode-switch mode-card--dim" data-mode="combined" id="mode-combined" role="switch" aria-pressed="false">
          <span class="mode-title">Run all three levels</span>
          <span class="switch-ui" aria-hidden="true"></span>
        </button>
      </section>

      <section class="menu-section">
        <div class="menu-section-head">
          <h2>Quick filters</h2>
          <span class="menu-count" id="pool-count">0 of 0 bones</span>
        </div>
        <div class="filter-bar filter-bar--presets" id="menu-presets"></div>
        <div class="filter-bar" id="menu-muscle-regions" hidden></div>
        <button type="button" class="more-filters-toggle" id="more-filters-toggle">More filters</button>
        <div class="more-filters" id="more-filters" hidden>
          <div class="filter-bar" id="menu-regions"></div>
          <div class="filter-bar filter-bar--parts" id="menu-parts"></div>
        </div>
      </section>

      <section class="menu-section">
        <h2>Per session</h2>
        <div class="session-row" id="session-counts"></div>
      </section>
      </div>
      </div>
      <div class="menu-start">
        <p class="start-reason" id="start-reason" hidden></p>
        <button type="button" class="start-btn" id="start-btn">Start</button>
      </div>
    </div>
  </div>

  <!-- Phone View: a settings button, and a sheet only while it is open. -->
  <div class="screen-dock" id="screen-dock">
  <button type="button" class="view-settings" id="view-settings" hidden aria-expanded="false" aria-controls="view-filters" aria-label="Display settings">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="8" cy="7" r="1.7" fill="currentColor"/>
      <circle cx="15" cy="12" r="1.7" fill="currentColor"/>
      <circle cx="10" cy="17" r="1.7" fill="currentColor"/>
    </svg>
  </button>
  <div class="view-filters" id="view-filters" hidden>
    <div class="view-settings-grab" aria-hidden="true"></div>
    <div class="view-filter-group" role="radiogroup" aria-label="Show bones, muscles, or attachments">
      <button type="button" class="view-filter-btn view-filter-btn--on" data-view-subject="both" aria-pressed="true">Both</button>
      <button type="button" class="view-filter-btn" data-view-subject="bones" aria-pressed="false">Bones</button>
      <button type="button" class="view-filter-btn" data-view-subject="muscles" aria-pressed="false">Muscles</button>
      <button type="button" class="view-filter-btn" data-view-subject="attachments" aria-pressed="false">Attachments</button>
    </div>
    <div class="view-filter-group" id="view-layer-group" role="radiogroup" aria-label="Muscle layers">
      <button type="button" class="view-filter-btn view-filter-btn--on" data-view-layer="all" aria-pressed="true">All</button>
      <button type="button" class="view-filter-btn" data-view-layer="mid" aria-pressed="false">Mid</button>
      <button type="button" class="view-filter-btn" data-view-layer="deep" aria-pressed="false">Deep</button>
    </div>
    <div class="view-filter-group" role="group" aria-label="Cartilage, ligaments, tissue, and landmarks">
      <button type="button" class="view-filter-btn view-filter-btn--on" id="btn-view-cartilage" aria-pressed="true">Cartilage</button>
      <button type="button" class="view-filter-btn view-filter-btn--on" id="btn-view-ligaments" aria-pressed="true">Ligaments</button>
      <button type="button" class="view-filter-btn view-filter-btn--on" id="btn-view-tissue" aria-pressed="true">Tissue</button>
      <button type="button" class="view-filter-btn view-filter-btn--on" id="btn-view-landmarks" aria-pressed="true">Landmarks</button>
    </div>
  </div>
  <aside class="view-panel" id="view-panel" hidden>
    <div class="view-pick-stack" id="view-pick-stack" hidden>
      <div class="view-pick-stack-label" id="view-pick-stack-label">Also here</div>
      <div class="view-pick-chips" id="view-pick-chips" role="list"></div>
    </div>
    <button type="button" class="view-panel-handle" id="view-panel-toggle" aria-expanded="false">
      <span class="view-panel-handle-bar"></span>
      <span id="view-panel-handle-label">Tap a structure</span>
    </button>
    <div class="view-panel-body" id="view-panel-body">
      <div class="view-finder">
        <label class="view-search-label" for="view-search">Find a structure</label>
        <input
          id="view-search"
          class="view-search"
          type="search"
          placeholder="Bones, muscles, ligaments"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="search"
        />
        <div class="view-list" id="view-list" role="listbox" aria-label="Bones, muscles, cartilage, ligaments, and tissue"></div>
      </div>
      <p class="view-empty" id="view-empty">Search or tap a structure for its name and a short description.</p>
      <details class="view-help">
        <summary>How to look around</summary>
        <p>Tap again near the same spot to cycle through what is underneath, or pick from the also-here list. Drag to rotate. Two-finger or right-drag pans. Scroll zooms. Both / Bones / Muscles / Attachments, All / Mid / Deep, and the Cartilage, Ligaments, Tissue, and Landmarks chips peel layers. Ligaments shows ligament meshes. Tissue shows tendons and fascia. Landmarks shows the bone-landmark discs in Attachments. Focus dims the surroundings, Isolate keeps the bones it attaches to, Hide clears the selected muscle, and Attachments shows its patches. View stays solid. Tap empty space to clear.</p>
      </details>
      <div class="view-card" id="view-card" hidden>
        <div class="view-kicker">
          <span id="view-kind"></span>
          <span class="view-dot">·</span>
          <span id="view-region"></span>
          <span id="view-side" class="view-side" hidden></span>
        </div>
        <h2 id="view-name"></h2>
        <div class="view-options" id="view-options" role="group" aria-label="Selected structure" hidden>
          <button type="button" class="view-filter-btn" id="view-opt-focus" aria-pressed="false">Focus</button>
          <button type="button" class="view-filter-btn" id="view-opt-isolate" aria-pressed="false">Isolate</button>
          <button type="button" class="view-filter-btn" id="view-opt-hide" aria-pressed="false">Hide</button>
          <button type="button" class="view-filter-btn" id="view-opt-attachments" aria-pressed="true">Attachments</button>
        </div>
        <p class="view-desc" id="view-desc"></p>
        <dl class="view-facts" id="view-facts"></dl>
        <p class="view-note" id="view-note" hidden>
          Labels mark the closest points between these BodyParts3D meshes at each named attachment — a close approximation, not a clinical landmark atlas.
        </p>
      </div>
    </div>
    <p class="view-credit">BodyParts3D, © DBCLS / CC BY 4.0 · Z-Anatomy / Écorché and Open3D, CC BY-SA 4.0</p>
  </aside>
  </div>

  <aside class="case-panel" id="case-panel" hidden>
    <p class="case-kicker" id="case-kicker"></p>
    <h2 id="case-title"></h2>
    <div class="case-body" id="case-body"></div>
    <div class="case-actions">
      <button type="button" class="case-btn case-btn--ghost" id="case-back">Back</button>
      <button type="button" class="case-btn case-btn--ghost" id="case-replay" hidden>Replay the roll</button>
      <button type="button" class="case-btn" id="case-next">Next</button>
      <button type="button" class="case-btn" id="case-quiz-jump" hidden>Start quiz</button>
    </div>
  </aside>

  <aside class="case-panel special-panel" id="special-panel" hidden>
    <p class="case-kicker" id="special-kicker">Special tests · knee and foot/ankle notes</p>
    <h2 id="special-title">Special test animations</h2>
    <div class="case-body special-body" id="special-body"></div>
    <p class="special-caption" id="special-caption" aria-live="polite"></p>
    <div class="special-views" id="special-views" role="group" aria-label="Special test view" hidden></div>
    <div class="case-actions">
      <button type="button" class="case-btn case-btn--ghost" id="special-back">Menu</button>
      <button type="button" class="case-btn case-btn--ghost" id="special-list" hidden>All tests</button>
      <button type="button" class="case-btn" id="special-replay" hidden>Replay</button>
    </div>
  </aside>

  <!-- In-play typing HUD -->
  <div class="hud" id="play-hud" hidden>
    <div class="prompt-block" id="prompt-block">
      <div class="type-label" id="type-label">TYPE IT · SPINE</div>
      <div class="type-field" id="type-field">
        <div class="target-word" id="target-word"></div>
        <input
          id="answer"
          name="anatomy-answer"
          class="hidden-input"
          type="text"
          inputmode="text"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="go"
          aria-label="Answer"
        />
      </div>
      <div class="gloss-line" id="gloss-line"></div>
      <div class="type-choices" id="type-choices" role="group" aria-label="Choices" hidden></div>
      <p class="tap-hint" id="tap-hint">Tap the word to type</p>
      <div class="answer-actions">
        <button type="button" class="check-btn" id="check-btn" hidden>Check</button>
        <button type="button" class="skip-btn" id="skip-btn">Skip · show answer</button>
      </div>
    </div>
  </div>

  <div class="footer-cluster">
    <div class="footer-bar">
      <span class="footer-tips" id="footer-tips">SKIP / TAB REVEAL · ESC MENU · DRAG ROTATE · SCROLL ZOOM</span>
      <span class="footer-meta" id="footer-meta">MODELS: PROCEDURAL · BODY PARTS 3D</span>
    </div>
    <div class="footer-attr">
      <span>BodyParts3D, © DBCLS / CC BY 4.0</span>
      <span class="footer-attr-sep"> · </span>
      <span>Z-Anatomy / Écorché and Open3D, CC BY-SA 4.0</span>
    </div>
  </div>
`

const mainCanvas = document.querySelector<HTMLCanvasElement>('#main-canvas')!
const sideLeft = document.querySelector<HTMLCanvasElement>('#side-left')!
const sideRight = document.querySelector<HTMLCanvasElement>('#side-right')!
const sideViews = document.querySelector<HTMLDivElement>('#side-views')!
const statusEl = document.querySelector<HTMLDivElement>('#status')!
const menuOverlay = document.querySelector<HTMLDivElement>('#menu-overlay')!
const menuPanel = document.querySelector<HTMLDivElement>('#menu-panel')!
const playHud = document.querySelector<HTMLDivElement>('#play-hud')!
const chromeTop = document.querySelector<HTMLDivElement>('#chrome-top')!
const typeLabel = document.querySelector<HTMLDivElement>('#type-label')!
const targetWord = document.querySelector<HTMLDivElement>('#target-word')!
const glossLine = document.querySelector<HTMLDivElement>('#gloss-line')!
const typeChoices = document.querySelector<HTMLDivElement>('#type-choices')!
const promptBlock = document.querySelector<HTMLDivElement>('#prompt-block')!
const skipBtn = document.querySelector<HTMLButtonElement>('#skip-btn')!
const checkBtn = document.querySelector<HTMLButtonElement>('#check-btn')!
const tapHint = document.querySelector<HTMLParagraphElement>('#tap-hint')!
const hiddenInput = document.querySelector<HTMLInputElement>('#answer')!
const statAcc = document.querySelector<HTMLElement>('#stat-acc')!
const quizContext = document.querySelector<HTMLElement>('#quiz-context')!
const quizMeter = document.querySelector<HTMLElement>('#quiz-meter')!
const quizProgress = document.querySelector<HTMLElement>('#quiz-progress')!
const quizProgressFill = document.querySelector<HTMLElement>('#quiz-progress-fill')!
const pillRound = document.querySelector<HTMLElement>('#pill-round')!
const quizRound = document.querySelector<HTMLElement>('#quiz-round')!
const menuSheet = document.querySelector<HTMLElement>('#menu-sheet')!
const btnMenuTop = document.querySelector<HTMLButtonElement>('#btn-menu-top')!
const startReason = document.querySelector<HTMLElement>('#start-reason')!
const poolCount = document.querySelector<HTMLElement>('#pool-count')!
const subjectCount = document.querySelector<HTMLElement>('#subject-count')!
const footerMeta = document.querySelector<HTMLElement>('#footer-meta')!
const menuRegions = document.querySelector<HTMLDivElement>('#menu-regions')!
const menuParts = document.querySelector<HTMLDivElement>('#menu-parts')!
const menuPresets = document.querySelector<HTMLDivElement>('#menu-presets')!
const menuMuscleRegions = document.querySelector<HTMLDivElement>('#menu-muscle-regions')!
const moreFilters = document.querySelector<HTMLDivElement>('#more-filters')!
const moreFiltersToggle = document.querySelector<HTMLButtonElement>('#more-filters-toggle')!
const muscleCountEl = document.querySelector<HTMLElement>('#muscle-count')!
const sessionCountsEl = document.querySelector<HTMLDivElement>('#session-counts')!
const startBtn = document.querySelector<HTMLButtonElement>('#start-btn')!
const btnView = document.querySelector<HTMLButtonElement>('#btn-view')!
const btnAnkleCase = document.querySelector<HTMLElement>('#btn-ankle-case')!
const btnMuscleActions = document.querySelector<HTMLElement>('#btn-muscle-actions')!
const btnHamstringCase = document.querySelector<HTMLElement>('#btn-hamstring-case')!
const btnHighAnkleCase = document.querySelector<HTMLElement>('#btn-high-ankle-case')!
const btnAnkleLearn = document.querySelector<HTMLButtonElement>('#btn-ankle-case-learn')!
const btnAnkleQuiz = document.querySelector<HTMLButtonElement>('#btn-ankle-case-quiz')!
const btnHighAnkleLearn = document.querySelector<HTMLButtonElement>('#btn-high-ankle-case-learn')!
const btnHighAnkleQuiz = document.querySelector<HTMLButtonElement>('#btn-high-ankle-case-quiz')!
const btnAchillesCase = document.querySelector<HTMLElement>('#btn-achilles-case')!
const btnAchillesLearn = document.querySelector<HTMLButtonElement>('#btn-achilles-case-learn')!
const btnAchillesQuiz = document.querySelector<HTMLButtonElement>('#btn-achilles-case-quiz')!
const btnLisfrancCase = document.querySelector<HTMLElement>('#btn-lisfranc-case')!
const btnLisfrancLearn = document.querySelector<HTMLButtonElement>('#btn-lisfranc-case-learn')!
const btnLisfrancQuiz = document.querySelector<HTMLButtonElement>('#btn-lisfranc-case-quiz')!
const btnPreventionCase = document.querySelector<HTMLElement>('#btn-prevention-case')!
const btnPreventionLearn = document.querySelector<HTMLButtonElement>('#btn-prevention-case-learn')!
const btnPreventionQuiz = document.querySelector<HTMLButtonElement>('#btn-prevention-case-quiz')!
const btnMuscleLearn = document.querySelector<HTMLButtonElement>('#btn-muscle-actions-learn')!
const btnMuscleQuiz = document.querySelector<HTMLButtonElement>('#btn-muscle-actions-quiz')!
const btnDemandsCase = document.querySelector<HTMLElement>('#btn-sport-demands')!
const btnDemandsLearn = document.querySelector<HTMLButtonElement>('#btn-sport-demands-learn')!
const btnDemandsQuiz = document.querySelector<HTMLButtonElement>('#btn-sport-demands-quiz')!
const btnFasterCase = document.querySelector<HTMLElement>('#btn-sport-faster')!
const btnFasterLearn = document.querySelector<HTMLButtonElement>('#btn-sport-faster-learn')!
const btnFasterQuiz = document.querySelector<HTMLButtonElement>('#btn-sport-faster-quiz')!
const btnStrongerCase = document.querySelector<HTMLElement>('#btn-sport-stronger')!
const btnStrongerLearn = document.querySelector<HTMLButtonElement>('#btn-sport-stronger-learn')!
const btnStrongerQuiz = document.querySelector<HTMLButtonElement>('#btn-sport-stronger-quiz')!
const btnLastingCase = document.querySelector<HTMLElement>('#btn-sport-lasting')!
const btnLastingLearn = document.querySelector<HTMLButtonElement>('#btn-sport-lasting-learn')!
const btnLastingQuiz = document.querySelector<HTMLButtonElement>('#btn-sport-lasting-quiz')!
const btnChangingCase = document.querySelector<HTMLElement>('#btn-sport-changing')!
const btnChangingLearn = document.querySelector<HTMLButtonElement>('#btn-sport-changing-learn')!
const btnChangingQuiz = document.querySelector<HTMLButtonElement>('#btn-sport-changing-quiz')!
const btnRecoveringCase = document.querySelector<HTMLElement>('#btn-sport-recovering')!
const btnRecoveringLearn = document.querySelector<HTMLButtonElement>('#btn-sport-recovering-learn')!
const btnRecoveringQuiz = document.querySelector<HTMLButtonElement>('#btn-sport-recovering-quiz')!
const btnHamstringLearn = document.querySelector<HTMLButtonElement>('#btn-hamstring-case-learn')!
const btnHamstringQuiz = document.querySelector<HTMLButtonElement>('#btn-hamstring-case-quiz')!
const btnAclCase = document.querySelector<HTMLElement>('#btn-acl-rupture-case')!
const btnAclLearn = document.querySelector<HTMLButtonElement>('#btn-acl-rupture-case-learn')!
const btnAclQuiz = document.querySelector<HTMLButtonElement>('#btn-acl-rupture-case-quiz')!
const casePanel = document.querySelector<HTMLElement>('#case-panel')!
const caseKicker = document.querySelector<HTMLElement>('#case-kicker')!
const bookMast = document.querySelector<HTMLElement>('#book-mast')!
const bookLesson = document.querySelector<HTMLElement>('#book-lesson')!
const bookProgress = document.querySelector<HTMLElement>('#book-progress')!
const caseTitle = document.querySelector<HTMLElement>('#case-title')!
const caseBody = document.querySelector<HTMLElement>('#case-body')!
const caseBack = document.querySelector<HTMLButtonElement>('#case-back')!
const caseReplay = document.querySelector<HTMLButtonElement>('#case-replay')!
const caseNext = document.querySelector<HTMLButtonElement>('#case-next')!
const caseQuizJump = document.querySelector<HTMLButtonElement>('#case-quiz-jump')!
const btnSpecialTestsOpen = document.querySelector<HTMLButtonElement>('#btn-special-tests-open')!
const specialPanel = document.querySelector<HTMLElement>('#special-panel')!
const specialKicker = document.querySelector<HTMLElement>('#special-kicker')!
const specialTitle = document.querySelector<HTMLElement>('#special-title')!
const specialBody = document.querySelector<HTMLElement>('#special-body')!
const specialCaption = document.querySelector<HTMLElement>('#special-caption')!
const specialViews = document.querySelector<HTMLElement>('#special-views')!
const specialBack = document.querySelector<HTMLButtonElement>('#special-back')!
const specialListBtn = document.querySelector<HTMLButtonElement>('#special-list')!
const specialReplay = document.querySelector<HTMLButtonElement>('#special-replay')!
const viewPanel = document.querySelector<HTMLElement>('#view-panel')!
const viewPanelToggle = document.querySelector<HTMLButtonElement>('#view-panel-toggle')!
const viewPanelHandleLabel = document.querySelector<HTMLElement>('#view-panel-handle-label')!
const viewEmpty = document.querySelector<HTMLParagraphElement>('#view-empty')!
const viewSearch = document.querySelector<HTMLInputElement>('#view-search')!
const viewList = document.querySelector<HTMLDivElement>('#view-list')!
const btnViewCartilage = document.querySelector<HTMLButtonElement>('#btn-view-cartilage')!
const btnViewLigaments = document.querySelector<HTMLButtonElement>('#btn-view-ligaments')!
const btnViewTissue = document.querySelector<HTMLButtonElement>('#btn-view-tissue')!
const btnViewLandmarks = document.querySelector<HTMLButtonElement>('#btn-view-landmarks')!
const viewCard = document.querySelector<HTMLDivElement>('#view-card')!
const viewKind = document.querySelector<HTMLElement>('#view-kind')!
const viewRegion = document.querySelector<HTMLElement>('#view-region')!
const viewSide = document.querySelector<HTMLElement>('#view-side')!
const viewName = document.querySelector<HTMLElement>('#view-name')!
const viewOptions = document.querySelector<HTMLElement>('#view-options')!
const viewOptFocus = document.querySelector<HTMLButtonElement>('#view-opt-focus')!
const viewOptIsolate = document.querySelector<HTMLButtonElement>('#view-opt-isolate')!
const viewOptHide = document.querySelector<HTMLButtonElement>('#view-opt-hide')!
const viewOptAttachments = document.querySelector<HTMLButtonElement>('#view-opt-attachments')!
const viewDesc = document.querySelector<HTMLParagraphElement>('#view-desc')!
const viewFacts = document.querySelector<HTMLDListElement>('#view-facts')!
const viewNote = document.querySelector<HTMLParagraphElement>('#view-note')!
const viewPickStack = document.querySelector<HTMLElement>('#view-pick-stack')!
const viewPickChips = document.querySelector<HTMLElement>('#view-pick-chips')!
const footerTips = document.querySelector<HTMLElement>('#footer-tips')!
const viewFilters = document.querySelector<HTMLDivElement>('#view-filters')!
const viewSettings = document.querySelector<HTMLButtonElement>('#view-settings')!
const viewLayerGroup = document.querySelector<HTMLDivElement>('#view-layer-group')!

/**
 * iPhone, iPad (including desktop-mode iPad), and other touch-primary devices
 * use the native OS keyboard. A physical keyboard still works on desktop,
 * and on iPad when the page itself receives keydown (external keyboards that
 * deliver keys without a focused field).
 */
const forceTouchFraming = new URLSearchParams(location.search).get('touch') === '1'
const touchQuiz = forceTouchFraming || shouldUseNativeSoftKeyboard(probeTouchQuiz(window, navigator))
if (touchQuiz) document.documentElement.classList.add('touch-quiz')

function isNarrowLayout(): boolean {
  return window.matchMedia('(max-width: 900px)').matches
}

const LOOK_KEY = 'anatomy-3d-material'

function loadLook(): MaterialLook {
  try {
    const v = localStorage.getItem(LOOK_KEY)
    if (v === 'xray' || v === 'solid') return v
  } catch {
    /* private mode */
  }
  return 'solid'
}

let currentLook: MaterialLook = loadLook()

function syncLookButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-look]').forEach((btn) => {
    const on = btn.dataset.look === currentLook
    if (btn.classList.contains('view-filter-btn')) btn.classList.toggle('view-filter-btn--on', on)
    if (btn.classList.contains('filter-chip')) btn.classList.toggle('filter-chip--on', on)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
  })
  viewSettings.classList.toggle('is-dirty', !viewFiltersAtDefaults())
}

function applyLook(look: MaterialLook): void {
  currentLook = look
  try {
    localStorage.setItem(LOOK_KEY, look)
  } catch {
    /* private mode */
  }
  scene.setLook(look)
  syncLookButtons()
}

const scene = new ThoraxScene({
  mainCanvas,
  sideCanvases: [sideLeft, sideRight],
})
;(window as unknown as { __anatomyScene: typeof scene }).__anatomyScene = scene

type CaseKind = 'ankle' | 'actions' | 'hamstring' | 'high-ankle' | 'achilles' | 'lisfranc' | 'prevention' | 'acl' | 'demands' | 'faster' | 'stronger' | 'lasting' | 'changing' | 'recovering'

type QuizState = {
  playing: boolean
  viewing: boolean
  caseActive: boolean
  caseKind: CaseKind
  casePhase: 'learn' | 'quiz'
  caseLearnIndex: number
  caseQuizIndex: number
  caseTyping: boolean
  mode: PlayMode
  levels: Level[]
  levelIndex: number
  queue: QuizEntry[]
  index: number
  typed: string
  revealing: boolean
  /** A wrong answer is on screen. Next / Enter advances; correct does not set this. */
  missed: boolean
  correct: number
  attempts: number
  finished: boolean
  sessionCount: number // 0 = all
  subject: Subject
  /** Which name an attachment item is asking: muscle, then site. */
  promptIndex: number
}

const selectedRegions = new Set<BoneRegion>(BONE_REGIONS.map((r) => r.id))
const selectedParts = new Set<BonePart>(BONE_PARTS.map((p) => p.id))
const selectedMuscleRegions = new Set<MuscleRegion>(MUSCLE_REGIONS.map((r) => r.id))
/** Muscle Quick filters. Default All. Common ignores region chips until the user leaves it. */
let commonMusclesOnly = false
/** Bone Quick filters. Same Common-to-region behaviour as muscles. */
let commonBonesOnly = false
let activePreset: FilterPreset | 'custom' = 'all'
let moreFiltersOpen = false

/** Last learn card or quiz step whose 3D focus was applied. Keystrokes must not reframe. */
let appliedFocusId = ''

const state: QuizState = {
  playing: false,
  viewing: false,
  caseActive: false,
  caseKind: 'ankle',
  casePhase: 'learn',
  caseLearnIndex: 0,
  caseQuizIndex: 0,
  caseTyping: false,
  mode: 'memory',
  levels: ['memory'],
  levelIndex: 0,
  queue: [],
  index: 0,
  typed: '',
  revealing: false,
  missed: false,
  correct: 0,
  attempts: 0,
  finished: false,
  sessionCount: 0,
  subject: 'bones',
  promptIndex: 0,
}

function syncFooterTips(): void {
  const narrow = isNarrowLayout()
  if (state.viewing) {
    footerTips.textContent = narrow
      ? 'TAP TO SELECT · DRAG ROTATE · PINCH ZOOM'
      : 'SEARCH OR TAP TO SELECT · TAP AGAIN TO CYCLE · DRAG ROTATE · TWO-FINGER / RIGHT-DRAG PAN · SCROLL ZOOM · ESC MENU'
  } else {
    footerTips.textContent = narrow
      ? 'DRAG ROTATE · PINCH ZOOM · ESC MENU'
      : 'SKIP / TAB REVEAL · ESC MENU · DRAG ROTATE · SCROLL ZOOM'
  }
}

syncFooterTips()

function filteredBones(): AxialBone[] {
  if (commonBonesOnly) return filterCommonBones()
  if (activePreset !== 'custom') {
    return applyPreset(activePreset).bones
  }
  return filterBones(selectedRegions, selectedParts)
}

function filteredMuscles(): Muscle[] {
  if (commonMusclesOnly) return filterCommonMuscles()
  return filterMuscles(selectedMuscleRegions)
}

function boneToEntry(b: AxialBone): QuizEntry {
  return {
    id: b.id,
    displayName: b.displayName,
    hint: b.hint,
    meshNames: b.meshNames,
    regionLabel: REGION_LABEL[b.region],
    aliases: b.aliases,
    match: (typed, mode = 'live') => answersMatch(typed, b, mode),
  }
}

function muscleToEntry(m: Muscle): QuizEntry {
  return {
    id: m.id,
    displayName: m.displayName,
    hint: m.hint,
    meshNames: m.meshNames,
    regionLabel: MUSCLE_REGION_LABEL[m.region],
    aliases: m.aliases,
    match: (typed, mode = 'live') => muscleAnswersMatch(typed, m, mode),
  }
}

function ligamentToEntry(id: string): QuizEntry {
  const row = ligamentQuizById(id)
  if (!row) throw new Error(`unknown ligament ${id}`)
  return {
    id: row.id,
    displayName: row.displayName,
    hint: row.hint,
    meshNames: [...row.meshNames],
    regionLabel: TISSUE_REGION_LABEL[row.region],
    aliases: [...row.aliases],
    view: row.view,
    prompts: [row.prompt],
    match: (typed, mode = 'live') => matchAttachmentPrompt(row.prompt, typed, mode),
  }
}

function landmarkToEntry(row: BoneLandmark): QuizEntry {
  return {
    id: row.id,
    displayName: row.name,
    hint: row.prompt.hint,
    meshNames: [...row.meshNames],
    regionLabel: 'LANDMARK',
    aliases: [...row.prompt.aliases],
    view: row.view,
    prompts: [row.prompt],
    match: (typed, mode = 'live') => matchAttachmentPrompt(row.prompt, typed, mode),
  }
}

function attachmentToEntry(row: HipAttachment): QuizEntry {
  const first = row.prompts[0]!
  return {
    id: row.id,
    displayName: row.muscleName,
    hint: first.hint,
    meshNames: [...row.meshNames],
    regionLabel: attachmentRegionLabel(row),
    aliases: [...first.aliases],
    view: row.view,
    prompts: row.prompts,
    match: (typed, mode = 'live') => matchAttachmentPrompt(first, typed, mode),
  }
}

function activePrompt(entry: QuizEntry | null): AttachmentPrompt | null {
  if (!entry?.prompts || entry.prompts.length === 0) return null
  return entry.prompts[Math.min(state.promptIndex, entry.prompts.length - 1)] ?? null
}

function activeName(entry: QuizEntry): string {
  return activePrompt(entry)?.official ?? entry.displayName
}

function activeAliases(entry: QuizEntry): string[] {
  const item = activePrompt(entry)
  if (!item) return [entry.displayName, ...entry.aliases]
  return [item.official, ...item.aliases]
}

function activeHint(entry: QuizEntry): string {
  return activePrompt(entry)?.hint ?? entry.hint
}

function entryMatchesTyped(entry: QuizEntry, typed: string, mode: AnswerMatchMode = 'live'): boolean {
  const item = activePrompt(entry)
  if (!item) return entry.match(typed, mode)
  return matchAttachmentPrompt(item, typed, mode)
}

function drillAnswerMode(): QuizAnswerMode {
  const item = activePrompt(current())
  if (!item) return state.playing ? 'type' : 'idle'
  return promptMode(item) === 'choice' ? 'choice' : 'type'
}

function nextDrillMode(): QuizAnswerMode {
  const entry = current()
  if (!entry) return 'idle'
  const prompts = entry.prompts
  if (prompts && state.promptIndex < prompts.length - 1) {
    return promptMode(prompts[state.promptIndex + 1]!) === 'choice' ? 'choice' : 'type'
  }
  const nextIndex = state.index + 1
  const nextEntry =
    nextIndex < state.queue.length
      ? state.queue[nextIndex]
      : state.levelIndex < state.levels.length - 1
        ? state.queue[0]
        : null
  if (!nextEntry) return 'idle'
  const first = nextEntry.prompts?.[0]
  if (!first) return 'type'
  return promptMode(first) === 'choice' ? 'choice' : 'type'
}

function filteredPool(): QuizEntry[] {
  if (state.subject === 'attachments') return HIP_ATTACHMENTS.map(attachmentToEntry)
  if (state.subject === 'landmarks') return BONE_LANDMARKS.map(landmarkToEntry)
  if (state.subject === 'ligaments') return ligamentQuizItems().map((row) => ligamentToEntry(row.id))
  if (state.subject === 'muscles') return filteredMuscles().map(muscleToEntry)
  return filteredBones().map(boneToEntry)
}

function currentLevel(): Level {
  return state.levels[state.levelIndex] ?? 'memory'
}

function current(): QuizEntry | null {
  return state.queue[state.index] ?? null
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function preferredAnswer(bone: QuizEntry): string {
  return activeName(bone)
}

/** Letters only — spaces and punctuation do not move the caret. */
function compactLetters(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

/** First index in compact typed letters that is not a prefix of any accepted name, or -1. */
function firstWrongIndex(typed: string, aliases: string[]): number {
  const compact = compactLetters(typed)
  if (!compact) return -1
  const targets = aliases.map(compactLetters).filter(Boolean)
  if (targets.some((t) => t.startsWith(compact))) return -1
  let best = 0
  for (const t of targets) {
    let i = 0
    while (i < compact.length && i < t.length && compact[i] === t[i]) i++
    if (i > best) best = i
  }
  return best
}

function acceptedNames(bone: QuizEntry): string[] {
  return activeAliases(bone)
}

function revealWordHtml(name: string): string {
  if (state.missed) return `${wrongMarkHtml()}<span class="tw-wrong">${escapeHtml(name)}</span>`
  return `<span class="tw-ok-icon" role="img" aria-label="Correct">✓</span><span class="tw-ok">${escapeHtml(name)}</span>`
}

function answerNameOf(step: { kind?: string; official?: string; revealName?: string; accept?: readonly string[]; id?: string }): string {
  if (step.official) return step.official
  if (step.revealName) return step.revealName
  const hit = step.accept?.[0]
  if (hit === 'cfl') return 'CFL'
  if (step.id === 'palpate') return 'ATFL region'
  if (hit === 'atfl') return 'ATFL'
  return ''
}

function showCommittedWrong(message: string, name: string): void {
  state.missed = true
  glossLine.textContent = ensureItWas(message, name)
  glossLine.classList.add('show', 'is-wrong')
  syncCheckButton()
}

/** Progressive fill: typed prefix bright, wrong letters flagged, caret on the current letter. */
function renderTargetWord(bone: QuizEntry | null): void {
  if (!bone) {
    targetWord.innerHTML = `<span class="tw-done">Session complete</span>`
    targetWord.classList.add('reveal')
    return
  }
  if (state.revealing) {
    targetWord.classList.add('reveal')
    targetWord.innerHTML = revealWordHtml(activeName(bone))
    return
  }
  targetWord.classList.remove('reveal')

  const answer = preferredAnswer(bone)
  const level = currentLevel()
  const compactTyped = compactLetters(state.typed)
  const wrongAt = firstWrongIndex(state.typed, acceptedNames(bone))
  const showCaret = level !== 'see' || compactTyped.length > 0
  const painted = typedWordMarkup(
    answer,
    compactTyped,
    wrongAt,
    (index) => untypedLetterClass(level, index),
    showCaret,
  )
  targetWord.innerHTML = (painted.sawWrong ? wrongMarkHtml() : '') + painted.html
}

function updateGloss(bone: QuizEntry | null): void {
  const level = currentLevel()
  if (!bone || state.finished) {
    glossLine.textContent = ''
    glossLine.classList.remove('show', 'is-wrong', 'is-correct')
    return
  }
  if (state.revealing && state.missed) {
    glossLine.textContent = `It was ${activeName(bone)}`
    glossLine.classList.add('show', 'is-wrong')
    glossLine.classList.remove('is-correct')
    return
  }
  if (state.missed && drillAnswerMode() === 'choice') {
    glossLine.textContent = `It was ${activeName(bone)}`
    glossLine.classList.add('show', 'is-wrong')
    glossLine.classList.remove('is-correct')
    return
  }
  glossLine.classList.remove('is-wrong', 'is-correct')
  if (state.revealing || level === 'see' || level === 'hint') {
    glossLine.textContent = activeHint(bone)
    glossLine.classList.add('show')
  } else {
    glossLine.textContent = ''
    glossLine.classList.remove('show')
  }
}

function quizActivity(): QuizActivity {
  if (state.viewing && !state.caseActive && !state.playing) return 'view'
  if (state.caseActive) {
    if (state.finished) return 'complete'
    if (state.casePhase === 'learn') return 'learn'
    const mode = quizAnswerMode(currentCaseStep())
    if (mode === 'tap') return 'tap'
    if (mode === 'choice') return 'choose'
    return 'type'
  }
  if (state.finished) return 'complete'
  if (state.mode === 'combined') return 'learn'
  return currentLevel()
}

function quizSubject(): QuizSubject {
  if (state.caseActive && (state.caseKind === 'actions' || state.caseKind === 'demands' || state.caseKind === 'faster' || state.caseKind === 'stronger' || state.caseKind === 'lasting' || state.caseKind === 'changing' || state.caseKind === 'recovering')) return 'sport'
  if (state.caseActive) return 'rehab'
  return state.subject
}

function isStudyCase(): boolean {
  return (
    state.caseKind === 'actions' ||
    state.caseKind === 'hamstring' ||
    state.caseKind === 'prevention' ||
    state.caseKind === 'demands' ||
    state.caseKind === 'faster' ||
    state.caseKind === 'stronger' ||
    state.caseKind === 'lasting' ||
    state.caseKind === 'changing' ||
    state.caseKind === 'recovering'
  )
}

function caseLearnTotal(): number {
  if (state.caseKind === 'actions') return ACTION_LEARN.length
  if (state.caseKind === 'hamstring') return HAMSTRING_LEARN.length
  if (state.caseKind === 'prevention') return PREVENTION_LEARN.length
  if (state.caseKind === 'demands') return DEMANDS_LEARN.length
  if (state.caseKind === 'faster') return FASTER_LEARN.length
  if (state.caseKind === 'stronger') return STRONGER_LEARN.length
  if (state.caseKind === 'lasting') return LASTING_LEARN.length
  if (state.caseKind === 'changing') return CHANGING_LEARN.length
  if (state.caseKind === 'recovering') return RECOVERING_LEARN.length
  if (state.caseKind === 'high-ankle') return HIGH_ANKLE_LEARN.length
  if (state.caseKind === 'achilles') return ACHILLES_LEARN.length
  if (state.caseKind === 'lisfranc') return LISFRANC_LEARN.length
  if (state.caseKind === 'acl') return ACL_LEARN.length
  return ANKLE_LEARN.length
}

function caseQuizTotal(): number {
  if (state.caseKind === 'actions') return ACTION_QUIZ.length
  if (state.caseKind === 'hamstring') return HAMSTRING_QUIZ.length
  if (state.caseKind === 'prevention') return PREVENTION_QUIZ.length
  if (state.caseKind === 'demands') return DEMANDS_QUIZ.length
  if (state.caseKind === 'faster') return FASTER_QUIZ.length
  if (state.caseKind === 'stronger') return STRONGER_QUIZ.length
  if (state.caseKind === 'lasting') return LASTING_QUIZ.length
  if (state.caseKind === 'changing') return CHANGING_QUIZ.length
  if (state.caseKind === 'recovering') return RECOVERING_QUIZ.length
  if (state.caseKind === 'high-ankle') return HIGH_ANKLE_QUIZ.length
  if (state.caseKind === 'achilles') return ACHILLES_QUIZ.length
  if (state.caseKind === 'lisfranc') return LISFRANC_QUIZ.length
  if (state.caseKind === 'acl') return ACL_QUIZ.length
  return ANKLE_QUIZ.length
}

/** One context label, a thin bar, and the round count. Not two pills. */
function syncChromeContext(): void {
  const viewing = state.viewing && !state.playing && !state.caseActive
  quizContext.textContent = quizContextLabel({
    viewing,
    subject: viewing ? 'bones' : quizSubject(),
    activity: quizActivity(),
  })

  let shown = 0
  let total = 0
  let roundLabel = ''
  if (state.caseActive) {
    if (state.casePhase === 'learn') {
      total = caseLearnTotal()
      shown = Math.min(state.caseLearnIndex + 1, total)
    } else {
      total = caseQuizTotal()
      shown = state.finished ? total : Math.min(state.caseQuizIndex + 1, total)
    }
  } else if (!viewing) {
    total = state.queue.length
    shown = state.finished ? total : Math.min(state.index + (total > 0 ? 1 : 0), total)
    if (state.playing && state.mode === 'combined' && state.levels.length > 0) {
      roundLabel = `round ${state.levelIndex + 1}/${state.levels.length}`
    }
  }

  const ratio = progressRatio(shown, total)
  quizProgressFill.style.width = `${Math.round(ratio * 1000) / 10}%`
  quizProgress.setAttribute('aria-valuemax', String(total))
  quizProgress.setAttribute('aria-valuenow', String(shown))
  pillRound.textContent = `${shown} / ${total}`
  quizRound.hidden = roundLabel.length === 0
  quizRound.textContent = roundLabel
  quizMeter.hidden = viewing
  document.documentElement.classList.toggle(
    'case-learn',
    state.caseActive && state.casePhase === 'learn',
  )
  syncBookRead()
}

function updateHud(): void {
  if (state.caseActive) {
    renderCaseHud()
    return
  }
  const bone = current()
  const acc =
    state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (bone && !state.finished) {
    const item = activePrompt(bone)
    if (item) {
      const verb = promptMode(item) === 'choice' ? 'TAP IT' : 'TYPE IT'
      const what = item.ask === 'muscle' ? 'MUSCLE' : item.ask === 'ligament' ? 'LIGAMENT' : item.ask === 'landmark' ? 'LANDMARK' : 'ATTACHMENT'
      typeLabel.textContent = `${verb} · ${what}`
    } else {
      typeLabel.textContent = `TYPE IT · ${bone.regionLabel}`
    }
  } else if (state.finished) {
    typeLabel.textContent = 'COMPLETE · TAP OR ESC FOR MENU'
  }

  promptBlock.classList.remove('is-choice')
  const memoryChoice = drillAnswerMode() === 'choice' && currentLevel() === 'memory' && !state.revealing
  promptBlock.classList.toggle('is-choice', memoryChoice)
  promptBlock.classList.toggle('is-revealing', state.revealing)
  updateGloss(bone)
  renderTargetWord(bone)
  const field = visibleFieldMode()
  if (field === 'choice') {
    hiddenInput.readOnly = true
    hiddenInput.inputMode = 'none'
    if (document.activeElement === hiddenInput) hiddenInput.blur()
  } else if (field === 'type') {
    hiddenInput.readOnly = false
    hiddenInput.inputMode = 'text'
  }
  syncSkipButton()

  if (!state.revealing && document.activeElement === hiddenInput) {
    if (hiddenInput.value !== state.typed) hiddenInput.value = state.typed
  }
  syncTapHint()
  scheduleFramingSync()
}

function catalogViewFor(kind: 'bone' | 'muscle' | 'cartilage' | 'tissue' | 'attachment', id: string): AnatomicalView {
  if (kind === 'attachment') return hipAttachmentById(id)?.view ?? 'anterior'
  if (kind === 'muscle') return viewForMuscleId(id)
  if (kind === 'bone') return viewForBoneId(id)
  if (kind === 'tissue') return viewForTissueId(id)
  return 'anterior'
}

function applyTarget(): void {
  const bone = current()
  if (!bone) return
  syncFramingInsetsNow()
  const kind =
    state.subject === 'muscles'
      ? 'muscle'
      : state.subject === 'attachments' || state.subject === 'landmarks'
        ? 'attachment'
        : state.subject === 'ligaments'
          ? 'tissue'
          : 'bone'
  scene.setTarget(bone.meshNames, bone.view ?? catalogViewFor(kind, bone.id))
}

function quizInputShouldFocus(): boolean {
  if (state.caseActive) {
    if (state.finished || playHud.hidden || state.casePhase !== 'quiz') return false
    if (state.caseTyping) return true
    // The reveal is still this gesture. Focus now when the next question
    // is type-it, or iOS will not raise the keyboard when it appears.
    return state.revealing && landingAnswerMode() === 'type'
  }
  return state.playing && !state.finished && !playHud.hidden
}

function focusInputNow(): void {
  if (!quizInputShouldFocus()) return
  if (visibleFieldMode() !== 'type') {
    hiddenInput.readOnly = true
    hiddenInput.inputMode = 'none'
    if (document.activeElement === hiddenInput) hiddenInput.blur()
    syncTapHint()
    return
  }
  hiddenInput.readOnly = false
  hiddenInput.inputMode = 'text'
  viewSearch.disabled = true
  if (document.activeElement === hiddenInput) return
  try {
    hiddenInput.focus({ preventScroll: true })
  } catch {
    hiddenInput.focus()
  }
}

function focusInput(): void {
  if (!quizInputShouldFocus()) return
  // Touch needs a synchronous focus when we still have a user gesture
  // (Start, tap-to-type). A timeout here would drop that gesture on iOS
  // and the keyboard would never rise. Desktop keeps the tick so the HUD
  // can paint first, matching the previous physical-keyboard path.
  if (touchQuiz) {
    focusInputNow()
    return
  }
  window.setTimeout(() => focusInputNow(), 0)
}

/** Show the tap cue on touch only when the system keyboard is not up. */
function syncTapHint(): void {
  const step = state.caseActive && state.casePhase === 'quiz' ? currentCaseStep() : null
  const mode = step ? quizAnswerMode(step) : drillAnswerMode()
  tapHint.textContent = tapCueFor(mode === 'tap' ? 'tap' : 'type')
  const show =
    touchQuiz &&
    state.playing &&
    !playHud.hidden &&
    !state.finished &&
    !state.revealing &&
    mode !== 'choice' &&
    document.activeElement !== hiddenInput
  tapHint.classList.toggle('is-visible', show)
}

function blurQuizInput(): void {
  hiddenInput.blur()
  syncTapHint()
  syncTypingFields()
}

/** Type-it is one field. A second enabled input makes iOS show previous / next. */
function syncTypingFields(): void {
  viewSearch.disabled = viewPanel.hidden
}

function currentChromeRoom(): ChromeRoom {
  const catalog =
    !menuOverlay.hidden &&
    viewPanel.hidden &&
    playHud.hidden &&
    casePanel.hidden &&
    !state.viewing &&
    !state.playing
  return catalog ? 'catalog' : 'lab'
}

/** theme-color and the status bar follow the room. A static light/dark pair
 *  cannot, because View and type-it stay lab while the system is light. */
function applyChromePaint(themeColor: string, colorScheme: 'light' | 'dark', statusBarStyle: string): void {
  const root = document.documentElement
  root.style.colorScheme = colorScheme
  root.style.backgroundColor = themeColor
  document.body.style.backgroundColor = themeColor
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor)
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute('content', statusBarStyle)
}

function syncChromeTheme(): void {
  syncViewChrome()
  const root = document.documentElement
  const room = currentChromeRoom()
  const darkCatalog =
    root.classList.contains('catalog-dark') ||
    window.matchMedia('(prefers-color-scheme: dark)').matches
  root.classList.toggle('room-catalog', room === 'catalog')
  root.classList.toggle('room-lab', room === 'lab')
  root.classList.toggle('view-sheet', room === 'lab' && viewSheetOpen())
  // Book-read hides the model. The page is the light sheet at every height,
  // including a tall desktop, so the lab ground cannot show below the column.
  if (root.classList.contains('book-read')) {
    const sheet = chromeForBookRead()
    applyChromePaint(sheet.themeColor, sheet.colorScheme, sheet.statusBarStyle)
    syncTypingFields()
    return
  }
  const chrome = chromeForRoom(room, darkCatalog)
  // Light catalog stays opaque. A sheet's home-indicator band must be the
  // panel colour: iOS paints that band from theme-color, outside the layout box.
  const themeColor = room === 'lab' ? labGround(viewSheetOpen()) : chrome.themeColor
  applyChromePaint(themeColor, chrome.colorScheme, chrome.statusBarStyle)
  syncTypingFields()
}

function installChromeTheme(): void {
  const obs = new MutationObserver(() => syncChromeTheme())
  for (const el of [menuOverlay, viewPanel, playHud, casePanel]) {
    obs.observe(el, { attributes: true, attributeFilter: ['hidden'] })
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => syncChromeTheme())
  syncChromeTheme()
}

function caseStepAt(index: number): { kind: string; choices?: readonly string[] } | null {
  if (state.caseKind === 'actions') return ACTION_QUIZ[index] ?? null
  if (state.caseKind === 'hamstring') return HAMSTRING_QUIZ[index] ?? null
  if (state.caseKind === 'prevention') return PREVENTION_QUIZ[index] ?? null
  if (state.caseKind === 'demands') return DEMANDS_QUIZ[index] ?? null
  if (state.caseKind === 'faster') return FASTER_QUIZ[index] ?? null
  if (state.caseKind === 'stronger') return STRONGER_QUIZ[index] ?? null
  if (state.caseKind === 'lasting') return LASTING_QUIZ[index] ?? null
  if (state.caseKind === 'changing') return CHANGING_QUIZ[index] ?? null
  if (state.caseKind === 'recovering') return RECOVERING_QUIZ[index] ?? null
  if (state.caseKind === 'high-ankle') return HIGH_ANKLE_QUIZ[index] ?? null
  if (state.caseKind === 'achilles') return ACHILLES_QUIZ[index] ?? null
  if (state.caseKind === 'lisfranc') return LISFRANC_QUIZ[index] ?? null
  if (state.caseKind === 'acl') return ACL_QUIZ[index] ?? null
  return ANKLE_QUIZ[index] ?? null
}

/** The question a correct tap, a typed success, or Skip will land on. */
function landingAnswerMode(): QuizAnswerMode {
  if (!state.caseActive) return state.playing ? nextDrillMode() : 'type'
  if (state.caseQuizIndex + 1 >= caseQuizTotal()) return 'idle'
  return quizAnswerMode(caseStepAt(state.caseQuizIndex + 1))
}

/**
 * While a reveal is on screen, aim the field at the question that reveal
 * is about to open. Otherwise aim it at the question the learner is answering.
 */
function visibleFieldMode(): QuizAnswerMode {
  if (!state.playing || state.finished || playHud.hidden) return 'idle'
  if (!state.caseActive) {
    if (state.revealing) return nextDrillMode()
    return drillAnswerMode()
  }
  if (state.casePhase !== 'quiz') return 'idle'
  if (state.revealing) return landingAnswerMode()
  return quizAnswerMode(currentCaseStep())
}

function clearPromptMode(): void {
  promptBlock.classList.remove('is-choice', 'is-revealing')
}

/** Focus or blur inside the gesture that made this question current. */
function applyAnswerField(mode: QuizAnswerMode): void {
  const typing = fieldActionForArrival(mode) === 'focus'
  hiddenInput.readOnly = !typing
  hiddenInput.inputMode = typing ? 'text' : 'none'
  hiddenInput.tabIndex = typing ? 0 : -1
  if (!typing) {
    if (document.activeElement === hiddenInput) hiddenInput.blur()
    disarmKeyboardLift()
    syncTapHint()
    return
  }
  if (touchQuiz) focusInputNow()
  else focusInput()
  syncTapHint()
}

function syncAnswerField(): void {
  applyAnswerField(visibleFieldMode())
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}


/** Special-test animations (knee + foot/ankle notes). Own panel, study stage. */
let specialActive = false
let specialCurrent: SpecialTest | null = null
let specialViewMode: SpecialViewMode = 'close'
let specialSoftTissue = true

async function startSpecialTests(): Promise<void> {
  specialActive = true
  state.caseActive = false
  state.playing = false
  state.viewing = false
  menuOverlay.hidden = true
  casePanel.hidden = true
  playHud.hidden = true
  viewPanel.hidden = true
  viewFilters.hidden = true
  sideViews.hidden = true
  // Hide the quiz header (Bones · memory / 0 / 0 / accuracy) during tests.
  chromeTop.hidden = true
  chromeTop.classList.remove('is-view')
  document.documentElement.classList.remove('ankle-case', 'book-read')
  document.documentElement.classList.add('study-quiet')
  setMenuSheet(false)
  statusEl.style.display = ''
  statusEl.textContent = 'Loading special tests…'
  scene.setLook('solid')
  await scene.enterSpecialTests()
  if (!specialActive) return
  statusEl.style.display = 'none'
  specialPanel.hidden = false
  scene.onSpecialCaption = (caption) => {
    specialCaption.textContent = caption
  }
  renderSpecialList()
  const first = SPECIAL_TESTS[0]!
  selectSpecialTest(first, false)
  renderSpecialList()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

function renderSpecialList(): void {
  specialKicker.textContent = 'Special tests · knee and foot/ankle notes'
  specialTitle.textContent = 'Special test animations'
  specialCaption.textContent = specialCurrent
    ? `Now showing: ${specialCurrent.name}`
    : 'Pick a test to animate it.'
  specialViews.hidden = specialCurrent === null
  specialReplay.hidden = specialCurrent === null
  specialListBtn.hidden = true
  const group = (region: SpecialTest['region'], label: string): string => {
    const items = SPECIAL_TESTS.filter((t) => t.region === region)
      .map(
        (t) =>
          `<button type="button" class="special-item${t.id === specialCurrent?.id ? ' special-item--on' : ''}" data-special-id="${t.id}"><span>${t.name}</span><small>${t.target}</small></button>`,
      )
      .join('')
    return `<h3 class="special-group">${label}</h3><div class="special-items">${items}</div>`
  }
  specialBody.innerHTML =
    `<p>Every special test named in the knee and foot/ankle notes, animated on the packed bones. Pick a test, then choose Close view, Isolate, Only bone or Full view, and show or hide the surrounding soft tissue.</p>` +
    group('knee', 'Knee') +
    group('foot-ankle', 'Foot and ankle')
  specialBody.querySelectorAll<HTMLButtonElement>('[data-special-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const test = SPECIAL_TEST_BY_ID.get(btn.dataset.specialId ?? '')
      if (test) selectSpecialTest(test, true)
    })
  })
  renderSpecialViews()
}

function renderSpecialViews(): void {
  const chips = SPECIAL_VIEW_MODES.map(
    (m) =>
      `<button type="button" class="view-filter-btn${m.id === specialViewMode ? ' view-filter-btn--on' : ''}" data-special-view="${m.id}" aria-pressed="${m.id === specialViewMode}">${m.label}</button>`,
  ).join('')
  specialViews.innerHTML =
    chips +
    `<button type="button" class="view-filter-btn${specialSoftTissue ? ' view-filter-btn--on' : ''}" data-special-soft="1" aria-pressed="${specialSoftTissue}">Soft tissue</button>`
  specialViews.querySelectorAll<HTMLButtonElement>('[data-special-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      specialViewMode = btn.dataset.specialView as SpecialViewMode
      scene.setSpecialView(specialViewMode, specialSoftTissue)
      renderSpecialViews()
    })
  })
  specialViews.querySelector<HTMLButtonElement>('[data-special-soft]')?.addEventListener('click', () => {
    specialSoftTissue = !specialSoftTissue
    scene.setSpecialView(specialViewMode, specialSoftTissue)
    renderSpecialViews()
  })
}

function selectSpecialTest(test: SpecialTest, play: boolean): void {
  specialCurrent = test
  scene.setSpecialTest(test, specialViewMode, specialSoftTissue)
  specialKicker.textContent =
    test.region === 'knee' ? 'Special test · knee' : 'Special test · foot and ankle'
  specialTitle.textContent = test.name
  specialBody.innerHTML =
    `<p><strong>Target:</strong> ${test.target}</p>` +
    `<p><strong>Procedure:</strong> ${test.procedure}</p>` +
    `<p><strong>Positive:</strong> ${test.positive}</p>` +
    (test.limit ? `<p><strong>Not shown:</strong> ${test.limit}</p>` : '')
  specialViews.hidden = false
  specialReplay.hidden = false
  specialListBtn.hidden = false
  renderSpecialViews()
  if (play) scene.replaySpecialTest()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

btnSpecialTestsOpen.addEventListener('click', () => {
  void startSpecialTests()
})
specialBack.addEventListener('click', () => {
  showMenu()
})
specialListBtn.addEventListener('click', () => {
  renderSpecialList()
})
specialReplay.addEventListener('click', () => {
  scene.replaySpecialTest()
})

function closeSpecialTests(): void {
  specialPanel.hidden = true
  specialActive = false
}

function showMenu(): void {
  if (state.caseActive || scene.isAnkleCase() || scene.isStudyCase() || scene.isKneeCase()) {
    scene.exitAnkleCase()
    scene.exitStudyCase()
    scene.exitKneeCase()
    state.caseActive = false
    state.caseTyping = false
    state.caseKind = 'ankle'
    appliedFocusId = ''
    document.documentElement.classList.remove('ankle-case', 'study-quiet', 'case-learn', 'book-read')
    caseReplay.textContent = 'Replay the roll'
    targetWord.classList.remove('is-long')
    syncBookRead()
  }
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.playing = false
  state.revealing = false
  state.missed = false
  casePanel.hidden = true
  closeSpecialTests()
  menuOverlay.hidden = false
  playHud.hidden = true
  viewPanel.hidden = true
  viewPanel.classList.remove('is-expanded')
  clearPickStack()
  chromeTop.hidden = true
  chromeTop.classList.remove('is-view', 'is-sheet')
  chromeTop.setAttribute('hidden', '')
  setMenuSheet(false)
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  hiddenInput.value = ''
  blurQuizInput()
  statusEl.style.display = 'none'
  syncFooterTips()
  syncSkipButton()
  scene.clearTarget()
  scene.setSubject(state.subject)
  scene.showMenuView()
  renderMenuFilters()
  updatePoolCount()
  syncSportQuizClass()
  paintRevision()
  syncFramingInsetsNow()
}

const REVISION_KEY = 'anatomy-3d-revision'

function loadRevision(): RevisionState {
  try {
    return parseRevision(localStorage.getItem(REVISION_KEY))
  } catch {
    return { done: [], resume: null }
  }
}

function saveRevision(next: RevisionState): void {
  try {
    localStorage.setItem(REVISION_KEY, JSON.stringify(next))
  } catch {
    /* private mode */
  }
}

function paintRevision(): void {
  const saved = loadRevision()
  document.querySelectorAll<HTMLButtonElement>('[data-revision]').forEach((btn) => {
    const id = btn.dataset.revision
    if (!id) return
    const face = activityFace(saved, id as RevisionId)
    const label = btn.querySelector('.module-btn-label')
    if (label) label.textContent = face.label
    btn.classList.toggle('module-btn--done', face.done)
    const mark = btn.querySelector<HTMLElement>('.module-done')
    if (mark) mark.hidden = !face.done
    const base = id.endsWith('quiz') ? 'Quiz' : 'Learn'
    const name = face.label === 'Continue' ? 'Continue' : face.done ? `${base}, finished` : base
    btn.setAttribute('aria-label', name)
    if (!id.endsWith('quiz')) {
      const row = btn.closest<HTMLElement>('.module-row')
      row?.classList.toggle('is-learned', face.done)
      row?.classList.toggle('is-continue', face.label === 'Continue')
    }
  })
}

function clampIndex(index: number, total: number): number {
  if (!Number.isFinite(index) || total <= 0) return 0
  return Math.max(0, Math.min(Math.floor(index), total - 1))
}

function syncSportQuizClass(): void {
  const on = state.caseActive && state.casePhase === 'quiz' && state.caseKind === 'actions'
  document.documentElement.classList.toggle('sport-quiz', on)
}

/** Reusable reading layout. Later Sport performance topics can join this set. */
const BOOK_READ_CASES = new Set<CaseKind>(['demands', 'faster', 'stronger', 'lasting', 'changing', 'recovering'])

function isBookCase(kind: CaseKind = state.caseKind): boolean {
  return BOOK_READ_CASES.has(kind)
}

function bookLessonTitle(kind: CaseKind = state.caseKind): string {
  if (kind === 'demands') return 'The demands of the sport'
  if (kind === 'faster') return 'Getting faster'
  if (kind === 'stronger') return 'Getting stronger and more powerful'
  if (kind === 'lasting') return 'Lasting longer'
  if (kind === 'changing') return 'Changing direction'
  if (kind === 'recovering') return 'Recovering well'
  return ''
}

function syncBookRead(): void {
  const was = document.documentElement.classList.contains('book-read')
  const on = state.caseActive && isBookCase()
  document.documentElement.classList.toggle('book-read', on)
  bookMast.hidden = !on
  if (was !== on) requestAnimationFrame(() => scene.refreshSurface())
  if (on) {
    bookLesson.textContent = bookLessonTitle()
    const total = state.casePhase === 'learn' ? caseLearnTotal() : caseQuizTotal()
    const shown =
      state.casePhase === 'learn'
        ? Math.min(state.caseLearnIndex + 1, total)
        : state.finished
          ? total
          : Math.min(state.caseQuizIndex + 1, total)
    bookProgress.textContent = total > 0 ? `${shown} of ${total}` : ''
  }
  syncChromeTheme()
}

function syncRevision(): void {
  if (!state.caseActive) return
  const phase = state.casePhase
  const total = phase === 'learn' ? caseLearnTotal() : caseQuizTotal()
  const index = phase === 'learn' ? state.caseLearnIndex : state.finished ? total : state.caseQuizIndex
  saveRevision(noteRevision(loadRevision(), revisionId(state.caseKind, phase), index, total, phase))
}

function openCase(kind: CaseKind, phase: 'learn' | 'quiz'): void {
  const id = revisionId(kind, phase)
  const saved = loadRevision()
  const face = activityFace(saved, id)
  const index = face.label === 'Continue' ? (saved.resume?.index ?? 0) : 0
  if (kind === 'ankle') void startAnkleCase(phase, index)
  else if (kind === 'high-ankle') void startHighAnkleCase(phase, index)
  else if (kind === 'achilles') void startAchillesCase(phase, index)
  else if (kind === 'lisfranc') void startLisfrancCase(phase, index)
  else if (kind === 'acl') void startAclCase(phase, index)
  else void startStudyCase(kind, phase, index)
}


type StructureKind = 'bone' | 'muscle' | 'cartilage' | 'tissue' | 'attachment'

type PickEntry = {
  kind: StructureKind
  id: string
  displayName: string
  regionLabel: string
  meshNames: string[]
}

function buildPickIndex(): Map<string, PickEntry> {
  const map = new Map<string, PickEntry>()
  const add = (entry: PickEntry) => {
    for (const name of entry.meshNames) {
      const prev = map.get(name)
      // Prefer the more specific entry when a mesh belongs to a group
      // (e.g. metacarpal3 over the combined "metacarpals").
      if (!prev || entry.meshNames.length < prev.meshNames.length) {
        map.set(name, entry)
      }
    }
  }
  for (const b of AXIAL_BONES) {
    add({
      kind: 'bone',
      id: b.id,
      displayName: b.displayName,
      regionLabel: REGION_LABEL[b.region],
      meshNames: b.meshNames,
    })
  }
  for (const m of MUSCLES) {
    add({
      kind: 'muscle',
      id: m.id,
      displayName: m.displayName,
      regionLabel: MUSCLE_REGION_LABEL[m.region],
      meshNames: m.meshNames,
    })
  }
  for (const c of CARTILAGE) {
    add({
      kind: 'cartilage',
      id: c.id,
      displayName: c.displayName,
      regionLabel: CARTILAGE_REGION_LABEL[c.region],
      meshNames: c.meshNames,
    })
  }
  for (const m of allViewMuscles()) {
    if (MUSCLES.some((row) => row.id === m.id)) continue
    add({
      kind: 'muscle',
      id: m.id,
      displayName: m.displayName,
      regionLabel: VIEW_MUSCLE_REGION_LABEL[m.region],
      meshNames: m.meshNames,
    })
  }
  for (const row of TISSUE) {
    add({
      kind: 'tissue',
      id: row.id,
      displayName: row.displayName,
      regionLabel: TISSUE_REGION_LABEL[row.region],
      meshNames: row.meshNames,
    })
  }
  for (const row of HIP_ATTACHMENTS) {
    add({
      kind: 'attachment',
      id: row.id,
      displayName: `${row.muscleName} — ${row.siteName}`,
      regionLabel: attachmentRegionLabel(row),
      meshNames: [...row.meshNames],
    })
  }
  return map
}

const pickIndex = buildPickIndex()

type ListEntry = PickEntry & { aliases: string[]; hay: string; tissueKind?: TissueKind }

function normalizeSearch(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function buildListEntries(): ListEntry[] {
  const out: ListEntry[] = []
  const add = (entry: PickEntry, aliases: string[], tissueKind?: TissueKind) => {
    out.push({
      ...entry,
      aliases,
      tissueKind,
      hay: normalizeSearch([entry.displayName, entry.id, entry.regionLabel, ...aliases].join(' ')),
    })
  }
  for (const b of AXIAL_BONES) {
    add(
      {
        kind: 'bone',
        id: b.id,
        displayName: b.displayName,
        regionLabel: REGION_LABEL[b.region],
        meshNames: b.meshNames,
      },
      b.aliases,
    )
  }
  for (const m of MUSCLES) {
    add(
      {
        kind: 'muscle',
        id: m.id,
        displayName: m.displayName,
        regionLabel: MUSCLE_REGION_LABEL[m.region],
        meshNames: m.meshNames,
      },
      m.aliases,
    )
  }
  for (const c of CARTILAGE) {
    add(
      {
        kind: 'cartilage',
        id: c.id,
        displayName: c.displayName,
        regionLabel: CARTILAGE_REGION_LABEL[c.region],
        meshNames: c.meshNames,
      },
      c.aliases,
    )
  }
  for (const m of allViewMuscles()) {
    if (MUSCLES.some((row) => row.id === m.id)) continue
    add(
      {
        kind: 'muscle',
        id: m.id,
        displayName: m.displayName,
        regionLabel: VIEW_MUSCLE_REGION_LABEL[m.region],
        meshNames: m.meshNames,
      },
      m.aliases,
    )
  }
  for (const row of TISSUE) {
    add(
      {
        kind: 'tissue',
        id: row.id,
        displayName: row.displayName,
        regionLabel: TISSUE_REGION_LABEL[row.region],
        meshNames: row.meshNames,
      },
      row.aliases,
      row.kind,
    )
  }
  for (const row of HIP_ATTACHMENTS) {
    const aliases = [row.muscleName, row.siteName]
    for (const item of row.prompts) aliases.push(...item.aliases)
    add(
      {
        kind: 'attachment',
        id: row.id,
        displayName: `${row.muscleName} — ${row.siteName}`,
        regionLabel: attachmentRegionLabel(row),
        meshNames: [...row.meshNames],
      },
      aliases,
    )
  }
  return out
}

const listEntries = buildListEntries()
const listEntryByKey = new Map(listEntries.map((e) => [`${e.kind}:${e.id}`, e]))

const LIST_GROUPS: { key: string; label: string; take: (entry: ListEntry) => boolean }[] = [
  { key: 'bone', label: 'Bones', take: (entry) => entry.kind === 'bone' },
  { key: 'muscle', label: 'Muscles', take: (entry) => entry.kind === 'muscle' },
  { key: 'attachment', label: 'Attachments', take: (entry) => entry.kind === 'attachment' },
  { key: 'cartilage', label: 'Cartilage', take: (entry) => entry.kind === 'cartilage' },
  { key: 'ligament', label: 'Ligaments', take: (entry) => entry.kind === 'tissue' && entry.tissueKind === 'ligament' },
  { key: 'tissue', label: 'Tissue', take: (entry) => entry.kind === 'tissue' && entry.tissueKind !== 'ligament' },
]

let viewSearchQuery = ''
let listSelectionKey = ''

function entryMatches(entry: ListEntry, q: string): boolean {
  if (!q) return true
  return entry.hay.includes(q)
}

function renderViewList(): void {
  const q = normalizeSearch(viewSearchQuery)
  const groups = LIST_GROUPS.map((g) => ({
    ...g,
    items: listEntries.filter((e) => g.take(e) && entryMatches(e, q)),
  })).filter((g) => {
    if (g.items.length === 0) return false
    if (g.key === 'attachment') return viewSubjectFilter === 'attachments' || q.length > 0
    return !(viewSubjectFilter === 'attachments' && q.length === 0)
  })

  if (groups.length === 0) {
    viewList.innerHTML = '<p class="view-list-empty">No matches</p>'
    return
  }

  viewList.innerHTML = groups
    .map((g) => {
      const rows = g.items
        .map((e) => {
          const key = `${e.kind}:${e.id}`
          const on = key === listSelectionKey
          return `<button type="button" class="view-list-row${on ? ' view-list-row--on' : ''}" role="option" aria-selected="${on}" data-list-kind="${e.kind}" data-list-id="${escapeHtml(e.id)}">${escapeHtml(e.displayName)}</button>`
        })
        .join('')
      return `<section class="view-list-group"><h3 class="view-list-heading">${g.label} <span>${g.items.length}</span></h3><div class="view-list-rows">${rows}</div></section>`
    })
    .join('')
}

function highlightViewList(sel: ViewSelection | null): void {
  listSelectionKey = sel ? `${sel.kind}:${sel.id}` : ''
  renderViewList()
}

function revealStructureFromList(entry: ListEntry): void {
  let filtersChanged = false
  if (entry.kind === 'attachment' && viewSubjectFilter !== 'attachments') {
    viewSubjectFilter = 'attachments'
    filtersChanged = true
  }
  if (entry.kind !== 'attachment' && viewSubjectFilter === 'attachments') {
    viewSubjectFilter = 'both'
    filtersChanged = true
  }
  if (entry.kind === 'muscle' && viewSubjectFilter === 'bones') {
    viewSubjectFilter = 'both'
    filtersChanged = true
  }
  if (entry.kind === 'bone' && viewSubjectFilter === 'muscles') {
    viewSubjectFilter = 'both'
    filtersChanged = true
  }
  if (entry.kind === 'cartilage' && !viewCartilageVisible) {
    viewCartilageVisible = true
    filtersChanged = true
  }
  if (entry.kind === 'tissue') {
    const tissueKind = TISSUE.find((row) => row.id === entry.id)?.kind
    if (tissueKind === 'ligament') {
      if (!viewLigamentsVisible) {
        viewLigamentsVisible = true
        filtersChanged = true
      }
    } else if (!viewTissueVisible) {
      viewTissueVisible = true
      filtersChanged = true
    }
  }
  if (entry.kind === 'muscle' && muscleLayerFilter !== 'all') {
    const hidden = entry.meshNames.some((n) => !muscleVisibleAtLayer(n, muscleLayerFilter))
    if (hidden) {
      muscleLayerFilter = 'all'
      filtersChanged = true
    }
  }
  if (filtersChanged) {
    scene.setViewDisplay({
      subjectFilter: viewSubjectFilter,
      muscleLayer: muscleLayerFilter,
      cartilageVisible: viewCartilageVisible,
      ligamentsVisible: viewLigamentsVisible,
      tissueVisible: viewTissueVisible,
      landmarksVisible: viewLandmarksVisible,
    })
    syncViewFilterButtons()
  }
  const sel: ViewSelection = {
    kind: entry.kind,
    id: entry.id,
    displayName: entry.displayName,
    regionLabel: entry.regionLabel,
    meshNames: entry.meshNames,
    side: null,
    clickedMesh: entry.meshNames[0] ?? entry.id,
  }
  commitViewSelection([sel], 0)
}

function meshSide(name: string): ViewSide | null {
  if (name.startsWith('vertebra_')) return null
  if (/_l\d+$/.test(name) || name.endsWith('_l')) return 'l'
  if (/_r\d+$/.test(name) || name.endsWith('_r')) return 'r'
  return null
}

type ViewSelection = PickEntry & { side: ViewSide | null; clickedMesh: string }

function factRow(term: string, value: string): string {
  return `<div class="view-fact"><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(value)}</dd></div>`
}

function tissueKindLabel(id: string): string {
  const kind = TISSUE.find((row) => row.id === id)?.kind
  if (kind === 'tendon') return 'Tendon'
  if (kind === 'fascia') return 'Fascia'
  return 'Ligament'
}

function syncSelectionOptionButtons(sel: ViewSelection | null): void {
  const show = Boolean(sel)
  viewOptions.hidden = !show
  if (!sel) return
  const focusOn = selectionMode === 'focus'
  const isolateOn = selectionMode === 'isolate'
  viewOptFocus.classList.toggle('view-filter-btn--on', focusOn)
  viewOptFocus.setAttribute('aria-pressed', focusOn ? 'true' : 'false')
  viewOptIsolate.classList.toggle('view-filter-btn--on', isolateOn)
  viewOptIsolate.setAttribute('aria-pressed', isolateOn ? 'true' : 'false')
  const canHide = sel.kind === 'muscle'
  viewOptHide.hidden = !canHide
  viewOptHide.textContent = selectionHidden ? 'Show' : 'Hide'
  viewOptHide.classList.toggle('view-filter-btn--on', selectionHidden)
  viewOptHide.setAttribute('aria-pressed', selectionHidden ? 'true' : 'false')
  viewOptHide.setAttribute('aria-label', selectionHidden ? 'Show the selected muscle' : 'Hide the selected muscle')
  const canAttach = selectionHasAttachments(sel)
  viewOptAttachments.hidden = !canAttach
  const attachmentsOn = selectionAttachmentsOn && canAttach
  viewOptAttachments.classList.toggle('view-filter-btn--on', attachmentsOn)
  viewOptAttachments.setAttribute('aria-pressed', attachmentsOn ? 'true' : 'false')
}

function renderViewPanel(sel: ViewSelection | null): void {
  if (!sel) {
    viewEmpty.hidden = false
    viewCard.hidden = true
    viewNote.hidden = true
    viewOptions.hidden = true
    viewPanelHandleLabel.textContent = 'Tap a structure'
    viewPanel.classList.remove('has-selection')
    highlightViewList(null)
    syncChromeTheme()
    return
  }
  viewEmpty.hidden = true
  viewCard.hidden = false
  viewPanel.classList.add('has-selection')
  const attachmentRow = sel.kind === 'attachment' ? hipAttachmentById(sel.id) : undefined
  const attachmentKind = attachmentRow && attachmentRole(attachmentRow) === 'insertion' ? 'Insertion' : 'Origin'
  viewKind.textContent =
    sel.kind === 'muscle'
      ? 'Muscle'
      : sel.kind === 'attachment'
        ? attachmentKind
        : sel.kind === 'cartilage'
          ? 'Cartilage'
          : sel.kind === 'tissue'
            ? tissueKindLabel(sel.id)
            : 'Bone'
  viewRegion.textContent = sel.regionLabel
  if (sel.side) {
    viewSide.hidden = false
    viewSide.textContent = sel.side === 'l' ? 'Left' : 'Right'
  } else {
    viewSide.hidden = true
    viewSide.textContent = ''
  }
  viewName.textContent = sel.displayName
  viewPanelHandleLabel.textContent = sel.displayName
  syncChromeTheme()

  if (sel.kind === 'muscle') {
    const info = getMuscleView(sel.id)
    viewDesc.textContent = info?.description ?? sel.displayName
    const parts: string[] = []
    for (const footprint of hipAttachmentsForMuscle(sel.id)) {
      const kind = attachmentRole(footprint) === 'insertion' ? 'Insertion' : 'Origin'
      parts.push(factRow(`${kind} on this model`, footprint.summary))
      if (footprint.limit) parts.push(factRow('Packed patch', footprint.limit))
    }
    if (info?.origin) parts.push(factRow('Origin', info.origin))
    if (info?.insertion) parts.push(factRow('Insertion', info.insertion))
    if (info?.action) parts.push(factRow('Action', info.action))
    if (info?.innervation) parts.push(factRow('Innervation', info.innervation))
    viewFacts.innerHTML = parts.join('')
    viewNote.hidden = !info
  } else if (sel.kind === 'attachment') {
    const row = attachmentRow
    const insertion = row ? attachmentRole(row) === 'insertion' : false
    viewDesc.textContent = row?.summary ?? sel.displayName
    const parts: string[] = []
    if (row) parts.push(factRow(row.prompts[0]?.ask === 'ligament' ? 'Ligament' : 'Muscle', row.muscleName))
    if (row) parts.push(factRow(insertion ? 'Insertion' : 'Origin', row.siteName))
    if (row?.limit) parts.push(factRow('Packed patch', row.limit))
    viewFacts.innerHTML = parts.join('')
    viewNote.hidden = true
  } else if (sel.kind === 'cartilage') {
    const info = getCartilageView(sel.id)
    viewDesc.textContent = info?.description ?? sel.displayName
    const parts: string[] = []
    if (info?.articulations) parts.push(factRow('Articulations', info.articulations))
    if (info?.features) parts.push(factRow('Notable features', info.features))
    viewFacts.innerHTML = parts.join('')
    viewNote.hidden = true
  } else if (sel.kind === 'tissue') {
    const info = getTissueView(sel.id)
    viewDesc.textContent = info?.description ?? sel.displayName
    const parts: string[] = []
    if (info?.attachments) parts.push(factRow('Attachments', info.attachments))
    if (info?.features) parts.push(factRow('Notable features', info.features))
    viewFacts.innerHTML = parts.join('')
    viewNote.hidden = true
  } else {
    const info = getBoneView(sel.id)
    viewDesc.textContent = info?.description ?? sel.displayName
    const parts: string[] = []
    if (info?.articulations) parts.push(factRow('Articulations', info.articulations))
    if (info?.features) parts.push(factRow('Notable features', info.features))
    viewFacts.innerHTML = parts.join('')
    viewNote.hidden = true
  }
  syncSelectionOptionButtons(sel)
  highlightViewList(sel)
}

function attachmentsFor(sel: ViewSelection): ViewAttachmentSite[] {
  if (sel.kind !== 'muscle') return []
  const info = getMuscleView(sel.id)
  if (!info) return []
  const side: ViewSide = sel.side ?? 'r'
  const sites = info.sitesForSide(side)
  const footprints = hipAttachmentsForMuscle(sel.id)
  if (footprints.length === 0) return sites
  return sites.filter((site) => {
    // The hip slice replaces the ischial/iliac origin marker only; a second
    // origin on another bone (short head of biceps femoris) keeps its marker.
    if (site.kind === 'origin' && site.boneMeshes.every((name) => name === 'sacrum' || name.startsWith('hip_'))) {
      return false
    }
    // A packed footprint replaces the marker sites of its kind when it covers
    // every site of that kind (both gastrocnemius heads, one supraspinatus
    // origin). A single part footprint (acromial deltoid) leaves the other
    // parts' markers in place.
    const rows = footprints.filter((row) => attachmentRole(row) === site.kind)
    if (rows.length === 0) return true
    const sitesOfKind = sites.filter((item) => item.kind === site.kind)
    return rows.length < sitesOfKind.length
  })
}

function footprintLabelsFor(sel: ViewSelection): { meshNames: string[]; text: string; kind: 'origin' | 'insertion' }[] {
  const labelFor = (row: HipAttachment, meshNames: string[]) => {
    const kind: 'origin' | 'insertion' = attachmentRole(row) === 'insertion' ? 'insertion' : 'origin'
    const word = kind === 'insertion' ? 'Insertion' : 'Origin'
    return { meshNames, text: `${word} · ${row.siteName}`, kind }
  }
  if (sel.kind === 'attachment') {
    const row = hipAttachmentById(sel.id)
    if (!row) return []
    return [labelFor(row, meshesToFrame(sel))]
  }
  if (sel.kind !== 'muscle') return []
  return hipAttachmentsForMuscle(sel.id).map((row) => {
    const names = row.meshNames.filter((name) => !sel.side || meshSide(name) === sel.side)
    return labelFor(row, names.length > 0 ? [...names] : [...row.meshNames])
  })
}

function selectionIdentity(sel: ViewSelection): string {
  return `${sel.kind}:${sel.id}:${sel.side ?? ''}`
}

function applyViewSelection(sel: ViewSelection | null): void {
  if (!sel || (activeViewSelection && selectionIdentity(sel) !== selectionIdentity(activeViewSelection))) {
    selectionHidden = false
  }
  activeViewSelection = sel
  renderViewPanel(sel)
  if (!sel) {
    scene.configureSelectionView({
      mode: selectionMode,
      hideSelected: false,
      showAttachments: true,
      keepNames: [],
    })
    scene.clearViewSelection()
    return
  }
  const showAttachments = selectionAttachmentsOn && selectionHasAttachments(sel)
  const frame = meshesToFrame(sel)
  const labels = showAttachments ? footprintLabelsFor(sel) : []
  const withFootprints =
    sel.kind === 'muscle'
      ? [...frame, ...labels.flatMap((label) => label.meshNames)]
      : frame
  scene.configureSelectionView({
    mode: selectionMode,
    hideSelected: selectionHidden && sel.kind === 'muscle',
    showAttachments,
    keepNames: isolateKeepNames(sel),
  })
  scene.setViewSelection(withFootprints, showAttachments ? attachmentsFor(sel) : [], labels)
}

function applySelectionOption(which: 'focus' | 'isolate' | 'hide' | 'attachments'): void {
  const sel = activeViewSelection
  if (!sel) return
  if (which === 'focus') selectionMode = selectionMode === 'focus' ? 'full' : 'focus'
  else if (which === 'isolate') selectionMode = selectionMode === 'isolate' ? 'full' : 'isolate'
  else if (which === 'hide') {
    if (sel.kind !== 'muscle') return
    selectionHidden = !selectionHidden
  } else selectionAttachmentsOn = !selectionAttachmentsOn
  applyViewSelection(sel)
  if ((which === 'focus' || which === 'isolate') && selectionMode !== 'full') {
    // Frame the muscle and its films, not the whole bone. The bones stay
    // visible, but the humerus must not zoom the belly down to an edge.
    const names = meshesToFrame(sel)
    syncFramingInsetsNow()
    scene.frameViewSelection(names, catalogViewFor(sel.kind, sel.id))
    scheduleFramingSync()
  }
}

function selectionKey(sel: { id: string; side: ViewSide | null }): string {
  return `${sel.id}:${sel.side ?? ''}`
}

/** Frame the clicked side only, so a bilateral muscle does not pull the camera out to both thighs. */
function meshesToFrame(sel: ViewSelection): string[] {
  let names = sel.meshNames
  if (sel.kind === 'muscle') {
    for (const row of hipAttachmentsForMuscle(sel.id)) names = [...names, ...row.meshNames]
  }
  if (!sel.side) return names
  const same = names.filter((n) => meshSide(n) === sel.side || meshSide(n) === null)
  return same.length > 0 ? same : [sel.clickedMesh]
}

function hitToSelection(meshName: string): ViewSelection | null {
  const entry = pickIndex.get(meshName)
  if (!entry) return null
  return { ...entry, side: meshSide(meshName), clickedMesh: meshName }
}

/** Collapse ray hits to unique catalog id + side, front to back. */
function stackFromHits(hits: { meshName: string }[]): ViewSelection[] {
  const stack: ViewSelection[] = []
  const seen = new Set<string>()
  for (const hit of hits) {
    const sel = hitToSelection(hit.meshName)
    if (!sel) continue
    const key = selectionKey(sel)
    if (seen.has(key)) continue
    seen.add(key)
    stack.push(sel)
  }
  return stack
}

const CYCLE_PX = 24
let pickStack: ViewSelection[] = []
let viewSubjectFilter: ViewSubjectFilter = 'both'
let muscleLayerFilter: MuscleLayerFilter = 'all'
let viewCartilageVisible = true
let viewLigamentsVisible = true
/** Tendons and fascia. Ligaments have their own chip. */
let viewTissueVisible = true
/** Amber bone-landmark discs in Attachments. On keeps the current view. */
let viewLandmarksVisible = true
let viewSettingsOpen = false
/** Focus is the shipped dimmed surroundings. Full leaves them solid. Isolate hides the rest. */
let selectionMode: SelectionViewMode = 'focus'
let selectionHidden = false
let selectionAttachmentsOn = true
let activeViewSelection: ViewSelection | null = null

function viewFiltersAtDefaults(): boolean {
  return (
    viewSubjectFilter === 'both' &&
    muscleLayerFilter === 'all' &&
    viewCartilageVisible &&
    viewLigamentsVisible &&
    viewTissueVisible &&
    viewLandmarksVisible
  )
}

function viewSheetOpen(): boolean {
  return state.viewing && (viewSettingsOpen || viewPanel.classList.contains('has-selection'))
}

/** Phone hides the filter dock until the settings button opens it. */
function syncViewChrome(): void {
  const phone = window.matchMedia('(max-width: 900px)').matches
  viewSettings.hidden = !(state.viewing && phone)
  viewSettings.setAttribute('aria-expanded', viewSettingsOpen ? 'true' : 'false')
  viewSettings.classList.toggle('is-dirty', !viewFiltersAtDefaults())
  if (!state.viewing) {
    viewSettingsOpen = false
    viewFilters.classList.remove('is-open')
    viewSettings.setAttribute('aria-expanded', 'false')
    return
  }
  if (!phone) {
    viewFilters.hidden = false
    viewFilters.classList.remove('is-open')
    return
  }
  viewFilters.hidden = !viewSettingsOpen
  viewFilters.classList.toggle('is-open', viewSettingsOpen)
}

function syncViewFilterButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-view-subject]').forEach((btn) => {
    const on = btn.dataset.viewSubject === viewSubjectFilter
    btn.classList.toggle('view-filter-btn--on', on)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
  })
  document.querySelectorAll<HTMLButtonElement>('[data-view-layer]').forEach((btn) => {
    const on = btn.dataset.viewLayer === muscleLayerFilter
    btn.classList.toggle('view-filter-btn--on', on)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
  })
  const musclesOn = viewSubjectFilter === 'both' || viewSubjectFilter === 'muscles'
  viewLayerGroup.classList.toggle('is-disabled', !musclesOn)
  viewLayerGroup.setAttribute('aria-disabled', musclesOn ? 'false' : 'true')
  btnViewCartilage.classList.toggle('view-filter-btn--on', viewCartilageVisible)
  btnViewCartilage.setAttribute('aria-pressed', viewCartilageVisible ? 'true' : 'false')
  btnViewLigaments.classList.toggle('view-filter-btn--on', viewLigamentsVisible)
  btnViewLigaments.setAttribute('aria-pressed', viewLigamentsVisible ? 'true' : 'false')
  btnViewTissue.classList.toggle('view-filter-btn--on', viewTissueVisible)
  btnViewTissue.setAttribute('aria-pressed', viewTissueVisible ? 'true' : 'false')
  btnViewLandmarks.classList.toggle('view-filter-btn--on', viewLandmarksVisible)
  btnViewLandmarks.setAttribute('aria-pressed', viewLandmarksVisible ? 'true' : 'false')
  viewSettings.classList.toggle('is-dirty', !viewFiltersAtDefaults())
}

function applyViewDisplay(): void {
  scene.setViewDisplay({
    subjectFilter: viewSubjectFilter,
    muscleLayer: muscleLayerFilter,
    cartilageVisible: viewCartilageVisible,
    ligamentsVisible: viewLigamentsVisible,
    tissueVisible: viewTissueVisible,
    landmarksVisible: viewLandmarksVisible,
  })
  syncViewFilterButtons()
  if (state.viewing && !scene.viewSelectionVisible()) {
    applyViewSelection(null)
    clearPickStack()
  }
}

/** Attachments with nothing picked frames the packed hip origins, one side. */
function framePackedHipOrigins(face: AnatomicalView = 'lateral'): void {
  syncFramingInsetsNow()
  const hipMeshes = HIP_ATTACHMENTS.filter((row) => attachmentRegionLabel(row) === 'HIP').flatMap((row) => [
    ...row.meshNames,
  ])
  scene.frameViewSelection(hipMeshes, face)
  scheduleFramingSync()
}

let pickStackIndex = -1
let lastPickX = 0
let lastPickY = 0
let hasLastPick = false

function clearPickStack(): void {
  pickStack = []
  pickStackIndex = -1
  hasLastPick = false
  viewPickChips.replaceChildren()
  viewPickStack.hidden = true
}

function chipLabel(sel: ViewSelection): string {
  if (!sel.side) return sel.displayName
  return `${sel.displayName} · ${sel.side === 'l' ? 'L' : 'R'}`
}

function renderPickStack(stack: ViewSelection[], index: number): void {
  if (stack.length <= 1) {
    viewPickChips.replaceChildren()
    viewPickStack.hidden = true
    return
  }
  viewPickStack.hidden = false
  const html = stack
    .map((sel, i) => {
      const on = i === index
      return `<button type="button" class="view-pick-chip${on ? ' view-pick-chip--on' : ''}" data-stack-index="${i}" aria-pressed="${on}" role="listitem">${escapeHtml(chipLabel(sel))}</button>`
    })
    .join('')
  viewPickChips.innerHTML = html
}

function commitViewSelection(stack: ViewSelection[], index: number, clientX?: number, clientY?: number): void {
  const sel = stack[index]
  if (!sel) return
  pickStack = stack
  pickStackIndex = index
  if (clientX != null && clientY != null) {
    lastPickX = clientX
    lastPickY = clientY
    hasLastPick = true
  }
  applyViewSelection(sel)
  if (!viewPanel.classList.contains('is-expanded')) {
    // Auto-open the sheet on a new selection so the copy is readable.
    viewPanel.classList.add('is-expanded')
    viewPanelToggle.setAttribute('aria-expanded', 'true')
  }
  syncFramingInsetsNow()
  scene.frameViewSelection(meshesToFrame(sel), catalogViewFor(sel.kind, sel.id))
  renderPickStack(stack, index)
  scheduleFramingSync()
}

function onViewPick(clientX: number, clientY: number): void {
  // After the camera eases to a selection, the same screen point is a
  // different ray. Cycle the saved stack instead of re-casting.
  if (hasLastPick && pickStack.length > 1 && pickStackIndex >= 0) {
    const dx = clientX - lastPickX
    const dy = clientY - lastPickY
    if (dx * dx + dy * dy <= CYCLE_PX * CYCLE_PX) {
      const next = (pickStackIndex + 1) % pickStack.length
      commitViewSelection(pickStack, next, clientX, clientY)
      return
    }
  }
  const hits = scene.pickAllAt(clientX, clientY)
  const stack = stackFromHits(hits)
  if (stack.length === 0) {
    applyViewSelection(null)
    clearPickStack()
    return
  }
  commitViewSelection(stack, 0, clientX, clientY)
}

async function startView(): Promise<void> {
  void unlockAudio()
  if (state.caseActive || scene.isAnkleCase() || scene.isStudyCase() || scene.isKneeCase()) {
    scene.exitAnkleCase()
    scene.exitStudyCase()
    scene.exitKneeCase()
    state.caseActive = false
    state.caseTyping = false
    appliedFocusId = ''
    document.documentElement.classList.remove('ankle-case', 'study-quiet', 'case-learn', 'book-read')
    casePanel.hidden = true
  }
  closeSpecialTests()
  statusEl.style.display = ''
  statusEl.classList.remove('error')
  statusEl.textContent = 'Loading study model…'
  state.playing = false
  state.revealing = false
  state.missed = false
  state.viewing = true
  hiddenInput.value = ''
  blurQuizInput()
  menuOverlay.hidden = true
  playHud.hidden = true
  sideViews.hidden = true
  chromeTop.hidden = false
  chromeTop.removeAttribute('hidden')
  chromeTop.classList.add('is-view')
  setMenuSheet(false)
  syncChromeContext()
  syncFooterTips()
  viewFilters.classList.remove('is-quiz')
  syncViewFilterButtons()
  syncLookButtons()
  viewPanel.hidden = false
  viewPanel.classList.remove('is-expanded')
  viewPanelToggle.setAttribute('aria-expanded', 'false')
  clearPickStack()
  selectionMode = 'focus'
  selectionHidden = false
  selectionAttachmentsOn = true
  applyViewSelection(null)
  syncViewChrome()
  try {
    await scene.enterView()
    scene.setViewDisplay({
    subjectFilter: viewSubjectFilter,
    muscleLayer: muscleLayerFilter,
    cartilageVisible: viewCartilageVisible,
    ligamentsVisible: viewLigamentsVisible,
    tissueVisible: viewTissueVisible,
    landmarksVisible: viewLandmarksVisible,
  })
    await scene.ensureViewDrawnOrigins()
  } catch (err) {
    console.error(err)
    statusEl.classList.add('error')
    statusEl.textContent = 'Failed to load study model'
    return
  }
  if (!state.viewing) return
  statusEl.style.display = 'none'
  syncFramingInsetsNow()
}

function levelsForMode(mode: PlayMode): Level[] {
  if (mode === 'combined') return [...LEVEL_ORDER]
  return [mode]
}

async function startSession(): Promise<void> {
  const pool = filteredPool()
  if (pool.length === 0) return
  void unlockAudio()

  let queue = shuffle(pool)
  if (state.sessionCount > 0 && queue.length > state.sessionCount) {
    queue = queue.slice(0, state.sessionCount)
  }

  state.playing = true
  state.levels = levelsForMode(state.mode)
  state.levelIndex = 0
  state.queue = queue
  state.index = 0
  state.promptIndex = 0
  state.typed = ''
  state.revealing = false
  state.missed = false
  state.correct = 0
  state.attempts = 0
  state.finished = false
  hiddenInput.value = ''

  menuOverlay.hidden = true
  playHud.hidden = false
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  setMenuSheet(false)
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  syncLookButtons()
  sideViews.hidden = true
  promptBlock.classList.remove('is-choice', 'is-revealing')
  updateHud()
  // Raise the native keyboard in this user gesture, before any model-load
  // await, which would drop iOS's permission to show it.
  focusInput()

  if (state.subject === 'muscles') {
    statusEl.style.display = ''
    statusEl.textContent = 'Loading muscles…'
    await scene.setSubjectAsync('muscles')
    statusEl.style.display = 'none'
  } else if (state.subject === 'ligaments') {
    statusEl.style.display = ''
    statusEl.textContent = 'Loading ligaments…'
    await scene.setSubjectAsync('ligaments')
    statusEl.style.display = 'none'
  } else if (state.subject === 'attachments' || state.subject === 'landmarks') {
    statusEl.style.display = ''
    statusEl.textContent = state.subject === 'landmarks' ? 'Loading landmarks…' : 'Loading attachments…'
    await scene.setSubjectAsync(state.subject)
    statusEl.style.display = 'none'
  } else {
    scene.setSubject('bones')
    statusEl.style.display = 'none'
  }

  if (!state.playing) return
  applyTarget()
  updateHud()
  focusInput()
}

async function onCorrect(): Promise<void> {
  const bone = current()
  if (!bone || state.revealing) return
  state.missed = false
  state.revealing = true
  state.correct += 1
  state.attempts += 1
  playCorrectChime()
  hiddenInput.value = ''
  updateHud()
  await wait(900)
  state.revealing = false
  state.missed = false
  state.typed = ''
  hiddenInput.value = ''
  const answered = current()
  if (answered?.prompts && state.promptIndex < answered.prompts.length - 1) {
    state.promptIndex += 1
    applyTarget()
    updateHud()
    focusInput()
    return
  }
  state.promptIndex = 0
  state.index += 1

  if (state.index >= state.queue.length) {
    if (state.levelIndex < state.levels.length - 1) {
      state.levelIndex += 1
      state.index = 0
      state.promptIndex = 0
      applyTarget()
      updateHud()
      focusInput()
      return
    }
    state.finished = true
    blurQuizInput()
    updateHud()
    return
  }
  applyTarget()
  updateHud()
  focusInput()
}

function onChar(ch: string): void {
  void unlockAudio()
  if (state.caseActive) {
    onCaseChar(ch)
    return
  }
  if (!state.playing) return
  if (state.finished) {
    showMenu()
    return
  }
  if (state.revealing) return
  const bone = current()
  if (!bone) return
  if (drillAnswerMode() === 'choice') return
  state.typed += ch
  if (firstWrongIndex(state.typed, acceptedNames(bone)) >= 0) playWrongTick()
  else playKeyTap()
  updateHud()
  if (entryMatchesTyped(bone, state.typed)) void onCorrect()
}

function advanceBone(): void {
  state.revealing = false
  state.missed = false
  state.typed = ''
  hiddenInput.value = ''
  const answered = current()
  if (answered?.prompts && state.promptIndex < answered.prompts.length - 1) {
    state.promptIndex += 1
    applyTarget()
    updateHud()
    focusInput()
    return
  }
  state.promptIndex = 0
  state.index += 1
  if (state.index >= state.queue.length) {
    if (state.levelIndex < state.levels.length - 1) {
      state.levelIndex += 1
      state.index = 0
      state.promptIndex = 0
      applyTarget()
      updateHud()
      focusInput()
      return
    }
    state.finished = true
    blurQuizInput()
    updateHud()
    return
  }
  applyTarget()
  updateHud()
  focusInput()
}

function onConfirmAnswer(): void {
  void unlockAudio()
  if (state.revealing && state.missed) {
    if (state.caseActive) advanceCaseQuiz()
    else advanceBone()
    return
  }
  if (state.caseActive) {
    onCaseConfirm()
    return
  }
  if (!state.playing) return
  if (state.finished) {
    showMenu()
    return
  }
  if (drillAnswerMode() === 'choice') {
    if (state.missed) advanceBone()
    return
  }
  if (state.revealing) return
  const bone = current()
  if (!bone) return
  if (entryMatchesTyped(bone, state.typed, 'confirm')) {
    void onCorrect()
    return
  }
  if (!typedRowReady(state.typed, preferredAnswer(bone), acceptedNames(bone))) {
    notePartialType()
    return
  }
  if (compactLetters(state.typed) && firstWrongIndex(state.typed, acceptedNames(bone)) >= 0) {
    state.attempts += 1
    state.revealing = true
    state.missed = true
    state.typed = ''
    hiddenInput.value = ''
    updateHud()
    focusInputNow()
  }
}

function onBackspace(): void {
  if (state.caseActive) {
    if (!state.caseTyping || state.revealing || state.finished) return
    state.typed = state.typed.slice(0, -1)
    updateHud()
    return
  }
  if (!state.playing || state.revealing || state.finished) return
  state.typed = state.typed.slice(0, -1)
  updateHud()
}

function sportTypeItActive(): boolean {
  if (!state.caseActive || state.casePhase !== 'quiz') return false
  if (state.caseKind !== 'actions') return false
  if (state.finished || state.revealing) return false
  const step = currentCaseStep()
  return step?.kind === 'type'
}

/** Hide Skip while the menu is up, the answer is showing, or the session is over. */
function choiceAnswerVisible(): boolean {
  if (!state.caseActive || state.casePhase !== 'quiz') return false
  const step = currentCaseStep()
  if (!step || quizAnswerMode(step) !== 'choice') return false
  return state.revealing || wrongChoice.length > 0
}

function notePartialType(): void {
  glossLine.textContent = 'Finish the word, then check.'
  glossLine.classList.add('show')
  glossLine.classList.remove('is-wrong', 'is-correct')
}

function letterCountOf(answer: string): number {
  return [...answer].filter((ch) => !/\s/.test(ch)).length
}

/** Check is ready once a wrong letter is in, or the shown row is full. */
function typedRowReady(typed: string, answer: string, names: readonly string[]): boolean {
  if (compactLetters(typed).length <= 0) return false
  if (firstWrongIndex(typed, [...names]) >= 0) return true
  return compactLetters(typed).length >= letterCountOf(answer)
}

function bookReadActive(): boolean {
  return document.documentElement.classList.contains('book-read')
}

/** A finished alias or a finished reject. A prefix of either is still partial. */
function caseWordSettled(typed: string): boolean {
  return caseTypeContrast(typed, 'confirm') != null || caseTypeMatches(typed, 'confirm')
}

/** Lab keeps Check ready on a wrong letter. Book-read waits for a finished word. */
function caseCheckReady(typed: string, answer: string, names: readonly string[]): boolean {
  if (!bookReadActive()) return typedRowReady(typed, answer, names)
  return bookCheckReady(compactLetters(typed).length, letterCountOf(answer), caseWordSettled(typed))
}

function syncSkipButton(): void {
  const show =
    state.playing &&
    !playHud.hidden &&
    !state.revealing &&
    !state.finished &&
    !choiceAnswerVisible() &&
    !(state.caseActive && state.casePhase === 'learn')
  skipBtn.hidden = !show
  skipBtn.disabled = !show
  skipBtn.textContent = skipButtonLabel({
    touch: touchQuiz,
    width: window.innerWidth,
    height: window.innerHeight,
    sportTypeIt: sportTypeItActive(),
  })
  syncCheckButton()
  syncTypeChoices()
}

let shookForMiss = false

function syncCheckButton(): void {
  const waiting = state.missed && state.playing && !state.finished
  const step = state.caseActive && state.casePhase === 'quiz' ? currentCaseStep() : null
  const mode = step ? quizAnswerMode(step) : drillAnswerMode()
  const desktopType = !touchQuiz && mode === 'type' && state.playing && !state.finished && !(state.caseActive && state.casePhase === 'learn')
  const bone = current()
  const answer = step && step.kind === 'type' ? step.official : bone ? preferredAnswer(bone) : ''
  const names = step && step.kind === 'type' ? [step.official, ...step.aliases] : bone ? acceptedNames(bone) : []
  const ready = step && step.kind === 'type'
    ? caseCheckReady(state.typed, answer, names)
    : typedRowReady(state.typed, answer, names)
  checkBtn.hidden = !(waiting || desktopType)
  checkBtn.disabled = desktopType && !waiting && !ready
  checkBtn.textContent = waiting ? 'Next' : 'Check'
  promptBlock.classList.toggle('is-missed', waiting)
  if (waiting && !shookForMiss) {
    shookForMiss = true
    promptBlock.classList.remove('is-shaking')
    void promptBlock.offsetWidth
    promptBlock.classList.add('is-shaking')
  }
  if (!waiting) shookForMiss = false
}

let shownChoices: string[] = []
let wrongChoice = ''
let choiceStepKey = ''
let choiceMarkupKey = ''

function currentTypeChoiceStep(): { id: string; official: string; choices?: readonly string[] } | null {
  if (!state.caseActive && state.playing && !state.finished) {
    const entry = current()
    const item = activePrompt(entry)
    if (!entry || !item || promptMode(item) !== 'choice') return null
    return { id: `${entry.id}:${item.ask}`, official: item.official, choices: item.choices }
  }
  if (!state.caseActive || state.casePhase !== 'quiz' || state.finished) return null
  const step = currentCaseStep()
  if (!step || step.kind !== 'type' || !step.choices || step.choices.length === 0) return null
  if (state.revealing && quizAnswerMode(step) !== 'choice') return null
  return step
}

/** Choices sit under the prompt on long type-it items. Short names leave the list empty. */
function syncTypeChoices(): void {
  const step = currentTypeChoiceStep()
  const key = step ? `${state.caseKind}:${step.id}` : ''
  if (key !== choiceStepKey) {
    choiceStepKey = key
    wrongChoice = ''
  }
  if (!step) {
    choiceMarkupKey = ''
    shownChoices = []
    typeChoices.hidden = true
    typeChoices.replaceChildren()
    promptBlock.classList.remove('has-choices')
    return
  }
  const ordered = orderTypeChoices(step.id, step.choices ?? [], step.official)
  shownChoices = ordered
  const shown = state.revealing || wrongChoice.length > 0
  const markupKey = `${key}|${wrongChoice}|${shown ? 'shown' : 'open'}|${ordered.join('\n')}`
  promptBlock.classList.add('has-choices')
  typeChoices.hidden = false
  if (markupKey === choiceMarkupKey) return
  choiceMarkupKey = markupKey
  typeChoices.replaceChildren(
    ...ordered.map((text, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'type-choice'
      if (wrongChoice && text === wrongChoice) button.classList.add('is-wrong')
      if (shown && choiceIsOfficial(text, step.official)) button.classList.add('is-shown')
      button.disabled = shown && !choiceIsOfficial(text, step.official)
      button.dataset.index = String(index)
      button.textContent = text
      return button
    }),
  )
}

function onTypeChoice(choice: string): void {
  if (state.finished || state.revealing) return
  const attachment = !state.caseActive ? activePrompt(current()) : null
  const step = attachment ? null : caseTypeStep()
  const official = attachment?.official ?? step?.official
  if (!official) return
  if (attachment) {
    if (promptMode(attachment) !== 'choice') return
  } else if (!step || quizAnswerMode(step) !== 'choice') {
    return
  }
  if (wrongChoice && !choiceIsOfficial(choice, official)) return
  void unlockAudio()
  const graded = gradeTypeChoice(
    choice,
    official,
    attachment ? null : caseTypeContrast(choice, 'confirm'),
  )
  if (graded.ok) {
    wrongChoice = ''
    state.typed = graded.fill
    hiddenInput.value = ''
    if (attachment) void onCorrect()
    else void onCaseCorrect()
    return
  }
  wrongChoice = choice
  playWrongTick()
  state.missed = true
  updateHud()
  glossLine.textContent = ensureItWas(graded.message, official)
  glossLine.classList.add('show', 'is-wrong')
  syncCheckButton()
}

typeChoices.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.type-choice')
  if (!button) return
  e.stopPropagation()
  const choice = shownChoices[Number(button.dataset.index)]
  if (choice) onTypeChoice(choice)
})

function revealAnswer(): void {
  if (state.caseActive) {
    revealCaseAnswer()
    return
  }
  if (!state.playing || state.revealing || state.finished) return
  const bone = current()
  if (!bone) return
  state.attempts += 1
  state.revealing = true
  state.missed = true
  state.typed = ''
  hiddenInput.value = ''
  updateHud()
  // Skip is a user gesture: re-assert focus now so the keyboard stays up
  // and Enter can move on once the name is showing.
  focusInputNow()
}

function updatePoolCount(): void {
  const attachmentCountEl = document.querySelector<HTMLElement>('#attachment-count')
  if (attachmentCountEl) attachmentCountEl.textContent = attachmentMenuLabel()
  if (state.subject === 'muscles') {
    const n = filteredMuscles().length
    const total = MUSCLES.length
    poolCount.textContent = `${n} of ${total} muscles`
    muscleCountEl.textContent = `${total} · ${MUSCLE_REGIONS.length} regions`
    subjectCount.textContent = `${AXIAL_BONES.length} · ${BONE_REGIONS.length} regions`
  } else if (state.subject === 'landmarks') {
    const n = BONE_LANDMARKS.length
    poolCount.textContent = `${n} of ${n} landmarks`
    const landmarkCountEl = document.querySelector<HTMLElement>('#landmark-count')
    if (landmarkCountEl) landmarkCountEl.textContent = `${n} landmarks`
    subjectCount.textContent = `${AXIAL_BONES.length} · ${BONE_REGIONS.length} regions`
    muscleCountEl.textContent = `${MUSCLES.length} · ${MUSCLE_REGIONS.length} regions`
  } else if (state.subject === 'attachments') {
    const n = HIP_ATTACHMENTS.length
    poolCount.textContent = `${n} of ${n} attachments`
    subjectCount.textContent = `${AXIAL_BONES.length} · ${BONE_REGIONS.length} regions`
    muscleCountEl.textContent = `${MUSCLES.length} · ${MUSCLE_REGIONS.length} regions`
  } else if (state.subject === 'ligaments') {
    const n = ligamentQuizItems().length
    poolCount.textContent = `${n} of ${n} ligaments`
    const ligamentCountEl = document.querySelector<HTMLElement>('#ligament-count')
    if (ligamentCountEl) ligamentCountEl.textContent = `${n} ligaments`
    subjectCount.textContent = `${AXIAL_BONES.length} · ${BONE_REGIONS.length} regions`
    muscleCountEl.textContent = `${MUSCLES.length} · ${MUSCLE_REGIONS.length} regions`
  } else {
    const n = filteredBones().length
    const total = AXIAL_BONES.length
    poolCount.textContent = `${n} of ${total} bones`
    subjectCount.textContent = `${total} · ${BONE_REGIONS.length} regions`
    muscleCountEl.textContent = `${MUSCLES.length} · ${MUSCLE_REGIONS.length} regions`
  }
  const names = scene.listMeshNames()
  const ribN = names.filter((m) => m.startsWith('rib_')).length
  const musN = names.filter((m) =>
    m.startsWith('trap_') || m.startsWith('delt_') || m.startsWith('scm_') || m.startsWith('glut_'),
  ).length
  footerMeta.textContent = isNarrowLayout()
    ? `BODY PARTS 3D · ${names.length} MESHES`
    : `MODELS: BODY PARTS 3D · ${names.length} MESHES · ${ribN} RIBS · ${MUSCLES.length} MUSCLES`
  void musN
  const pool = filteredPool().length
  const deal = playableCount(pool, state.sessionCount)
  startBtn.textContent = startButtonLabel(deal, state.subject, pool)
  startBtn.disabled = deal <= 0
  const reason = startDisabledReason(deal)
  startReason.hidden = reason.length === 0
  startReason.textContent = reason
  if (reason) startBtn.setAttribute('aria-describedby', 'start-reason')
  else startBtn.removeAttribute('aria-describedby')
}

function setPreset(preset: FilterPreset): void {
  activePreset = preset
  const { regions, parts } = applyPreset(preset)
  selectedRegions.clear()
  selectedParts.clear()
  for (const r of regions) selectedRegions.add(r)
  for (const p of parts) selectedParts.add(p)
}

function renderMenuFilters(): void {
  const isBones = state.subject === 'bones'
  const isMuscles = state.subject === 'muscles'
  menuPresets.hidden = !isBones
  menuMuscleRegions.hidden = !isMuscles
  moreFiltersToggle.hidden = !isBones
  moreFilters.hidden = !isBones || !moreFiltersOpen
  moreFiltersToggle.textContent = moreFiltersOpen ? 'Hide filters' : 'More filters'
  moreFiltersToggle.classList.toggle('more-filters-toggle--open', moreFiltersOpen)

  // Subject cards
  document.querySelectorAll<HTMLButtonElement>('[data-subject]').forEach((btn) => {
    const on = btn.dataset.subject === state.subject
    btn.classList.toggle('mode-card--on', on)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
  })

  // Bone presets
  menuPresets.innerHTML = ''
  if (isBones) {
    for (const { id, label } of FILTER_PRESETS) {
      const btn = document.createElement('button')
      btn.type = 'button'
      const on = !commonBonesOnly && activePreset === id
      btn.className = 'filter-chip filter-chip--preset' + (on ? ' filter-chip--on' : '')
      btn.setAttribute('aria-pressed', on ? 'true' : 'false')
      const n = applyPreset(id).bones.length
      btn.innerHTML = `<span>${label}</span><em>${n}</em>`
      bindListTap(btn, () => {
        void unlockAudio()
        commonBonesOnly = false
        setPreset(id)
        renderMenuFilters()
        updatePoolCount()
      })
      menuPresets.appendChild(btn)
      if (id === 'all') {
        const commonBtn = document.createElement('button')
        commonBtn.type = 'button'
        const commonN = filterCommonBones().length
        commonBtn.className =
          'filter-chip filter-chip--preset' + (commonBonesOnly ? ' filter-chip--on' : '')
        commonBtn.setAttribute('aria-pressed', commonBonesOnly ? 'true' : 'false')
        commonBtn.innerHTML = `<span>Common</span><em>${commonN}</em>`
        bindListTap(commonBtn, () => {
          void unlockAudio()
          commonBonesOnly = true
          renderMenuFilters()
          updatePoolCount()
        })
        menuPresets.appendChild(commonBtn)
      }
    }
  }

  // Muscle regions
  menuMuscleRegions.innerHTML = ''
  if (isMuscles) {
    const allBtn = document.createElement('button')
    allBtn.type = 'button'
    const allOn = !commonMusclesOnly && selectedMuscleRegions.size === MUSCLE_REGIONS.length
    allBtn.className = 'filter-chip' + (allOn ? ' filter-chip--on' : '')
    allBtn.setAttribute('aria-pressed', allOn ? 'true' : 'false')
    allBtn.innerHTML = `<span>All</span><em>${MUSCLES.length}</em>`
    bindListTap(allBtn, () => {
      void unlockAudio()
      commonMusclesOnly = false
      for (const r of MUSCLE_REGIONS) selectedMuscleRegions.add(r.id)
      renderMenuFilters()
      updatePoolCount()
    })
    menuMuscleRegions.appendChild(allBtn)

    const commonBtn = document.createElement('button')
    commonBtn.type = 'button'
    const commonN = filterCommonMuscles().length
    commonBtn.className =
      'filter-chip filter-chip--preset' + (commonMusclesOnly ? ' filter-chip--on' : '')
    commonBtn.setAttribute('aria-pressed', commonMusclesOnly ? 'true' : 'false')
    commonBtn.innerHTML = `<span>Common</span><em>${commonN}</em>`
    bindListTap(commonBtn, () => {
      void unlockAudio()
      commonMusclesOnly = true
      renderMenuFilters()
      updatePoolCount()
    })
    menuMuscleRegions.appendChild(commonBtn)

    for (const { id, label } of MUSCLE_REGIONS) {
      const btn = document.createElement('button')
      btn.type = 'button'
      const n = MUSCLES.filter((m) => m.region === id).length
      const regionOn = !commonMusclesOnly && selectedMuscleRegions.has(id)
      btn.className = 'filter-chip' + (regionOn ? ' filter-chip--on' : '')
      btn.setAttribute('aria-pressed', regionOn ? 'true' : 'false')
      btn.innerHTML = `<span>${label}</span><em>${n}</em>`
      bindListTap(btn, () => {
        void unlockAudio()
        if (commonMusclesOnly) {
          commonMusclesOnly = false
          selectedMuscleRegions.clear()
          selectedMuscleRegions.add(id)
          renderMenuFilters()
          updatePoolCount()
          return
        }
        if (selectedMuscleRegions.has(id)) {
          if (selectedMuscleRegions.size <= 1) return
          selectedMuscleRegions.delete(id)
        } else {
          selectedMuscleRegions.add(id)
        }
        if (filteredMuscles().length === 0) selectedMuscleRegions.add(id)
        renderMenuFilters()
        updatePoolCount()
      })
      menuMuscleRegions.appendChild(btn)
    }
  }

  // Advanced bone region/part
  const regionCounts: Record<string, number> = {}
  for (const b of AXIAL_BONES) {
    regionCounts[b.region] = (regionCounts[b.region] ?? 0) + 1
  }
  menuRegions.innerHTML = ''
  for (const { id, label } of BONE_REGIONS) {
    const btn = document.createElement('button')
    btn.type = 'button'
    const regionOn = !commonBonesOnly && selectedRegions.has(id)
    btn.className = 'filter-chip' + (regionOn ? ' filter-chip--on' : '')
    btn.setAttribute('aria-pressed', regionOn ? 'true' : 'false')
    btn.innerHTML = `<span>${label}</span><em>${regionCounts[id] ?? 0}</em>`
    bindListTap(btn, () => {
      void unlockAudio()
      toggleRegion(id)
    })
    menuRegions.appendChild(btn)
  }

  menuParts.innerHTML = ''
  for (const { id, label } of BONE_PARTS) {
    const btn = document.createElement('button')
    btn.type = 'button'
    const partOn = !commonBonesOnly && selectedParts.has(id)
    btn.className = 'filter-chip filter-chip--part' + (partOn ? ' filter-chip--on' : '')
    btn.setAttribute('aria-pressed', partOn ? 'true' : 'false')
    const preview = AXIAL_BONES.filter(
      (b) => selectedRegions.has(b.region) && b.part === id,
    ).length
    btn.innerHTML = `<span>${label}</span><em>${preview}</em>`
    bindListTap(btn, () => {
      void unlockAudio()
      togglePart(id)
    })
    menuParts.appendChild(btn)
  }

  sessionCountsEl.innerHTML = ''
  for (const n of SESSION_COUNTS) {
    const btn = document.createElement('button')
    btn.type = 'button'
    const on = state.sessionCount === n
    btn.className = 'session-chip' + (on ? ' session-chip--on' : '')
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    btn.textContent = n === 0 ? 'All' : String(n)
    bindListTap(btn, () => {
      state.sessionCount = n
      renderMenuFilters()
      updatePoolCount()
    })
    sessionCountsEl.appendChild(btn)
  }

  const levelGrid = document.querySelector<HTMLElement>('.mode-grid--levels')
  levelGrid?.classList.toggle('is-dimmed', state.mode === 'combined')
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
    const card = btn.dataset.mode as PlayMode
    const on = isModeSelected(state.mode, card)
    btn.classList.toggle('mode-card--on', on)
    btn.classList.toggle('mode-card--dim', isModeDimmed(state.mode, card))
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
  })
}

function toggleRegion(id: BoneRegion): void {
  if (commonBonesOnly) {
    commonBonesOnly = false
    activePreset = 'custom'
    selectedRegions.clear()
    selectedParts.clear()
    for (const p of BONE_PARTS) selectedParts.add(p.id)
    selectedRegions.add(id)
    renderMenuFilters()
    updatePoolCount()
    return
  }
  activePreset = 'custom'
  const wasOn = selectedRegions.has(id)
  if (wasOn) {
    if (selectedRegions.size <= 1) return
    selectedRegions.delete(id)
  } else {
    selectedRegions.add(id)
  }
  // Keep parts covering remaining bones so AND never empties
  const leftover = filterBones(selectedRegions, selectedParts)
  if (leftover.length === 0) {
    selectedParts.clear()
    for (const b of AXIAL_BONES) {
      if (selectedRegions.has(b.region)) selectedParts.add(b.part)
    }
  }
  if (filterBones(selectedRegions, selectedParts).length === 0) {
    if (wasOn) selectedRegions.add(id)
    else selectedRegions.delete(id)
  }
  renderMenuFilters()
  updatePoolCount()
}

function togglePart(id: BonePart): void {
  if (commonBonesOnly) commonBonesOnly = false
  activePreset = 'custom'
  const wasOn = selectedParts.has(id)
  if (wasOn) {
    if (selectedParts.size <= 1) return
    selectedParts.delete(id)
  } else {
    selectedParts.add(id)
  }
  if (filterBones(selectedRegions, selectedParts).length === 0) {
    if (wasOn) selectedParts.add(id)
    else selectedParts.delete(id)
  }
  renderMenuFilters()
  updatePoolCount()
}

const tabLessons = document.querySelector<HTMLButtonElement>('#tab-lessons')!
const tabDrill = document.querySelector<HTMLButtonElement>('#tab-drill')!

function setMenuSegment(segment: 'lessons' | 'drill'): void {
  menuPanel.dataset.segment = segment
  const lessons = segment === 'lessons'
  tabLessons.setAttribute('aria-selected', lessons ? 'true' : 'false')
  tabDrill.setAttribute('aria-selected', lessons ? 'false' : 'true')
}

bindListTap(tabLessons, () => {
  setMenuSegment('lessons')
})
bindListTap(tabDrill, () => {
  setMenuSegment('drill')
})

checkBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  if (checkBtn.disabled) return
  if (state.missed) {
    if (state.caseActive) advanceCaseQuiz()
    else advanceBone()
    return
  }
  onConfirmAnswer()
})

// Mode selection
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
  bindListTap(btn, () => {
    void unlockAudio()
    state.mode = btn.dataset.mode as PlayMode
    renderMenuFilters()
  })
})

document.querySelectorAll<HTMLButtonElement>('[data-subject]').forEach((btn) => {
  bindListTap(btn, () => {
    void unlockAudio()
    const next = btn.dataset.subject as Subject
    if (!next || next === state.subject) return
    state.subject = next
    void (async () => {
      if (next === 'muscles' || next === 'ligaments' || next === 'attachments' || next === 'landmarks') {
        statusEl.style.display = ''
        statusEl.textContent =
          next === 'muscles'
            ? 'Loading muscles…'
            : next === 'ligaments'
              ? 'Loading ligaments…'
              : next === 'landmarks'
                ? 'Loading landmarks…'
                : 'Loading attachments…'
        statusEl.classList.remove('error')
      }
      await scene.setSubjectAsync(next)
      statusEl.style.display = 'none'
      scene.showMenuView()
      renderMenuFilters()
      updatePoolCount()
    })()
  })
})

bindListTap(moreFiltersToggle, () => {
  moreFiltersOpen = !moreFiltersOpen
  renderMenuFilters()
})

startBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  if (startBtn.disabled) return
  void startSession()
})

bindListTap(btnAnkleLearn, () => {
  openCase('ankle', 'learn')
})
bindListTap(btnAnkleQuiz, () => {
  openCase('ankle', 'quiz')
})

bindListTap(btnMuscleLearn, () => {
  openCase('actions', 'learn')
})
bindListTap(btnMuscleQuiz, () => {
  openCase('actions', 'quiz')
})

bindListTap(btnDemandsLearn, () => {
  openCase('demands', 'learn')
})
bindListTap(btnDemandsQuiz, () => {
  openCase('demands', 'quiz')
})
bindListTap(btnFasterLearn, () => {
  openCase('faster', 'learn')
})
bindListTap(btnFasterQuiz, () => {
  openCase('faster', 'quiz')
})
bindListTap(btnStrongerLearn, () => {
  openCase('stronger', 'learn')
})
bindListTap(btnStrongerQuiz, () => {
  openCase('stronger', 'quiz')
})
bindListTap(btnLastingLearn, () => {
  openCase('lasting', 'learn')
})
bindListTap(btnLastingQuiz, () => {
  openCase('lasting', 'quiz')
})
bindListTap(btnChangingLearn, () => {
  openCase('changing', 'learn')
})
bindListTap(btnChangingQuiz, () => {
  openCase('changing', 'quiz')
})
bindListTap(btnRecoveringLearn, () => {
  openCase('recovering', 'learn')
})
bindListTap(btnRecoveringQuiz, () => {
  openCase('recovering', 'quiz')
})
bindListTap(btnHamstringLearn, () => {
  openCase('hamstring', 'learn')
})
bindListTap(btnHamstringQuiz, () => {
  openCase('hamstring', 'quiz')
})

bindListTap(btnHighAnkleLearn, () => {
  openCase('high-ankle', 'learn')
})
bindListTap(btnHighAnkleQuiz, () => {
  openCase('high-ankle', 'quiz')
})

bindListTap(btnAchillesLearn, () => {
  openCase('achilles', 'learn')
})
bindListTap(btnAchillesQuiz, () => {
  openCase('achilles', 'quiz')
})

bindListTap(btnLisfrancLearn, () => {
  openCase('lisfranc', 'learn')
})
bindListTap(btnLisfrancQuiz, () => {
  openCase('lisfranc', 'quiz')
})

bindListTap(btnPreventionLearn, () => {
  openCase('prevention', 'learn')
})
bindListTap(btnPreventionQuiz, () => {
  openCase('prevention', 'quiz')
})

bindListTap(btnAclLearn, () => {
  openCase('acl', 'learn')
})
bindListTap(btnAclQuiz, () => {
  openCase('acl', 'quiz')
})

bindListTap(btnView, () => {
  void startView()
})

viewSettings.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  viewSettingsOpen = !viewSettingsOpen
  syncChromeTheme()
})

let viewSheetDragY = 0
viewFilters.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button')) return
  viewSheetDragY = e.clientY
})
viewFilters.addEventListener('pointerup', (e) => {
  if (!viewSettingsOpen) return
  if ((e.target as HTMLElement).closest('button')) return
  if (e.clientY - viewSheetDragY > 28) {
    viewSettingsOpen = false
    syncChromeTheme()
  }
})

window.matchMedia('(max-width: 900px)').addEventListener('change', () => {
  syncViewChrome()
})

document.querySelectorAll<HTMLButtonElement>('[data-view-subject]').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    e.stopPropagation()
    const next = btn.dataset.viewSubject as ViewSubjectFilter | undefined
    if (!next || next === viewSubjectFilter) return
    viewSubjectFilter = next
    applyViewDisplay()
    // No selection yet: sit on the packed hip origins, not the full-body crop.
    if (next === 'attachments' && !scene.hasViewSelection()) framePackedHipOrigins('lateral')
  })
})

document.querySelectorAll<HTMLButtonElement>('[data-view-layer]').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (viewSubjectFilter === 'bones' || viewSubjectFilter === 'attachments') return
    const next = btn.dataset.viewLayer as MuscleLayerFilter | undefined
    if (!next || next === muscleLayerFilter) return
    muscleLayerFilter = next
    applyViewDisplay()
  })
})

btnViewCartilage.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  viewCartilageVisible = !viewCartilageVisible
  applyViewDisplay()
})

btnViewLigaments.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  viewLigamentsVisible = !viewLigamentsVisible
  applyViewDisplay()
})

btnViewTissue.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  viewTissueVisible = !viewTissueVisible
  applyViewDisplay()
})

btnViewLandmarks.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  viewLandmarksVisible = !viewLandmarksVisible
  applyViewDisplay()
})

bindDelegatedListTap(viewOptions, 'button', (btn) => {
  const which = btn.id.replace('view-opt-', '')
  if (which === 'focus' || which === 'isolate' || which === 'hide' || which === 'attachments') {
    applySelectionOption(which)
  }
})

document.querySelectorAll<HTMLButtonElement>('[data-look]').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    e.stopPropagation()
    const next = btn.dataset.look as MaterialLook | undefined
    if (!next || next === currentLook) return
    applyLook(next)
  })
})

const viewFinder = document.querySelector<HTMLElement>('.view-finder')!

function syncViewSearchState(): void {
  viewFinder.classList.toggle('is-searching', viewSearchQuery.length > 0)
}

viewSearch.addEventListener('input', () => {
  viewSearchQuery = viewSearch.value
  syncViewSearchState()
  renderViewList()
})
viewSearch.addEventListener('keydown', (e) => {
  e.stopPropagation()
  if (e.key === 'Escape') {
    if (viewSearch.value) {
      viewSearch.value = ''
      viewSearchQuery = ''
      syncViewSearchState()
      renderViewList()
      e.preventDefault()
    }
  }
})
viewSearch.addEventListener('pointerdown', (e) => {
  e.stopPropagation()
})

bindDelegatedListTap(viewList, 'button[data-list-id]', (btn) => {
  const kind = btn.dataset.listKind as StructureKind | undefined
  const id = btn.dataset.listId
  if (!kind || !id) return
  const entry = listEntryByKey.get(`${kind}:${id}`)
  if (!entry) return
  revealStructureFromList(entry)
})

renderViewList()

viewPanelToggle.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  const open = !viewPanel.classList.contains('is-expanded')
  viewPanel.classList.toggle('is-expanded', open)
  viewPanelToggle.setAttribute('aria-expanded', open ? 'true' : 'false')
  scheduleFramingSync()
})

bindDelegatedListTap(viewPickChips, 'button[data-stack-index]', (btn) => {
  const index = Number(btn.dataset.stackIndex)
  if (!Number.isInteger(index) || !pickStack[index]) return
  commitViewSelection(pickStack, index)
})

function setMenuSheet(open: boolean): void {
  menuSheet.hidden = !open
  btnMenuTop.setAttribute('aria-expanded', open ? 'true' : 'false')
  chromeTop.classList.toggle('is-sheet', open)
}

function restartCurrent(): void {
  setMenuSheet(false)
  if (state.caseActive) {
    if (state.casePhase === 'learn') {
      state.caseLearnIndex = 0
      state.finished = false
      appliedFocusId = ''
      renderLearnCard()
      syncRevision()
      syncChromeContext()
      return
    }
    if (isStudyCase()) startStudyQuiz()
    else if (state.caseKind === 'high-ankle') startHighAnkleQuiz()
    else if (state.caseKind === 'achilles') startAchillesQuiz()
    else if (state.caseKind === 'lisfranc') startLisfrancQuiz()
    else if (state.caseKind === 'acl') startAclQuiz()
    else startAnkleQuiz()
    return
  }
  if (!state.playing || state.queue.length === 0) {
    showMenu()
    return
  }
  state.levelIndex = 0
  state.index = 0
  state.typed = ''
  state.revealing = false
  state.missed = false
  state.correct = 0
  state.attempts = 0
  state.finished = false
  hiddenInput.value = ''
  applyTarget()
  updateHud()
  focusInput()
}

btnMenuTop.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  if (state.viewing && !state.playing) {
    showMenu()
    return
  }
  if (!state.playing && !state.caseActive) {
    showMenu()
    return
  }
  setMenuSheet(menuSheet.hidden)
})

document.querySelector('#menu-restart')!.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  restartCurrent()
})

document.querySelector('#menu-change')!.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  setMenuSheet(false)
  showMenu()
})

window.addEventListener('pointerdown', (e) => {
  if (menuSheet.hidden) return
  const target = e.target as Node | null
  if (target && (menuSheet.contains(target) || btnMenuTop.contains(target))) return
  setMenuSheet(false)
})

window.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape' && (state.playing || state.viewing)) {
      e.preventDefault()
      showMenu()
    }
  },
  true,
)

window.addEventListener('keydown', (e) => {
  void unlockAudio()
  if (e.key === 'Escape') {
    e.preventDefault()
    if (state.playing || state.viewing) showMenu()
    return
  }
  if (!state.playing && !state.viewing && (e.key === 'v' || e.key === 'V') && document.activeElement !== hiddenInput) {
    e.preventDefault()
    void startView()
    return
  }
  if (!state.playing && !state.viewing && (e.key === 'r' || e.key === 'R') && document.activeElement !== hiddenInput) {
    e.preventDefault()
    openCase('ankle', 'learn')
    return
  }
  if (!state.playing && !state.viewing && (e.key === 's' || e.key === 'S') && document.activeElement !== hiddenInput) {
    e.preventDefault()
    openCase('actions', 'learn')
    return
  }
  if (!state.playing && !state.viewing && (e.key === 'h' || e.key === 'H') && document.activeElement !== hiddenInput) {
    e.preventDefault()
    openCase('hamstring', 'learn')
    return
  }
  if (e.key === 'Tab' && state.playing) {
    e.preventDefault()
    revealAnswer()
    return
  }
  if (state.caseActive && state.finished) {
    if (e.key === 'Enter' || e.key.length === 1) {
      e.preventDefault()
      showMenu()
    }
    return
  }
  if (state.caseActive && state.casePhase === 'learn') {
    if (e.key === 'Enter') {
      e.preventDefault()
      advanceCaseLearn()
    }
    return
  }
  if (state.caseActive && !state.caseTyping) return
  if (!state.playing) {
    if (state.viewing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!startBtn.disabled) void startSession()
    }
    return
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (document.activeElement === hiddenInput && e.key !== 'Escape') {
    if (state.finished && e.key.length === 1) {
      e.preventDefault()
      showMenu()
    }
    return
  }
  if (state.finished) {
    e.preventDefault()
    showMenu()
    return
  }
  if (e.key === 'Enter') {
    e.preventDefault()
    onConfirmAnswer()
    return
  }
  if (e.key === 'Backspace') {
    e.preventDefault()
    onBackspace()
    return
  }
  if (e.key.length === 1 && /[a-zA-Z0-9 \-]/.test(e.key)) {
    e.preventDefault()
    onChar(e.key.toLowerCase())
  }
})

// If iOS blurs the field because the user grabbed the model, restore focus
// in the same gesture so the keyboard stays up. Do not call focus() on every
// rotate while already focused — that is what used to fight the keyboard.
let retainSoftKeyboard = false

function beginCanvasKeyboardRetain(): void {
  if (touchQuiz && quizInputShouldFocus() && document.activeElement === hiddenInput) {
    retainSoftKeyboard = true
  }
}

function endCanvasKeyboardRetain(): void {
  window.setTimeout(() => {
    retainSoftKeyboard = false
  }, 0)
}

hiddenInput.addEventListener('focus', () => {
  armKeyboardLift()
  syncTapHint()
  scheduleKeyboardResync()
})

hiddenInput.addEventListener('blur', () => {
  if (retainSoftKeyboard && quizInputShouldFocus()) {
    focusInputNow()
    return
  }
  disarmKeyboardLift()
  // During blur, activeElement can still be this field. Sync after the
  // focus move so TAP TO TYPE appears once the keyboard is actually down.
  queueMicrotask(() => syncTapHint())
  scheduleKeyboardResync()
})

hiddenInput.addEventListener('input', () => {
  void unlockAudio()
  if (state.caseActive) {
    onCaseFieldInput()
    return
  }
  if (!state.playing) {
    hiddenInput.value = ''
    return
  }
  if (state.finished) {
    hiddenInput.value = ''
    showMenu()
    return
  }
  if (state.revealing) {
    hiddenInput.value = ''
    return
  }
  if (drillAnswerMode() === 'choice') {
    hiddenInput.value = ''
    return
  }
  const raw = hiddenInput.value
  const cleaned = sanitizeTypedInput(raw)
  if (cleaned !== raw) hiddenInput.value = cleaned
  const bone = current()
  const prev = state.typed
  const added = compactLetters(cleaned).length > compactLetters(prev).length
  state.typed = cleaned
  if (added && bone && firstWrongIndex(state.typed, acceptedNames(bone)) >= 0) playWrongTick()
  else if (cleaned.length !== prev.length) playKeyTap()
  updateHud()
  if (bone && entryMatchesTyped(bone, state.typed)) void onCorrect()
})

hiddenInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    onConfirmAnswer()
  }
})

promptBlock.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement | null)?.closest('#skip-btn, #check-btn, .type-choice')) return
  if (
    state.caseActive &&
    state.casePhase === 'quiz' &&
    !state.revealing &&
    !state.finished &&
    quizAnswerMode(currentCaseStep()) === 'choice'
  ) {
    e.preventDefault()
    void unlockAudio()
    return
  }
  // Let a direct tap on the field focus it natively. preventDefault on that
  // path can cancel the focus and drop the iOS keyboard.
  if ((e.target as HTMLElement | null)?.closest('#answer')) {
    void unlockAudio()
    if (state.finished) {
      showMenu()
      return
    }
    // The word is the field. A second tap can reopen the iOS keyboard
    // without a focus event when the field never blurred. Arm anyway.
    armKeyboardLift()
    scheduleKeyboardResync()
    return
  }
  e.preventDefault()
  void unlockAudio()
  if (state.finished) {
    showMenu()
    return
  }
  armKeyboardLift()
  focusInput()
  scheduleKeyboardResync()
})

skipBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  void unlockAudio()
  revealAnswer()
})

/** QA can pin a keyboard height. Null measures the visual viewport. */
let forcedKeyboardInset: number | null = null
/**
 * QA feeds the viewport numbers Safari would report, including the second
 * open where every number still looks like the keyboard is closed.
 */
let keyboardProbe: KeyboardViewport | null = null
let keyboardProbeFocused: boolean | null = null
let keyboardSession: KeyboardSession = initialKeyboardSession(window.innerHeight)
let keyboardResyncTimers: number[] = []
let keyboardCloseTimer = 0
const ZERO_FRAME_INSETS: FramingInsets = { top: 0, right: 0, bottom: 0, left: 0 }
let appliedInsets: FramingInsets = { top: -1, right: -1, bottom: -1, left: -1 }
let appliedFraming = false
let framingSyncTimer = 0

function currentKeyboardInset(): number {
  if (forcedKeyboardInset != null) return forcedKeyboardInset
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--keyboard-inset')
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) ? n : 0
}

function syncHudChrome(): void {
  const land = touchQuiz && window.innerWidth > window.innerHeight && window.innerHeight <= 520
  document.documentElement.classList.toggle('phone-landscape', land)
  document.documentElement.classList.toggle('keyboard-open', currentKeyboardInset() > 40)
  syncSkipButton()
  if (!chromeTop.hidden) {
    const menu = btnMenuTop.getBoundingClientRect()
    if (menu.width > 8) {
      document.documentElement.style.setProperty(
        '--chrome-menu-clearance',
        `${Math.round(menu.right + 12)}px`,
      )
    }
  }
}

function armKeyboardLift(): void {
  keyboardSession = armKeyboardSession(keyboardSession)
  if (keyboardCloseTimer) {
    window.clearTimeout(keyboardCloseTimer)
    keyboardCloseTimer = 0
  }
}

function disarmKeyboardLift(): void {
  keyboardProbeFocused = null
  if (keyboardCloseTimer) {
    window.clearTimeout(keyboardCloseTimer)
    keyboardCloseTimer = 0
  }
}

function readKeyboardViewport(): KeyboardViewport {
  if (keyboardProbe) return keyboardProbe
  const vv = window.visualViewport
  return {
    innerHeight: window.innerHeight,
    visualHeight: vv?.height ?? window.innerHeight,
    offsetTop: vv?.offsetTop ?? 0,
    scrollY: window.scrollY || document.documentElement.scrollTop || 0,
  }
}

function keyboardFieldFocused(): boolean {
  if (keyboardProbeFocused != null) return keyboardProbeFocused
  return document.activeElement === hiddenInput
}

function syncKeyboardInset(confirmClose = false): void {
  // Read the pan before pinning. iOS scrolls a bottom field into view; we
  // undo that scroll so the top chrome stays, and the inset has to replace it.
  const viewport = readKeyboardViewport()
  if (!keyboardProbe && touchQuiz && (window.scrollX || window.scrollY)) window.scrollTo(0, 0)

  let inset: number
  if (forcedKeyboardInset != null) {
    inset = Math.round(forcedKeyboardInset)
  } else {
    const decision = resolveKeyboardInset(viewport, keyboardSession, {
      focused: keyboardFieldFocused(),
      touch: touchQuiz,
      forcedInset: null,
      confirmClose,
    })
    keyboardSession = decision.session
    inset = decision.inset
    if (decision.pendingClose && !confirmClose) {
      if (!keyboardCloseTimer) {
        keyboardCloseTimer = window.setTimeout(() => {
          keyboardCloseTimer = 0
          syncKeyboardInset(true)
        }, 220)
      }
    } else if (keyboardCloseTimer) {
      window.clearTimeout(keyboardCloseTimer)
      keyboardCloseTimer = 0
    }
  }
  document.documentElement.style.setProperty('--keyboard-inset', `${inset}px`)
  syncHudChrome()
  scheduleFramingSync()
}

/** Focus and viewport events both arrive before Safari's numbers settle. */
function scheduleKeyboardResync(): void {
  for (const id of keyboardResyncTimers) window.clearTimeout(id)
  keyboardResyncTimers = [0, 50, 150, 350, 700].map((ms) =>
    window.setTimeout(() => syncKeyboardInset(), ms),
  )
}

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => syncKeyboardInset())
  window.visualViewport.addEventListener('scroll', () => syncKeyboardInset())
  syncKeyboardInset()
}

function framingActive(): boolean {
  if (specialActive && !specialPanel.hidden) return true
  if (state.caseActive) return true
  if (state.viewing && !viewPanel.hidden) return true
  return touchQuiz && state.playing && !playHud.hidden
}

/** Pixels of canvas covered by chrome, the prompt, the keyboard, or the study panel. */
function measureOcclusionInsets(): FramingInsets {
  const canvas = mainCanvas.getBoundingClientRect()
  const width = Math.max(canvas.width, 1)
  const height = Math.max(canvas.height, 1)
  let top = 0
  let right = 0
  let bottom = 0
  let left = 0
  const gap = 10

  const takeTop = (el: HTMLElement) => {
    if (el.hidden) return
    const rect = el.getBoundingClientRect()
    if (rect.width < 8 || rect.height < 8) return
    if (rect.bottom < canvas.top || rect.top > canvas.top + height * 0.45) return
    top = Math.max(top, rect.bottom - canvas.top)
  }

  if (!chromeTop.hidden) takeTop(chromeTop)
  if (!viewFilters.hidden) {
    const rect = viewFilters.getBoundingClientRect()
    // Phone View puts this bar on the bottom sheet. A tall sheet starts above
    // the old 40% line, and treating it as top chrome plus the dock as bottom
    // chrome collapses the band and zooms out to the skull.
    const bottomSheet = rect.height > 8 && rect.bottom > canvas.top + height * 0.5
    if (bottomSheet) bottom = Math.max(bottom, canvas.bottom - rect.top)
    else if (rect.top < canvas.top + height * 0.4) takeTop(viewFilters)
    else if (rect.height > 8 && rect.top > canvas.top + height * 0.35) {
      bottom = Math.max(bottom, canvas.bottom - rect.top)
    }
  }

  if (state.playing && !playHud.hidden) {
    // The prompt text is translucent, so fitting above it made the target a
    // small slice of the area the user can actually see. Reserve the keyboard
    // and the solid Skip control; let the label overlay surrounding anatomy.
    const keyboard = Math.max(0, currentKeyboardInset())
    let control = 0
    if (!skipBtn.hidden) {
      const skip = skipBtn.getBoundingClientRect()
      if (skip.height > 8 && skip.top > canvas.top + height * 0.35) {
        control = Math.min(skip.height + 16, 72)
      }
    }
    bottom = Math.max(bottom, keyboard + control)
  }

  const studyPanelEl = specialActive && !specialPanel.hidden ? specialPanel : casePanel
  if ((state.caseActive || specialActive) && !studyPanelEl.hidden) {
    const rect = studyPanelEl.getBoundingClientRect()
    const overlapW = Math.min(rect.right, canvas.right) - Math.max(rect.left, canvas.left)
    const overlapH = Math.min(rect.bottom, canvas.bottom) - Math.max(rect.top, canvas.top)
    if (overlapW > 8 && overlapH > 8) {
      // A desktop side card sits low-left but leaves the right of the stage
      // open. Treating it as a bottom sheet reserved half the height and
      // pulled special-test close views back to the whole lower leg.
      const sideCard = specialActive && studyPanelEl === specialPanel && rect.width < width * 0.5
      const bottomSheet = !sideCard && rect.top > canvas.top + height * 0.28
      if (bottomSheet) bottom = Math.max(bottom, canvas.bottom - rect.top)
      else if (rect.left > canvas.left + width * 0.45) right = Math.max(right, canvas.right - rect.left)
      else left = Math.max(left, rect.right - canvas.left)
    }
  }

  if (state.viewing && !viewSettings.hidden) {
    const dock = document.querySelector<HTMLElement>('.screen-dock')
    if (dock) {
      const rect = dock.getBoundingClientRect()
      if (rect.height > 8 && rect.top > canvas.top + height * 0.2) {
        bottom = Math.max(bottom, canvas.bottom - rect.top)
      }
    }
  }

  if (state.viewing && !viewPanel.hidden) {
    const rect = viewPanel.getBoundingClientRect()
    const overlapW = Math.min(rect.right, canvas.right) - Math.max(rect.left, canvas.left)
    const overlapH = Math.min(rect.bottom, canvas.bottom) - Math.max(rect.top, canvas.top)
    if (overlapW > 8 && overlapH > 8) {
      const bottomSheet = rect.width > width * 0.65 && rect.top > canvas.top + height * 0.28
      if (bottomSheet) bottom = Math.max(bottom, canvas.bottom - rect.top)
      else if (rect.left > canvas.left + width * 0.45) right = Math.max(right, canvas.right - rect.left)
      else if (rect.right < canvas.left + width * 0.55) left = Math.max(left, rect.right - canvas.left)
    }
  }

  let topOut = top > 0 ? top + gap : 0
  let rightOut = right > 0 ? right + gap : 0
  let bottomOut = bottom > 0 ? bottom + gap : 0
  let leftOut = left > 0 ? left + gap : 0

  // Phone landscape plus a keyboard can leave a sliver. Drop the prompt so the
  // target keeps the strip above the keyboard; the fit then refuses to treat
  // a band under 120px as the whole frame.
  if (
    document.documentElement.classList.contains('phone-landscape') &&
    height - topOut - bottomOut < 120
  ) {
    const keyboard = Math.min(Math.max(0, currentKeyboardInset()), height * 0.85)
    bottomOut = keyboard
    if (keyboard > 40) topOut = Math.min(topOut, 46)
  }

  return { top: topOut, right: rightOut, bottom: bottomOut, left: leftOut }
}

function syncFramingInsetsNow(): void {
  syncHudChrome()
  const insets = framingActive() ? measureOcclusionInsets() : ZERO_FRAME_INSETS
  const enabled = framingActive()
  if (appliedFraming === enabled && !insetsChanged(appliedInsets, insets, 6)) return
  appliedInsets = insets
  appliedFraming = enabled
  scene.setFramingInsets(insets, enabled)
}

function scheduleFramingSync(): void {
  window.clearTimeout(framingSyncTimer)
  framingSyncTimer = window.setTimeout(syncFramingInsetsNow, 90)
}

window.addEventListener('resize', () => {
  syncKeyboardInset()
})
syncHudChrome()
viewPanel.addEventListener('transitionend', scheduleFramingSync)

window.matchMedia('(max-width: 900px)').addEventListener('change', () => {
  syncFooterTips()
  updatePoolCount()
  scheduleFramingSync()
})

const PICK_MOVE_PX = 12
let pointerStartX = 0
let pointerStartY = 0
let pointerIsPick = false

mainCanvas.addEventListener('pointerdown', (e) => {
  void unlockAudio()
  pointerStartX = e.clientX
  pointerStartY = e.clientY
  pointerIsPick = true
  if (touchQuiz) {
    beginCanvasKeyboardRetain()
    return
  }
  // Desktop: keep the (already open) hidden field focused after a click
  // on the canvas. Do not do this on touch — refocusing on every rotate
  // dismisses or fights the iOS keyboard.
  if (state.playing) focusInput()
})
window.addEventListener('pointerup', endCanvasKeyboardRetain)
window.addEventListener('pointercancel', endCanvasKeyboardRetain)

mainCanvas.addEventListener('pointermove', (e) => {
  if (!pointerIsPick) return
  const dx = e.clientX - pointerStartX
  const dy = e.clientY - pointerStartY
  if (dx * dx + dy * dy > PICK_MOVE_PX * PICK_MOVE_PX) pointerIsPick = false
})

mainCanvas.addEventListener('pointerup', (e) => {
  const wasPick = pointerIsPick
  pointerIsPick = false
  if (!wasPick) return
  const dx = e.clientX - pointerStartX
  const dy = e.clientY - pointerStartY
  if (dx * dx + dy * dy > PICK_MOVE_PX * PICK_MOVE_PX) return
  if (state.caseActive && state.casePhase === 'quiz') {
    onCaseTap(e.clientX, e.clientY)
    return
  }
  if (!state.viewing) return
  if (viewSettingsOpen) {
    viewSettingsOpen = false
    syncViewChrome()
    syncChromeTheme()
  }
  onViewPick(e.clientX, e.clientY)
})

mainCanvas.addEventListener('pointercancel', () => {
  pointerIsPick = false
})

function currentCaseStep(): AnkleQuizStep | ActionQuizStep | HamQuizStep | HighAnkleQuizStep | AchillesQuizStep | LisfrancQuizStep | PreventionQuizStep | AclQuizStep | DemandsQuizStep | FasterQuizStep | StrongerQuizStep | LastingQuizStep | ChangingQuizStep | RecoveringQuizStep | null {
  if (state.caseKind === 'actions') return ACTION_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'hamstring') return HAMSTRING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'prevention') return PREVENTION_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'demands') return DEMANDS_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'faster') return FASTER_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'stronger') return STRONGER_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'lasting') return LASTING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'changing') return CHANGING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'recovering') return RECOVERING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'high-ankle') return HIGH_ANKLE_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'achilles') return ACHILLES_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'lisfranc') return LISFRANC_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'acl') return ACL_QUIZ[state.caseQuizIndex] ?? null
  return ANKLE_QUIZ[state.caseQuizIndex] ?? null
}

function caseTypeStep(): AnkleTypeStep | ActionTypeStep | HamTypeStep | HighAnkleTypeStep | AchillesTypeStep | LisfrancTypeStep | PreventionTypeStep | AclTypeStep | DemandsTypeStep | FasterTypeStep | StrongerTypeStep | LastingTypeStep | ChangingTypeStep | RecoveringTypeStep | null {
  const step = currentCaseStep()
  return step && step.kind === 'type' ? step : null
}

function caseTypeMatches(typed: string, mode: AnswerMatchMode = 'live'): boolean {
  if (state.caseKind === 'actions') {
    const step = ACTION_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && actionTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'hamstring') {
    const step = HAMSTRING_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && hamstringTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'prevention') {
    const step = PREVENTION_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && preventionTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'demands') {
    const step = DEMANDS_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && demandsTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'faster') {
    const step = FASTER_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && fasterTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'stronger') {
    const step = STRONGER_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && strongerTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'lasting') {
    const step = LASTING_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && lastingTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'changing') {
    const step = CHANGING_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && changingTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'recovering') {
    const step = RECOVERING_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && recoveringTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'high-ankle') {
    const step = HIGH_ANKLE_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && highAnkleTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'achilles') {
    const step = ACHILLES_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && achillesTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'lisfranc') {
    const step = LISFRANC_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && lisfrancTypeMatch(step, typed, mode)
  }
  if (state.caseKind === 'acl') {
    const step = ACL_QUIZ[state.caseQuizIndex]
    return !!step && step.kind === 'type' && aclTypeMatch(step, typed, mode)
  }
  const step = ANKLE_QUIZ[state.caseQuizIndex]
  return !!step && step.kind === 'type' && ankleTypeMatch(step, typed, mode)
}

function caseTypeContrast(typed: string, mode: AnswerMatchMode = 'live'): string | null {
  if (state.caseKind === 'high-ankle') {
    const step = HIGH_ANKLE_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return highAnkleTypeReject(step, typed)
  }
  if (state.caseKind === 'achilles') {
    const step = ACHILLES_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return achillesTypeReject(step, typed)
  }
  if (state.caseKind === 'lisfranc') {
    const step = LISFRANC_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return lisfrancTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'prevention') {
    const step = PREVENTION_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return preventionTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'demands') {
    const step = DEMANDS_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return demandsTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'faster') {
    const step = FASTER_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return fasterTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'stronger') {
    const step = STRONGER_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return strongerTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'lasting') {
    const step = LASTING_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return lastingTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'changing') {
    const step = CHANGING_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return changingTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'recovering') {
    const step = RECOVERING_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return recoveringTypeReject(step, typed, mode)
  }
  if (state.caseKind === 'acl') {
    const step = ACL_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'type') return null
    return aclTypeReject(step, typed, mode)
  }
  return null
}

function studyQuizStep(): ActionQuizStep | HamQuizStep | PreventionQuizStep | DemandsQuizStep | FasterQuizStep | StrongerQuizStep | LastingQuizStep | ChangingQuizStep | RecoveringQuizStep | null {
  if (state.caseKind === 'actions') return ACTION_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'hamstring') return HAMSTRING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'prevention') return PREVENTION_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'demands') return DEMANDS_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'faster') return FASTER_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'stronger') return STRONGER_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'lasting') return LASTING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'changing') return CHANGING_QUIZ[state.caseQuizIndex] ?? null
  if (state.caseKind === 'recovering') return RECOVERING_QUIZ[state.caseQuizIndex] ?? null
  return null
}

function studyLearnCard(): ActionLearnCard | HamLearnCard | PreventionLearnCard | DemandsLearnCard | FasterLearnCard | StrongerLearnCard | LastingLearnCard | ChangingLearnCard | RecoveringLearnCard | null {
  if (state.caseKind === 'actions') return ACTION_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'hamstring') return HAMSTRING_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'prevention') return PREVENTION_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'demands') return DEMANDS_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'faster') return FASTER_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'stronger') return STRONGER_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'lasting') return LASTING_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'changing') return CHANGING_LEARN[state.caseLearnIndex] ?? null
  if (state.caseKind === 'recovering') return RECOVERING_LEARN[state.caseLearnIndex] ?? null
  return null
}

/** Apply a muscle highlight once per card. Typing must not rebuild the pose. */
function applyStudyStepFocus(id: string, focus: StudyFocus, play: boolean): void {
  if (appliedFocusId === id) return
  appliedFocusId = id
  scene.setStudyFocus(focus)
  if (play) scene.replayStudyCue()
  else scene.holdStudyCue(focus.cue === 'none' ? 0 : 1)
}

function fillCaseCopy(kicker: string, title: string, paragraphs: string[]): void {
  caseKicker.textContent = kicker
  caseTitle.textContent = title
  caseBody.replaceChildren(
    ...paragraphs.map((text) => {
      const p = document.createElement('p')
      p.textContent = text
      return p
    }),
  )
}

function applyHighAnkleFocus(id: string, light: HighAnkleQuizStep['light'], span: HighAnkleQuizStep['span']): void {
  if (appliedFocusId === id) return
  appliedFocusId = id
  scene.setHighAnkleFocus(light, span)
  scene.holdAnklePose(0)
}

function applyAchillesFocus(id: string, light: AchillesQuizStep['light'], span: AchillesQuizStep['span']): void {
  if (appliedFocusId === id) return
  appliedFocusId = id
  scene.setAchillesFocus(light, span)
  scene.holdAnklePose(0)
}

function applyLisfrancFocus(id: string, light: LisfrancQuizStep['light'], span: LisfrancQuizStep['span']): void {
  if (appliedFocusId === id) return
  appliedFocusId = id
  scene.setLisfrancFocus(light, span)
  scene.holdAnklePose(0)
}

function applyAclFocus(id: string, light: AclQuizStep['light']): void {
  if (appliedFocusId === id) return
  appliedFocusId = id
  scene.setKneeFocus(light)
}

function paragraphWithAclLinks(text: string): HTMLParagraphElement {
  const p = document.createElement('p')
  let rest = text
  while (rest.length > 0) {
    let foundAt = -1
    let found: (typeof ACL_INLINE_LINKS)[number] | null = null
    for (const entry of ACL_INLINE_LINKS) {
      const at = rest.indexOf(entry.phrase)
      if (at >= 0 && (foundAt < 0 || at < foundAt)) {
        foundAt = at
        found = entry
      }
    }
    if (!found || foundAt < 0) {
      p.append(document.createTextNode(rest))
      break
    }
    if (foundAt > 0) p.append(document.createTextNode(rest.slice(0, foundAt)))
    const a = document.createElement('a')
    a.href = found.link.href
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.textContent = found.phrase
    p.append(a)
    rest = rest.slice(foundAt + found.phrase.length)
  }
  return p
}

function buildAclSources(): HTMLParagraphElement {
  const p = document.createElement('p')
  p.className = 'case-sources'
  p.id = 'case-sources'
  p.append(document.createTextNode('Sources: '))
  ACL_SOURCE_LINKS.forEach((link, index) => {
    if (index > 0) p.append(document.createTextNode('; '))
    const a = document.createElement('a')
    a.href = link.href
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.textContent = link.label
    p.append(a)
    if (link.label.startsWith('Melbourne')) p.append(document.createTextNode(' (Randall Cooper and Mick Hughes)'))
    if (link.label.startsWith('Aspetar')) p.append(document.createTextNode(' (2023-24 edition)'))
  })
  p.append(document.createTextNode('.'))
  return p
}

function fillAclCopy(card: AclLearnCard): void {
  caseKicker.textContent = card.kicker
  caseTitle.textContent = card.title
  const nodes: Node[] = card.paragraphs.map((text) => paragraphWithAclLinks(text))
  if (card.id === 'triad') nodes.push(buildAclSources())
  caseBody.replaceChildren(...nodes)
}

function buildLisfrancSources(): HTMLParagraphElement {
  const p = document.createElement('p')
  p.className = 'case-sources'
  p.id = 'case-sources'
  p.append(document.createTextNode(`${LISFRANC_SOURCE_LEAD} Also: `))
  LISFRANC_SOURCE_LINKS.forEach((link, index) => {
    if (index > 0) p.append(document.createTextNode('; '))
    const a = document.createElement('a')
    a.href = link.href
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.textContent = link.label
    p.append(a)
  })
  p.append(document.createTextNode(`. ${LISFRANC_SOURCE_TAIL}`))
  return p
}

function fillLisfrancCopy(card: LisfrancLearnCard): void {
  caseKicker.textContent = card.kicker
  caseTitle.textContent = card.title
  const nodes: Node[] = card.paragraphs.map((text) => {
    const p = document.createElement('p')
    p.textContent = text
    return p
  })
  if (card.id === LISFRANC_LEARN[LISFRANC_LEARN.length - 1]?.id) nodes.push(buildLisfrancSources())
  caseBody.replaceChildren(...nodes)
}

function renderLearnCard(): void {
  if (state.caseKind === 'acl') {
    const card = ACL_LEARN[state.caseLearnIndex]
    if (!card) return
    fillAclCopy(card)
    caseReplay.hidden = true
    caseBack.hidden = state.caseLearnIndex === 0
    const last = state.caseLearnIndex === ACL_LEARN.length - 1
    caseNext.textContent = 'Next'
    caseNext.hidden = last
    caseQuizJump.hidden = !last
    applyAclFocus(card.id, card.light)
    syncChromeContext()
    return
  }
  if (state.caseKind === 'lisfranc') {
    const card = LISFRANC_LEARN[state.caseLearnIndex]
    if (!card) return
    fillLisfrancCopy(card)
    caseReplay.hidden = true
    caseBack.hidden = state.caseLearnIndex === 0
    const last = state.caseLearnIndex === LISFRANC_LEARN.length - 1
    caseNext.textContent = 'Next'
    caseNext.hidden = last
    caseQuizJump.hidden = !last
    applyLisfrancFocus(card.id, card.light, card.span)
    syncChromeContext()
    return
  }
  if (state.caseKind === 'achilles') {
    const card = ACHILLES_LEARN[state.caseLearnIndex]
    if (!card) return
    fillCaseCopy(card.kicker, card.title, [...card.paragraphs])
    caseReplay.hidden = true
    caseBack.hidden = state.caseLearnIndex === 0
    const last = state.caseLearnIndex === ACHILLES_LEARN.length - 1
    caseNext.textContent = 'Next'
    caseNext.hidden = last
    caseQuizJump.hidden = !last
    applyAchillesFocus(card.id, card.light, card.span)
    syncChromeContext()
    return
  }
  if (state.caseKind === 'high-ankle') {
    const card = HIGH_ANKLE_LEARN[state.caseLearnIndex]
    if (!card) return
    fillCaseCopy(card.kicker, card.title, [...card.paragraphs])
    caseReplay.hidden = true
    caseBack.hidden = state.caseLearnIndex === 0
    const last = state.caseLearnIndex === HIGH_ANKLE_LEARN.length - 1
    caseNext.textContent = 'Next'
    caseNext.hidden = last
    caseQuizJump.hidden = !last
    applyHighAnkleFocus(card.id, card.light, card.span)
    syncChromeContext()
    return
  }
  if (isStudyCase()) {
    const card = studyLearnCard()
    if (!card) return
    fillCaseCopy(card.kicker, card.title, [...card.paragraphs])
    if (state.caseKind === 'prevention' && card.id === 'load') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = PREVENTION_SOURCES
      caseBody.append(sources)
    }
    if (state.caseKind === 'demands' && card.id === 'later') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = DEMANDS_SOURCES
      caseBody.append(sources)
    }
    if (state.caseKind === 'faster' && card.id === 'later') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = FASTER_SOURCES
      caseBody.append(sources)
    }
    if (state.caseKind === 'stronger' && card.id === 'later') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = STRONGER_SOURCES
      caseBody.append(sources)
    }
    if (state.caseKind === 'lasting' && card.id === 'later') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = LASTING_SOURCES
      caseBody.append(sources)
    }
    if (state.caseKind === 'changing' && card.id === 'later') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = CHANGING_SOURCES
      caseBody.append(sources)
    }
    if (state.caseKind === 'recovering' && card.id === 'later') {
      const sources = document.createElement('p')
      sources.className = 'case-sources'
      sources.id = 'case-sources'
      sources.textContent = RECOVERING_SOURCES
      caseBody.append(sources)
    }
    caseReplay.hidden = !('motion' in card && card.motion)
    caseBack.hidden = state.caseLearnIndex === 0
    const last = state.caseLearnIndex === caseLearnTotal() - 1
    caseNext.textContent = 'Next'
    caseNext.hidden = last
    caseQuizJump.hidden = !last
    if ('focus' in card) applyStudyStepFocus(card.id, card.focus, card.motion)
    syncChromeContext()
    return
  }
  const card = ANKLE_LEARN[state.caseLearnIndex]
  if (!card) return
  caseKicker.textContent = card.kicker
  caseTitle.textContent = card.title
  caseBody.replaceChildren(
    ...card.paragraphs.map((text) => {
      const p = document.createElement('p')
      p.textContent = text
      return p
    }),
  )
  caseReplay.hidden = !card.motion
  caseBack.hidden = state.caseLearnIndex === 0
  const last = state.caseLearnIndex === ANKLE_LEARN.length - 1
  caseNext.textContent = 'Next'
  caseNext.hidden = last
  caseQuizJump.hidden = !last
  scene.setAnkleEmphasis(card.emphasis)
  scene.setAnkleLigamentLabels(card.id === 'ligaments')
  syncChromeContext()
  if (card.motion) scene.replayAnkleMotion()
  else scene.holdAnklePose(0)
}

/** Hide the typing HUD and wipe the previous prompt so a model load cannot
 *  show the last question, or hide Check / Skip under that stale copy. */
function concealPlayHudForLoad(): void {
  playHud.hidden = true
  targetWord.replaceChildren()
  targetWord.classList.remove('reveal', 'is-long')
  typeLabel.textContent = ''
  glossLine.textContent = ''
  glossLine.classList.remove('show', 'is-wrong', 'is-correct')
  typeChoices.hidden = true
  typeChoices.replaceChildren()
  promptBlock.classList.remove('is-choice', 'is-revealing', 'is-missed', 'is-shaking')
  tapHint.classList.remove('is-visible')
  hiddenInput.value = ''
  syncSkipButton()
}

async function startAnkleCase(phase: 'learn' | 'quiz' = 'learn', atIndex = 0): Promise<void> {
  void unlockAudio()
  if (scene.isKneeCase()) scene.exitKneeCase()
  if (scene.isStudyCase()) scene.exitStudyCase()
  if (scene.isHighAnkleCase() || scene.isAchillesCase() || scene.isLisfrancCase()) scene.exitAnkleCase()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.caseKind = 'ankle'
  appliedFocusId = ''
  document.documentElement.classList.remove('study-quiet')
  caseReplay.textContent = 'Replay the roll'
  targetWord.classList.remove('is-long')
  state.caseActive = true
  state.casePhase = phase
  state.caseLearnIndex = 0
  state.caseQuizIndex = 0
  state.caseTyping = false
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  document.documentElement.classList.add('ankle-case')
  menuOverlay.hidden = true
  concealPlayHudForLoad()
  viewPanel.hidden = true
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  casePanel.hidden = phase !== 'learn'
  setMenuSheet(false)
  syncChromeContext()
  statusEl.style.display = ''
  statusEl.textContent = 'Loading ankle…'
  scene.setLook('solid')
  await scene.enterAnkleCase()
  if (!state.caseActive) {
    syncSportQuizClass()
    return
  }
  statusEl.style.display = 'none'
  if (phase === 'quiz') startAnkleQuiz(atIndex)
  else {
    state.caseLearnIndex = clampIndex(atIndex, caseLearnTotal())
    renderLearnCard()
    syncRevision()
  }
  syncSportQuizClass()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

async function startHighAnkleCase(phase: 'learn' | 'quiz' = 'learn', atIndex = 0): Promise<void> {
  void unlockAudio()
  if (scene.isKneeCase()) scene.exitKneeCase()
  if (scene.isStudyCase()) scene.exitStudyCase()
  if (scene.isAnkleCase() && !scene.isHighAnkleCase()) scene.exitAnkleCase()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.caseKind = 'high-ankle'
  appliedFocusId = ''
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  caseReplay.hidden = true
  caseReplay.textContent = 'Replay'
  targetWord.classList.remove('is-long')
  state.caseActive = true
  state.casePhase = phase
  state.caseLearnIndex = 0
  state.caseQuizIndex = 0
  state.caseTyping = false
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  menuOverlay.hidden = true
  concealPlayHudForLoad()
  viewPanel.hidden = true
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  casePanel.hidden = phase !== 'learn'
  setMenuSheet(false)
  syncChromeContext()
  statusEl.style.display = ''
  statusEl.textContent = 'Loading ankle…'
  scene.setLook('solid')
  if (!scene.isHighAnkleCase()) await scene.enterHighAnkleCase()
  if (!state.caseActive || state.caseKind !== 'high-ankle') {
    syncSportQuizClass()
    return
  }
  statusEl.style.display = 'none'
  if (phase === 'quiz') startHighAnkleQuiz(atIndex)
  else {
    state.caseLearnIndex = clampIndex(atIndex, caseLearnTotal())
    renderLearnCard()
    syncRevision()
  }
  syncSportQuizClass()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

async function startAchillesCase(phase: 'learn' | 'quiz' = 'learn', atIndex = 0): Promise<void> {
  void unlockAudio()
  if (scene.isKneeCase()) scene.exitKneeCase()
  if (scene.isStudyCase()) scene.exitStudyCase()
  if (scene.isAnkleCase() && !scene.isAchillesCase()) scene.exitAnkleCase()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.caseKind = 'achilles'
  appliedFocusId = ''
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  caseReplay.hidden = true
  caseReplay.textContent = 'Replay'
  targetWord.classList.remove('is-long')
  state.caseActive = true
  state.casePhase = phase
  state.caseLearnIndex = 0
  state.caseQuizIndex = 0
  state.caseTyping = false
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  menuOverlay.hidden = true
  concealPlayHudForLoad()
  viewPanel.hidden = true
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  casePanel.hidden = phase !== 'learn'
  setMenuSheet(false)
  syncChromeContext()
  statusEl.style.display = ''
  statusEl.textContent = 'Loading ankle…'
  scene.setLook('solid')
  if (!scene.isAchillesCase()) await scene.enterAchillesCase()
  if (!state.caseActive || state.caseKind !== 'achilles') {
    syncSportQuizClass()
    return
  }
  statusEl.style.display = 'none'
  if (phase === 'quiz') startAchillesQuiz(atIndex)
  else {
    state.caseLearnIndex = clampIndex(atIndex, caseLearnTotal())
    renderLearnCard()
    syncRevision()
  }
  syncSportQuizClass()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

async function startLisfrancCase(phase: 'learn' | 'quiz' = 'learn', atIndex = 0): Promise<void> {
  void unlockAudio()
  if (scene.isKneeCase()) scene.exitKneeCase()
  if (scene.isStudyCase()) scene.exitStudyCase()
  if (scene.isAnkleCase() && !scene.isLisfrancCase()) scene.exitAnkleCase()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.caseKind = 'lisfranc'
  appliedFocusId = ''
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  caseReplay.hidden = true
  caseReplay.textContent = 'Replay'
  targetWord.classList.remove('is-long')
  state.caseActive = true
  state.casePhase = phase
  state.caseLearnIndex = 0
  state.caseQuizIndex = 0
  state.caseTyping = false
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  menuOverlay.hidden = true
  concealPlayHudForLoad()
  viewPanel.hidden = true
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  casePanel.hidden = phase !== 'learn'
  setMenuSheet(false)
  syncChromeContext()
  statusEl.style.display = ''
  statusEl.textContent = 'Loading ankle…'
  scene.setLook('solid')
  if (!scene.isLisfrancCase()) await scene.enterLisfrancCase()
  if (!state.caseActive || state.caseKind !== 'lisfranc') {
    syncSportQuizClass()
    return
  }
  statusEl.style.display = 'none'
  if (phase === 'quiz') startLisfrancQuiz(atIndex)
  else {
    state.caseLearnIndex = clampIndex(atIndex, caseLearnTotal())
    renderLearnCard()
    syncRevision()
  }
  syncSportQuizClass()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

function advanceCaseLearn(): void {
  if (!state.caseActive || state.casePhase !== 'learn') return
  if (state.caseLearnIndex < caseLearnTotal() - 1) {
    state.caseLearnIndex += 1
    renderLearnCard()
    scheduleFramingSync()
  }
  syncRevision()
}

function jumpFromLearnToQuiz(): void {
  if (!state.caseActive || state.casePhase !== 'learn') return
  if (state.caseLearnIndex !== caseLearnTotal() - 1) return
  if (isStudyCase()) startStudyQuiz()
  else if (state.caseKind === 'high-ankle') startHighAnkleQuiz()
  else if (state.caseKind === 'achilles') startAchillesQuiz()
  else if (state.caseKind === 'lisfranc') startLisfrancQuiz()
  else if (state.caseKind === 'acl') startAclQuiz()
  else startAnkleQuiz()
}

async function startAclCase(phase: 'learn' | 'quiz' = 'learn', atIndex = 0): Promise<void> {
  void unlockAudio()
  if (scene.isStudyCase()) scene.exitStudyCase()
  if (scene.isAnkleCase()) scene.exitAnkleCase()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.caseKind = 'acl'
  appliedFocusId = ''
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  caseReplay.hidden = true
  caseReplay.textContent = 'Replay'
  targetWord.classList.remove('is-long')
  state.caseActive = true
  state.casePhase = phase
  state.caseLearnIndex = 0
  state.caseQuizIndex = 0
  state.caseTyping = false
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  menuOverlay.hidden = true
  concealPlayHudForLoad()
  viewPanel.hidden = true
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  casePanel.hidden = phase !== 'learn'
  setMenuSheet(false)
  syncChromeContext()
  statusEl.style.display = ''
  statusEl.textContent = 'Loading knee…'
  scene.setLook('solid')
  if (!scene.isKneeCase()) await scene.enterKneeCase()
  if (!state.caseActive || state.caseKind !== 'acl') {
    syncSportQuizClass()
    return
  }
  statusEl.style.display = 'none'
  if (phase === 'quiz') startAclQuiz(atIndex)
  else {
    state.caseLearnIndex = clampIndex(atIndex, caseLearnTotal())
    renderLearnCard()
    syncRevision()
  }
  syncSportQuizClass()
  syncFramingInsetsNow()
  scheduleFramingSync()
}

function startAclQuiz(atIndex = 0): void {
  state.casePhase = 'quiz'
  state.caseQuizIndex = clampIndex(atIndex, caseQuizTotal())
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  appliedFocusId = ''
  casePanel.hidden = true
  playHud.hidden = false
  document.documentElement.classList.add('study-quiet')
  document.documentElement.classList.remove('ankle-case')
  renderCaseHud()
  syncSportQuizClass()
  syncRevision()
  syncFramingInsetsNow()
  if (state.caseTyping) focusInput()
}

async function startStudyCase(
  kind: 'actions' | 'hamstring' | 'prevention' | 'demands' | 'faster' | 'stronger' | 'lasting' | 'changing' | 'recovering',
  phase: 'learn' | 'quiz' = 'learn',
  atIndex = 0,
): Promise<void> {
  void unlockAudio()
  if (scene.isKneeCase()) scene.exitKneeCase()
  if (scene.isAnkleCase()) scene.exitAnkleCase()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.caseKind = kind
  appliedFocusId = ''
  state.caseActive = true
  state.casePhase = phase
  state.caseLearnIndex = 0
  state.caseQuizIndex = 0
  state.caseTyping = false
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  const book = isBookCase(kind)
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.toggle('book-read', book)
  document.documentElement.classList.toggle('study-quiet', !book)
  caseReplay.textContent = 'Replay'
  targetWord.classList.remove('is-long')
  menuOverlay.hidden = true
  concealPlayHudForLoad()
  viewPanel.hidden = true
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  casePanel.hidden = phase !== 'learn'
  setMenuSheet(false)
  syncChromeContext()
  if (book) {
    if (scene.isStudyCase()) scene.exitStudyCase()
    statusEl.style.display = 'none'
  } else {
    statusEl.style.display = ''
    statusEl.textContent = 'Loading muscles…'
    scene.setLook('solid')
    await scene.enterStudyCase()
  }
  if (!state.caseActive || state.caseKind !== kind) {
    syncSportQuizClass()
    return
  }
  statusEl.style.display = 'none'
  if (phase === 'quiz') startStudyQuiz(atIndex)
  else {
    state.caseLearnIndex = clampIndex(atIndex, caseLearnTotal())
    renderLearnCard()
    syncRevision()
    syncSportQuizClass()
  }
  syncFramingInsetsNow()
  scheduleFramingSync()
}

function startStudyQuiz(atIndex = 0): void {
  state.casePhase = 'quiz'
  state.caseQuizIndex = clampIndex(atIndex, caseQuizTotal())
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  appliedFocusId = ''
  casePanel.hidden = true
  playHud.hidden = false
  renderCaseHud()
  syncSportQuizClass()
  syncRevision()
  syncFramingInsetsNow()
  if (state.caseTyping) focusInput()
}

function startAchillesQuiz(atIndex = 0): void {
  state.casePhase = 'quiz'
  state.caseQuizIndex = clampIndex(atIndex, caseQuizTotal())
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  appliedFocusId = ''
  casePanel.hidden = true
  playHud.hidden = false
  document.documentElement.classList.add('study-quiet')
  document.documentElement.classList.remove('ankle-case')
  scene.holdAnklePose(0)
  renderCaseHud()
  syncSportQuizClass()
  syncRevision()
  syncFramingInsetsNow()
  if (state.caseTyping) focusInput()
}

function startLisfrancQuiz(atIndex = 0): void {
  state.casePhase = 'quiz'
  state.caseQuizIndex = clampIndex(atIndex, caseQuizTotal())
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  appliedFocusId = ''
  casePanel.hidden = true
  playHud.hidden = false
  document.documentElement.classList.add('study-quiet')
  document.documentElement.classList.remove('ankle-case')
  scene.holdAnklePose(0)
  renderCaseHud()
  syncSportQuizClass()
  syncRevision()
  syncFramingInsetsNow()
  if (state.caseTyping) focusInput()
}

function startHighAnkleQuiz(atIndex = 0): void {
  state.casePhase = 'quiz'
  state.caseQuizIndex = clampIndex(atIndex, caseQuizTotal())
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  appliedFocusId = ''
  casePanel.hidden = true
  playHud.hidden = false
  document.documentElement.classList.add('study-quiet')
  document.documentElement.classList.remove('ankle-case')
  scene.holdAnklePose(0)
  renderCaseHud()
  syncSportQuizClass()
  syncRevision()
  syncFramingInsetsNow()
  if (state.caseTyping) focusInput()
}

function startAnkleQuiz(atIndex = 0): void {
  state.casePhase = 'quiz'
  state.caseQuizIndex = clampIndex(atIndex, caseQuizTotal())
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  hiddenInput.value = ''
  casePanel.hidden = true
  playHud.hidden = false
  scene.holdAnklePose(0)
  scene.setAnkleEmphasis('none')
  scene.setAnkleLigamentLabels(false)
  renderCaseHud()
  syncSportQuizClass()
  syncRevision()
  syncFramingInsetsNow()
  if (state.caseTyping) focusInput()
}

function renderStudyHud(): void {
  syncSportQuizClass()
  if (isBookCase()) {
    document.documentElement.classList.remove('ankle-case', 'study-quiet')
    document.documentElement.classList.add('book-read')
  } else {
    document.documentElement.classList.remove('ankle-case', 'book-read')
    document.documentElement.classList.add('study-quiet')
  }
  playHud.classList.toggle('case-quiz', state.casePhase === 'quiz')
  const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (state.casePhase === 'learn') {
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  if (state.finished) {
    state.caseTyping = false
    typeLabel.textContent = 'CASE COMPLETE · TAP OR ESC FOR MENU'
    targetWord.classList.add('reveal')
    targetWord.classList.remove('is-long')
    targetWord.innerHTML = `<span class="tw-done">case complete</span>`
    glossLine.textContent =
      state.caseKind === 'hamstring'
        ? 'Grade II hamstring strain: eccentric tensile overload in a sprint. Phase 2 uses Nordic hamstring curls.'
        : state.caseKind === 'prevention'
          ? 'Prevention and safety are the most important job. The habits cover warm-up and cool-down, strength, landing, rest, and equipment.'
          : state.caseKind === 'demands'
            ? 'This lesson stops at the demand profile: what the sport asks of the body.'
            : state.caseKind === 'faster'
              ? 'Getting faster starts with speed, a short all-out effort, and specific anaerobic training such as sprinting.'
              : state.caseKind === 'stronger'
                ? 'Getting stronger starts with muscular strength in one trial. Getting more powerful is maximum force in the shortest time.'
                : state.caseKind === 'lasting'
                  ? 'Lasting longer is cardiorespiratory endurance and muscular endurance, and the aerobic and anaerobic training figures that go with them.'
                  : state.caseKind === 'changing'
                    ? 'Changing direction is balance and coordination, beside the agility already named in The demands of the sport.'
                    : state.caseKind === 'recovering'
                      ? 'Recovering well is reversibility and individual differences. Performance can regress when training is reduced or stopped, and people do not all respond the same way.'
                      : 'Muscles pull on bones. You matched each movement to the muscle on the model.'
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  const step = studyQuizStep()
  if (!step) return
  paintCasePrompt(step)
  if (step.kind !== 'type') {
    targetWord.classList.toggle('reveal', state.revealing)
    targetWord.innerHTML = state.revealing
      ? revealWordHtml(step.revealName)
      : `<span class="tw-on">tap</span>`
  }
  if ('focus' in step) applyStudyStepFocus(step.id, step.focus, step.focus.cue !== 'none')
  syncSkipButton()
  if (step.kind === 'tap') blurQuizInput()
  syncTapHint()
  scheduleFramingSync()
}

function renderHighAnkleHud(): void {
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  playHud.classList.toggle('case-quiz', state.casePhase === 'quiz')
  const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (state.casePhase === 'learn') {
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  if (state.finished) {
    state.caseTyping = false
    typeLabel.textContent = 'CASE COMPLETE · TAP OR ESC FOR MENU'
    targetWord.classList.add('reveal')
    targetWord.classList.remove('is-long')
    targetWord.innerHTML = `<span class="tw-done">case complete</span>`
    glossLine.textContent =
      'A syndesmotic sprain is a high ankle sprain. It involves the inferior tibiofibular joint, not the ATFL.'
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  const step = HIGH_ANKLE_QUIZ[state.caseQuizIndex]
  if (!step) return
  paintCasePrompt(step)
  if (step.kind !== 'type') {
    targetWord.classList.remove('is-long')
    targetWord.classList.toggle('reveal', state.revealing)
    targetWord.innerHTML = state.revealing
      ? revealWordHtml(step.revealName)
      : `<span class="tw-on">tap</span>`
  }
  applyHighAnkleFocus(step.id, step.light, step.span)
  syncSkipButton()
  if (step.kind === 'tap') blurQuizInput()
  syncTapHint()
  scheduleFramingSync()
}

function renderAchillesHud(): void {
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  playHud.classList.toggle('case-quiz', state.casePhase === 'quiz')
  const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (state.casePhase === 'learn') {
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  if (state.finished) {
    state.caseTyping = false
    typeLabel.textContent = 'CASE COMPLETE · TAP OR ESC FOR MENU'
    targetWord.classList.add('reveal')
    targetWord.classList.remove('is-long')
    targetWord.innerHTML = `<span class="tw-done">case complete</span>`
    glossLine.textContent =
      'Achilles tendinopathy is the overuse condition. The lecture’s rehab pathway runs from symptom-management to return to sport. A rupture is a different problem.'
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  const step = ACHILLES_QUIZ[state.caseQuizIndex]
  if (!step) return
  paintCasePrompt(step)
  if (step.kind !== 'type') {
    targetWord.classList.remove('is-long')
    targetWord.classList.toggle('reveal', state.revealing)
    targetWord.innerHTML = state.revealing
      ? revealWordHtml(step.revealName)
      : `<span class="tw-on">tap</span>`
  }
  applyAchillesFocus(step.id, step.light, step.span)
  syncSkipButton()
  if (step.kind === 'tap') blurQuizInput()
  syncTapHint()
  scheduleFramingSync()
}

function renderAclHud(): void {
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  playHud.classList.toggle('case-quiz', state.casePhase === 'quiz')
  const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (state.casePhase === 'learn') {
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  if (state.finished) {
    state.caseTyping = false
    typeLabel.textContent = 'CASE COMPLETE · TAP OR ESC FOR MENU'
    targetWord.classList.add('reveal')
    targetWord.classList.remove('is-long')
    targetWord.innerHTML = `<span class="tw-done">case complete</span>`
    glossLine.textContent =
      'Anterior cruciate ligament rupture. The packed ligament is not shown torn. Sources are on the last Learn card.'
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  const step = ACL_QUIZ[state.caseQuizIndex]
  if (!step) return
  paintCasePrompt(step)
  if (step.kind !== 'type') {
    targetWord.classList.remove('is-long')
    targetWord.classList.toggle('reveal', state.revealing)
    targetWord.innerHTML = state.revealing
      ? revealWordHtml(step.revealName)
      : `<span class="tw-on">tap</span>`
  }
  const finding = step.kind === 'tap' && !state.revealing
  applyAclFocus(`${step.id}:${finding ? 'find' : 'shown'}`, finding ? 'neutral' : step.light)
  syncSkipButton()
  if (step.kind === 'tap') blurQuizInput()
  syncTapHint()
  scheduleFramingSync()
}

function renderLisfrancHud(): void {
  document.documentElement.classList.remove('ankle-case')
  document.documentElement.classList.add('study-quiet')
  playHud.classList.toggle('case-quiz', state.casePhase === 'quiz')
  const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (state.casePhase === 'learn') {
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  if (state.finished) {
    state.caseTyping = false
    typeLabel.textContent = 'CASE COMPLETE · TAP OR ESC FOR MENU'
    targetWord.classList.add('reveal')
    targetWord.classList.remove('is-long')
    targetWord.innerHTML = `<span class="tw-done">case complete</span>`
    glossLine.textContent =
      'A Lisfranc injury involves the tarsometatarsal joint complex. Keep the athlete non-weight-bearing until specialist review. Sources are on the last Learn card.'
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  const step = LISFRANC_QUIZ[state.caseQuizIndex]
  if (!step) return
  paintCasePrompt(step)
  if (step.kind !== 'type') {
    targetWord.classList.remove('is-long')
    targetWord.classList.toggle('reveal', state.revealing)
    targetWord.innerHTML = state.revealing
      ? revealWordHtml(step.revealName)
      : `<span class="tw-on">tap</span>`
  }
  applyLisfrancFocus(step.id, step.light, step.span)
  syncSkipButton()
  if (step.kind === 'tap') blurQuizInput()
  syncTapHint()
  scheduleFramingSync()
}

function renderCaseHud(): void {
  clearPromptMode()
  renderCaseHudNow()
  syncAnswerField()
}

function renderCaseHudNow(): void {
  if (state.caseKind === 'acl') {
    renderAclHud()
    return
  }
  if (state.caseKind === 'lisfranc') {
    renderLisfrancHud()
    return
  }
  if (state.caseKind === 'achilles') {
    renderAchillesHud()
    return
  }
  if (state.caseKind === 'high-ankle') {
    renderHighAnkleHud()
    return
  }
  if (isStudyCase()) {
    renderStudyHud()
    return
  }
  targetWord.classList.remove('is-long')
  document.documentElement.classList.toggle('ankle-case', state.caseActive)
  playHud.classList.toggle('case-quiz', state.caseActive && state.casePhase === 'quiz')
  const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100)
  statAcc.textContent = `${acc}%`
  syncChromeContext()

  if (state.casePhase === 'learn') {
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  if (state.finished) {
    state.caseTyping = false
    typeLabel.textContent = 'CASE COMPLETE · TAP OR ESC FOR MENU'
    targetWord.classList.add('reveal')
    targetWord.innerHTML = `<span class="tw-done">case complete</span>`
    glossLine.textContent = 'Right ankle: likely ATFL, CFL also under tension in inversion. Immediate care is RICE.'
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
    syncSkipButton()
    scheduleFramingSync()
    return
  }

  const step = currentCaseStep()
  if (!step) return
  paintCasePrompt(step)
  if (step.kind !== 'type') {
    targetWord.classList.toggle('reveal', state.revealing)
    targetWord.innerHTML = state.revealing
      ? revealWordHtml(answerNameOf(step))
      : `<span class="tw-on">tap</span>`
  }
  syncSkipButton()
  /* A tap step is not a typing field. Drop focus so the keyboard does not
     stay up from the previous type question and hide "Tap the model". */
  if (step.kind === 'tap') blurQuizInput()
  syncTapHint()
  scheduleFramingSync()
}

function paintCasePrompt(
  step: AnkleQuizStep | ActionQuizStep | HamQuizStep | HighAnkleQuizStep | AchillesQuizStep | LisfrancQuizStep | PreventionQuizStep | AclQuizStep | DemandsQuizStep | FasterQuizStep | StrongerQuizStep | LastingQuizStep | ChangingQuizStep | RecoveringQuizStep,
): void {
  const mode = quizAnswerMode(step)
  state.caseTyping = acceptsTypedInput(mode) && !state.revealing
  promptBlock.classList.toggle('is-choice', mode === 'choice')
  promptBlock.classList.toggle('is-revealing', state.revealing)
  const verb = mode === 'tap' ? 'TAP IT' : mode === 'choice' ? 'CHOOSE' : 'TYPE IT'
  typeLabel.textContent = `${verb} · ${step.region}`
  if (state.revealing && state.missed) {
    const name = answerNameOf(step)
    glossLine.textContent = name ? `It was ${name}` : step.prompt
    glossLine.classList.add('show', 'is-wrong')
  } else {
    glossLine.textContent =
      state.revealing && step.kind === 'type'
        ? step.reveal
        : state.revealing && step.kind === 'tap'
          ? step.correct
          : step.prompt
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
  }
  if (step.kind !== 'type') return
  targetWord.classList.toggle('is-long', step.official.length > 28 && (state.revealing || mode === 'type'))
  renderCaseTypeWord(step)
}

function renderCaseTypeWord(step: AnkleTypeStep | ActionTypeStep | HamTypeStep | HighAnkleTypeStep | AchillesTypeStep | LisfrancTypeStep | PreventionTypeStep | AclTypeStep | DemandsTypeStep | FasterTypeStep | StrongerTypeStep | LastingTypeStep | ChangingTypeStep | RecoveringTypeStep): void {
  if (!state.revealing && quizAnswerMode(step) === 'choice') {
    targetWord.classList.remove('reveal')
    targetWord.replaceChildren()
    return
  }
  if (state.revealing) {
    targetWord.classList.add('reveal')
    targetWord.innerHTML = revealWordHtml(step.official)
    return
  }
  targetWord.classList.remove('reveal')
  const compactTyped = compactLetters(state.typed)
  const names = [step.official, ...step.aliases]
  const wrongAt = firstWrongIndex(state.typed, names)
  const graded = bookReadActive()
    ? bookShowsWrongMark(caseTypeContrast(state.typed, 'confirm') != null)
    : wrongAt >= 0
  const painted = typedWordMarkup(step.official, compactTyped, graded ? wrongAt : -1, () => 'tw-blank')
  targetWord.innerHTML = (painted.sawWrong ? wrongMarkHtml() : '') + painted.html
}

function onCaseFieldInput(): void {
  if (!state.caseTyping || state.finished || state.revealing) {
    hiddenInput.value = ''
    return
  }
  const step = caseTypeStep()
  const raw = hiddenInput.value
  const cleaned = sanitizeTypedInput(raw)
  if (cleaned !== raw) hiddenInput.value = cleaned
  const prev = state.typed
  const added = compactLetters(cleaned).length > compactLetters(prev).length
  state.typed = cleaned
  const contrast = caseTypeContrast(cleaned, 'live')
  const names = step ? [step.official, ...step.aliases] : []
  if (step && !contrast && added && !bookReadActive() && firstWrongIndex(cleaned, names) >= 0) playWrongTick()
  else if (!contrast && cleaned.length !== prev.length) playKeyTap()
  updateHud()
  if (contrast) {
    if (cleaned !== prev) playWrongTick()
    glossLine.textContent = ensureItWas(contrast, step?.official ?? '')
    glossLine.classList.add('show', 'is-wrong')
    return
  }
  if (step && caseTypeMatches(cleaned)) void onCaseCorrect()
}

function onCaseChar(ch: string): void {
  if (!state.caseTyping || state.finished || state.revealing) return
  const step = caseTypeStep()
  if (!step) return
  state.typed += ch
  const contrast = caseTypeContrast(state.typed, 'live')
  if (!contrast && !bookReadActive() && firstWrongIndex(state.typed, [step.official, ...step.aliases]) >= 0) playWrongTick()
  else if (!contrast) playKeyTap()
  updateHud()
  if (contrast) {
    playWrongTick()
    glossLine.textContent = ensureItWas(contrast, step.official)
    glossLine.classList.add('show', 'is-wrong')
    return
  }
  if (caseTypeMatches(state.typed)) void onCaseCorrect()
}

function onCaseConfirm(): void {
  if (state.finished) {
    showMenu()
    return
  }
  if (!state.caseTyping || state.casePhase !== 'quiz' || state.revealing) return
  const step = caseTypeStep()
  if (!step || quizAnswerMode(step) !== 'type') return
  const names = [step.official, ...step.aliases]
  if (!caseCheckReady(state.typed, step.official, names)) {
    notePartialType()
    return
  }
  const contrast = caseTypeContrast(state.typed, 'confirm')
  if (contrast) {
    playWrongTick()
    state.attempts += 1
    state.revealing = true
    state.missed = true
    updateHud()
    glossLine.textContent = ensureItWas(contrast, step.official)
    glossLine.classList.add('show', 'is-wrong')
    syncCheckButton()
    focusInputNow()
    return
  }
  if (caseTypeMatches(state.typed, 'confirm')) {
    void onCaseCorrect()
    return
  }
  if (bookReadActive() && compactLetters(state.typed).length >= letterCountOf(step.official)) {
    state.attempts += 1
    state.revealing = true
    state.missed = true
    updateHud()
    focusInputNow()
  }
}

function onCaseTap(clientX: number, clientY: number): void {
  if (state.casePhase !== 'quiz' || state.revealing || state.finished || state.caseTyping) return
  if (isStudyCase()) {
    onStudyTap(clientX, clientY)
    return
  }
  if (state.caseKind === 'acl') {
    const step = ACL_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'tap') return
    const picked = scene.pickKnee(clientX, clientY)
    const graded = gradeAclTap(step, picked?.hit ?? null)
    if (!graded.ok) {
      playWrongTick()
      showCommittedWrong(graded.message, answerNameOf(step))
      return
    }
    void onCaseCorrect(graded.message)
    return
  }
  if (state.caseKind === 'lisfranc') {
    const step = LISFRANC_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'tap') return
    const picked = scene.pickLisfranc(clientX, clientY)
    const graded = gradeLisfrancTap(step, picked?.hit ?? null)
    if (!graded.ok) {
      playWrongTick()
      showCommittedWrong(graded.message, answerNameOf(step))
      return
    }
    void onCaseCorrect(graded.message)
    return
  }
  if (state.caseKind === 'achilles') {
    const step = ACHILLES_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'tap') return
    const picked = scene.pickAchilles(clientX, clientY)
    const graded = gradeAchillesTap(step, picked?.hit ?? null)
    if (!graded.ok) {
      playWrongTick()
      showCommittedWrong(graded.message, answerNameOf(step))
      return
    }
    void onCaseCorrect(graded.message)
    return
  }
  if (state.caseKind === 'high-ankle') {
    const step = HIGH_ANKLE_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'tap') return
    const picked = scene.pickHighAnkle(clientX, clientY)
    const graded = gradeHighAnkleTap(step, picked?.hit ?? null)
    if (!graded.ok) {
      playWrongTick()
      showCommittedWrong(graded.message, answerNameOf(step))
      return
    }
    void onCaseCorrect(graded.message)
    return
  }
  const step = ANKLE_QUIZ[state.caseQuizIndex]
  if (!step || step.kind !== 'tap') return
  const picked = scene.pickAnkle(clientX, clientY)
  const graded = gradeAnkleTap(step, picked?.hit ?? null)
  if (!graded.ok) {
    playWrongTick()
    showCommittedWrong(graded.message, answerNameOf(step))
    return
  }
  void onCaseCorrect(graded.message)
}

function onStudyTap(clientX: number, clientY: number): void {
  const picked = scene.pickStudy(clientX, clientY)
  const hit = picked?.hit ?? null
  if (state.caseKind === 'prevention' || state.caseKind === 'demands' || state.caseKind === 'faster' || state.caseKind === 'stronger' || state.caseKind === 'lasting' || state.caseKind === 'changing' || state.caseKind === 'recovering') return
  if (state.caseKind === 'hamstring') {
    const step = HAMSTRING_QUIZ[state.caseQuizIndex]
    if (!step || step.kind !== 'tap') return
    const graded = gradeHamstringTap(step, hit)
    if (!graded.ok) {
      playWrongTick()
      showCommittedWrong(graded.message, answerNameOf(step))
      return
    }
    void onCaseCorrect(graded.message)
    return
  }
  const step = ACTION_QUIZ[state.caseQuizIndex]
  if (!step || step.kind !== 'tap') return
  const graded = gradeActionTap(step, hit)
  if (!graded.ok) {
    playWrongTick()
    showCommittedWrong(graded.message, answerNameOf(step))
    return
  }
  void onCaseCorrect(graded.message)
}

async function onCaseCorrect(message?: string): Promise<void> {
  const step = currentCaseStep()
  if (!step || state.revealing) return
  state.missed = false
  state.revealing = true
  state.correct += 1
  state.attempts += 1
  state.caseTyping = false
  playCorrectChime()
  hiddenInput.value = ''
  if (message) glossLine.textContent = message
  updateHud()
  if (step.kind === 'tap' && message) {
    glossLine.textContent = message
    glossLine.classList.add('show')
    glossLine.classList.remove('is-wrong')
  }
  // Screenshot QA can park on the filled official before the quiz moves on.
  if (revealHold) await revealHold
  if (skipRevealAdvance) {
    skipRevealAdvance = false
    return
  }
  await wait(1100)
  advanceCaseQuiz()
}

let revealHold: Promise<void> | null = null
let releaseRevealHoldFn = (): void => {}
let skipRevealAdvance = false

function armRevealHold(): void {
  skipRevealAdvance = false
  revealHold = new Promise((resolve) => {
    releaseRevealHoldFn = () => {
      skipRevealAdvance = true
      revealHold = null
      resolve()
    }
  })
}

function releaseRevealHold(): void {
  releaseRevealHoldFn()
  releaseRevealHoldFn = () => {}
}

function revealCaseAnswer(): void {
  if (!state.caseActive || state.casePhase !== 'quiz' || state.revealing || state.finished) return
  const step = currentCaseStep()
  if (!step) return
  state.attempts += 1
  state.revealing = true
  state.missed = true
  state.caseTyping = false
  state.typed = ''
  hiddenInput.value = ''
  if (state.caseKind === 'ankle' && step.kind === 'tap') {
    const ankle = ANKLE_QUIZ[state.caseQuizIndex]
    if (ankle && ankle.kind === 'tap') scene.setAnkleEmphasis(ankle.accept[0] === 'cfl' ? 'cfl' : 'atfl')
  }
  updateHud()
  focusInputNow()
}

function advanceCaseQuiz(): void {
  if (!state.caseActive) return
  if (state.caseKind === 'ankle') scene.setAnkleEmphasis('none')
  state.revealing = false
  state.missed = false
  state.typed = ''
  hiddenInput.value = ''
  state.caseQuizIndex += 1
  if (state.caseQuizIndex >= caseQuizTotal()) {
    state.finished = true
    state.caseTyping = false
    updateHud()
    syncRevision()
    return
  }
  updateHud()
  syncRevision()
  if (state.caseTyping) focusInput()
}

caseBack.addEventListener('click', () => {
  if (!state.caseActive || state.casePhase !== 'learn' || state.caseLearnIndex === 0) return
  state.caseLearnIndex -= 1
  pillRound.textContent = `${state.caseLearnIndex + 1} / ${caseLearnTotal()}`
  renderLearnCard()
  syncRevision()
  scheduleFramingSync()
})

caseNext.addEventListener('click', () => {
  advanceCaseLearn()
})

caseQuizJump.addEventListener('click', () => {
  jumpFromLearnToQuiz()
})

caseReplay.addEventListener('click', () => {
  if (state.caseKind === 'high-ankle' || state.caseKind === 'achilles' || state.caseKind === 'lisfranc' || state.caseKind === 'acl') return
  if (isStudyCase()) scene.replayStudyCue()
  else scene.replayAnkleMotion()
})

function qaEntry(
  subject: 'bones' | 'muscles' | 'tissue' | 'cartilage' | 'attachments',
  id: string,
  side?: 'l' | 'r',
): ViewSelection {
  if (subject === 'attachments') {
    const row = hipAttachmentById(id)
    if (!row) throw new Error(`unknown attachment ${id}`)
    const clicked = row.meshNames.find((n) => meshSide(n) === (side ?? 'l')) ?? row.meshNames[0]!
    return {
      kind: 'attachment',
      id,
      displayName: `${row.muscleName} — ${row.siteName}`,
      regionLabel: attachmentRegionLabel(row),
      meshNames: [...row.meshNames],
      side: meshSide(clicked),
      clickedMesh: clicked,
    }
  }
  if (subject === 'cartilage') {
    const row = CARTILAGE.find((c) => c.id === id)
    if (!row) throw new Error(`unknown cartilage ${id}`)
    const clicked = row.meshNames.find((n) => meshSide(n) === 'r') ?? row.meshNames[0]!
    return {
      kind: 'cartilage',
      id,
      displayName: row.displayName,
      regionLabel: CARTILAGE_REGION_LABEL[row.region],
      meshNames: row.meshNames,
      side: meshSide(clicked),
      clickedMesh: clicked,
    }
  }
  if (subject === 'tissue') {
    const row = TISSUE.find((t) => t.id === id)
    if (!row) throw new Error(`unknown tissue ${id}`)
    const want = side ?? 'r'
    const clicked = row.meshNames.find((n) => meshSide(n) === want) ?? row.meshNames[0]!
    return {
      kind: 'tissue',
      id,
      displayName: row.displayName,
      regionLabel: TISSUE_REGION_LABEL[row.region],
      meshNames: row.meshNames,
      side: meshSide(clicked),
      clickedMesh: clicked,
    }
  }
  if (subject === 'muscles') {
    const muscle = allViewMuscles().find((m) => m.id === id)
    if (!muscle) throw new Error(`unknown muscle ${id}`)
    const clicked = muscle.meshNames.find((n) => meshSide(n) === 'l') ?? muscle.meshNames[0]!
    return {
      kind: 'muscle',
      id,
      displayName: muscle.displayName,
      regionLabel: VIEW_MUSCLE_REGION_LABEL[muscle.region],
      meshNames: muscle.meshNames,
      side: meshSide(clicked),
      clickedMesh: clicked,
    }
  }
  const bone = AXIAL_BONES.find((b) => b.id === id)
  if (!bone) throw new Error(`unknown bone ${id}`)
  const clicked = bone.meshNames.find((n) => meshSide(n) === 'l') ?? bone.meshNames[0]!
  return {
    kind: 'bone',
    id,
    displayName: bone.displayName,
    regionLabel: REGION_LABEL[bone.region],
    meshNames: bone.meshNames,
    side: meshSide(clicked),
    clickedMesh: clicked,
  }
}

function pinForcedKeyboard(px: number): void {
  forcedKeyboardInset = px
  keyboardProbe = null
  keyboardProbeFocused = null
  syncKeyboardInset()
}

async function qaShowQuiz(
  subject: 'bones' | 'muscles' | 'attachments' | 'ligaments' | 'landmarks',
  id: string,
  keyboardPx: number,
  level: Level = 'memory',
  promptIndex = 0,
): Promise<FramingReport> {
  pinForcedKeyboard(keyboardPx)
  if (state.caseActive || scene.isAnkleCase() || scene.isStudyCase() || scene.isKneeCase()) {
    scene.exitAnkleCase()
    scene.exitStudyCase()
    scene.exitKneeCase()
    state.caseActive = false
    state.caseTyping = false
    state.caseKind = 'ankle'
    appliedFocusId = ''
    document.documentElement.classList.remove('ankle-case', 'study-quiet', 'case-learn', 'book-read')
    casePanel.hidden = true
  }
  closeSpecialTests()
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.subject = subject
  state.playing = true
  state.finished = false
  state.revealing = false
  state.missed = false
  state.viewing = false
  state.mode = level
  state.levels = [level]
  state.levelIndex = 0
  state.typed = ''
  state.correct = 0
  state.attempts = 0
  menuOverlay.hidden = true
  playHud.hidden = false
  viewPanel.hidden = true
  viewPanel.classList.remove('is-expanded')
  chromeTop.hidden = false
  chromeTop.classList.remove('is-view')
  viewFilters.hidden = true
  viewFilters.classList.remove('is-quiz')
  sideViews.hidden = true
  scene.setLook('solid')
  syncLookButtons()
  if (subject === 'muscles') await scene.setSubjectAsync('muscles')
  else if (subject === 'ligaments') await scene.setSubjectAsync('ligaments')
  else if (subject === 'attachments') await scene.setSubjectAsync('attachments')
  else if (subject === 'landmarks') await scene.setSubjectAsync('landmarks')
  else scene.setSubject('bones')
  if (!state.playing) return scene.getFramingReport()
  const landmark = subject === 'landmarks' ? BONE_LANDMARKS.find((row) => row.id === id) : undefined
  const sel =
    subject === 'ligaments' || subject === 'landmarks'
      ? null
      : qaEntry(subject === 'attachments' ? 'attachments' : subject, id)
  const attachment = subject === 'attachments' ? hipAttachmentById(id) : undefined
  const ligament = subject === 'ligaments' ? ligamentToEntry(id) : null
  state.queue = [
    subject === 'muscles'
      ? muscleToEntry(MUSCLES.find((m) => m.id === id)!)
      : subject === 'attachments'
        ? attachmentToEntry(attachment!)
        : subject === 'ligaments'
          ? ligament!
          : subject === 'landmarks'
            ? landmarkToEntry(landmark!)
            : boneToEntry(AXIAL_BONES.find((b) => b.id === id)!),
  ]
  state.index = 0
  state.promptIndex = attachment ? Math.min(promptIndex, attachment.prompts.length - 1) : 0
  updateHud()
  syncFramingInsetsNow()
  if (ligament) scene.setTarget(ligament.meshNames, ligament.view ?? viewForTissueId(ligament.id))
  else if (landmark) scene.setTarget([...landmark.meshNames], landmark.view)
  else if (sel) scene.setTarget(sel.meshNames, catalogViewFor(sel.kind, sel.id))
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  return scene.getFramingReport()
}

async function qaShowView(
  subject: 'bones' | 'muscles' | 'tissue' | 'cartilage' | 'attachments',
  id: string,
  side?: 'l' | 'r',
): Promise<FramingReport> {
  pinForcedKeyboard(0)
  scene.setLook('solid')
  if (!state.viewing) await startView()
  scene.setLook('solid')
  syncLookButtons()
  if (subject === 'tissue') {
    const row = TISSUE.find((item) => item.id === id)
    if (row?.kind === 'ligament') viewLigamentsVisible = true
    else viewTissueVisible = true
    applyViewDisplay()
  }
  if (subject === 'cartilage') {
    viewCartilageVisible = true
    applyViewDisplay()
  }
  if (subject === 'attachments') {
    viewSubjectFilter = 'attachments'
    applyViewDisplay()
    if (id === 'browse' || id.startsWith('browse-')) {
      applyViewSelection(null)
      const names = HIP_ATTACHMENTS.flatMap((row) => [...row.meshNames])
      const face = id === 'browse-anterior' ? 'anterior' : id === 'browse-lateral' ? 'lateral' : 'posterior'
      syncFramingInsetsNow()
      scene.frameViewSelection(names, face)
      await scene.whenPoseSettled()
      syncFramingInsetsNow()
      await scene.whenPoseSettled()
      return scene.getFramingReport()
    }
  }
  const sel = qaEntry(subject, id, side)
  viewPanel.classList.add('is-expanded')
  viewPanelToggle.setAttribute('aria-expanded', 'true')
  applyViewSelection(sel)
  syncFramingInsetsNow()
  scene.frameViewSelection(meshesToFrame(sel), catalogViewFor(sel.kind, sel.id))
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  return scene.getFramingReport()
}

function qaShowCommonBones(): { count: number; total: number; label: string } {
  if (state.viewing) {
    scene.exitView()
    state.viewing = false
  }
  state.playing = false
  state.subject = 'bones'
  commonBonesOnly = true
  showMenu()
  return {
    count: filterCommonBones().length,
    total: AXIAL_BONES.length,
    label: poolCount.textContent ?? '',
  }
}

async function qaShowStudy(): Promise<Record<string, unknown>> {
  pinForcedKeyboard(0)
  if (state.caseActive || state.playing) showMenu()
  if (!state.viewing) await startView()
  applyViewSelection(null)
  viewPanel.classList.remove('is-expanded', 'has-selection')
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  const contextStyle = getComputedStyle(document.querySelector('#chrome-context')!)
  return {
    viewing: state.viewing,
    context: (quizContext.textContent ?? '').trim(),
    contextDisplay: contextStyle.display,
  }
}

async function qaShowAnkle(
  mode: 'menu' | 'learn' | 'motion' | 'injury' | 'ligaments' | 'type' | 'tap' | 'palpation',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    const btn = btnAnkleCase
    const rect = btn.getBoundingClientRect()
    return {
      title: btn.querySelector('.mode-title')?.textContent ?? '',
      sub: btn.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8,
    }
  }
  if (!state.caseActive || state.caseKind !== 'ankle') await startAnkleCase('learn')
  if (mode === 'learn' || mode === 'motion' || mode === 'injury' || mode === 'ligaments') {
    state.casePhase = 'learn'
    state.caseLearnIndex = mode === 'ligaments' ? 2 : 1
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
    scene.holdAnklePose(mode === 'injury' ? ANKLE_INJURY_U : 0)
  } else {
    const index = mode === 'type' ? 0 : mode === 'tap' ? 2 : 4
    state.casePhase = 'quiz'
    state.caseQuizIndex = index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = mode === 'type' ? 'at' : ''
    casePanel.hidden = true
    playHud.hidden = false
    scene.holdAnklePose(0)
    scene.setAnkleEmphasis('none')
    scene.setAnkleLigamentLabels(false)
    renderCaseHud()
  }
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  const prompt = promptBlock.getBoundingClientRect()
  const skip = skipBtn.getBoundingClientRect()
  const panel = casePanel.getBoundingClientRect()
  return {
    ...scene.getAnkleReport(),
    mode,
    keyboard: currentKeyboardInset(),
    promptBottom: Math.round(prompt.bottom),
    skipBottom: Math.round(skip.bottom),
    skipHidden: skipBtn.hidden,
    panelHidden: casePanel.hidden,
    panelTop: Math.round(panel.top),
    title: caseTitle.textContent,
    prompt: glossLine.textContent,
    label: typeLabel.textContent,
    innerHeight: window.innerHeight,
  }
}

function qaBookFrame(): Record<string, unknown> {
  const stage = document.querySelector<HTMLElement>('.stage')
  const canvas = document.querySelector<HTMLElement>('#main-canvas')
  const sides = document.querySelector<HTMLElement>('#side-views')
  const column = casePanel.hidden ? promptBlock : casePanel
  const rect = column.getBoundingClientRect()
  const para = caseBody.querySelector('p')
  const paraStyle = para ? getComputedStyle(para) : null
  const fontSize = paraStyle ? Number.parseFloat(paraStyle.fontSize) : 0
  const lineHeight = paraStyle ? Number.parseFloat(paraStyle.lineHeight) : 0
  const blank = targetWord.querySelector<HTMLElement>('.tw-mark')
  const before = blank ? getComputedStyle(blank, '::before') : null
  const caret = targetWord.querySelector<HTMLElement>('.tw-caret')
  const after = caret ? getComputedStyle(caret, '::after') : null
  const veil = getComputedStyle(playHud, '::after')
  const stageStyle = stage ? getComputedStyle(stage) : null
  const stagePainted = !!stageStyle && stageStyle.display !== 'none' && stageStyle.visibility !== 'hidden'
  return {
    bookRead: document.documentElement.classList.contains('book-read'),
    stageDisplay: stagePainted ? stageStyle.display : 'none',
    canvasShown: Boolean(stagePainted && canvas && canvas.offsetWidth > 0 && canvas.offsetHeight > 0),
    sideDisplay: sides ? getComputedStyle(sides).display : '',
    studyActive: scene.isStudyCase(),
    lesson: (bookLesson.textContent ?? '').trim(),
    bookProgress: (bookProgress.textContent ?? '').trim(),
    columnWidth: Math.round(rect.width),
    paraFont: fontSize,
    paraLeading: fontSize > 0 && Number.isFinite(lineHeight) ? Math.round((lineHeight / fontSize) * 100) / 100 : 0,
    blankRule: before ? Number.parseFloat(before.height) : 0,
    blankRadius: before?.borderRadius ?? '',
    caretWidth: after ? Number.parseFloat(after.width) : 0,
    veilDisplay: veil.display,
  }
}

function qaTypeBar(): Record<string, unknown> {
  const prompt = promptBlock.getBoundingClientRect()
  const skip = skipBtn.getBoundingClientRect()
  const word = targetWord.getBoundingClientRect()
  const gloss = glossLine.getBoundingClientRect()
  const chrome = chromeTop.getBoundingClientRect()
  const choiceButtons = [...typeChoices.querySelectorAll<HTMLButtonElement>('.type-choice')]
  const checkBtn = document.querySelector<HTMLButtonElement>('#check-btn')
  const check = checkBtn?.getBoundingClientRect()
  const inputStyle = getComputedStyle(hiddenInput)
  const wordStyle = getComputedStyle(targetWord)
  const hintStyle = getComputedStyle(tapHint)
  const checkStyle = checkBtn ? getComputedStyle(checkBtn) : null
  const promptStyle = getComputedStyle(promptBlock)
  const menuLook = document.querySelector('#menu-overlay [data-look]')
  const quizLook = document.querySelector('#quiz-look')
  const lookStyle = quizLook ? getComputedStyle(quizLook) : null
  return {
    inset: currentKeyboardInset(),
    innerHeight: window.innerHeight,
    promptBottom: Math.round(prompt.bottom),
    skipBottom: Math.round(skip.bottom),
    wordTop: Math.round(word.top),
    wordBottom: Math.round(word.bottom),
    wordHeight: Math.round(word.height),
    hudHidden: playHud.hidden,
    skipHidden: skipBtn.hidden,
    skipText: (skipBtn.textContent ?? '').replace(/\s+/g, ' ').trim(),
    checkHidden: !checkBtn || checkBtn.hidden || checkStyle?.display === 'none',
    checkDisabled: Boolean(checkBtn?.disabled),
    checkText: (checkBtn?.textContent ?? '').trim(),
    checkBg: checkStyle?.backgroundColor ?? '',
    checkBottom: check ? Math.round(check.bottom) : 0,
    menuHidden: menuOverlay.hidden,
    caseHidden: casePanel.hidden,
    caseTitle: caseTitle.textContent ?? '',
    tapText: (tapHint.textContent ?? '').trim(),
    tapVisible: hintStyle.display !== 'none' && tapHint.classList.contains('is-visible'),
    label: (typeLabel.textContent ?? '').trim(),
    prompt: (glossLine.textContent ?? '').trim(),
    glossTop: Math.round(gloss.top),
    glossBottom: Math.round(gloss.bottom),
    chromeBottom: Math.round(chrome.bottom),
    choiceCount: typeChoices.hidden ? 0 : choiceButtons.length,
    choices: typeChoices.hidden
      ? []
      : choiceButtons.map((btn) => {
          const rect = btn.getBoundingClientRect()
          return {
            text: (btn.textContent ?? '').replace(/\s+/g, ' ').trim(),
            shown: btn.classList.contains('is-shown'),
            wrong: btn.classList.contains('is-wrong'),
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom),
            height: Math.round(rect.height),
            width: Math.round(rect.width),
          }
        }),
    context: (quizContext.textContent ?? '').trim(),
    progress: (pillRound.textContent ?? '').trim(),
    progressWidth: quizProgressFill.style.width,
    round: quizRound.hidden ? '' : (quizRound.textContent ?? '').trim(),
    promptPanel: promptBlock.classList.contains('panel'),
    promptBg: promptStyle.backgroundColor,
    promptShadow: promptStyle.boxShadow,
    menuLook: Boolean(menuLook),
    lookVisible: Boolean(lookStyle && lookStyle.display !== 'none' && !quizLook?.hasAttribute('hidden')),
    wordText: (targetWord.textContent ?? '').replace(/\s+/g, ' ').trim(),
    wordMarks: targetWord.querySelectorAll('.tw-mark').length,
    wordCaret: Boolean(targetWord.querySelector('.tw-caret')),
    wordFont: Number.parseFloat(wordStyle.fontSize),
    choiceQuestion: promptBlock.classList.contains('is-choice'),
    revealing: state.revealing,
    typeFieldHidden: getComputedStyle(document.querySelector('#type-field')!).display === 'none',
    readOnly: hiddenInput.readOnly,
    inputBorder: inputStyle.borderTopWidth,
    inputColor: inputStyle.color,
    inputFill: inputStyle.getPropertyValue('-webkit-text-fill-color') || inputStyle.color,
    focused: document.activeElement === hiddenInput,
    sheetHidden: menuSheet.hidden,
  }
}

function qaSetKeyboardViewport(probe: {
  innerHeight: number
  visualHeight: number
  offsetTop: number
  scrollY: number
  focused: boolean
  arm: boolean
} | null): Record<string, unknown> {
  forcedKeyboardInset = null
  if (!probe) {
    keyboardProbe = null
    keyboardProbeFocused = null
    syncKeyboardInset()
    return qaTypeBar()
  }
  keyboardProbe = {
    innerHeight: probe.innerHeight,
    visualHeight: probe.visualHeight,
    offsetTop: probe.offsetTop,
    scrollY: probe.scrollY,
  }
  keyboardProbeFocused = probe.focused
  if (probe.arm) armKeyboardLift()
  syncKeyboardInset()
  return qaTypeBar()
}

function qaLayout(): Record<string, unknown> {
  const chrome = chromeTop.getBoundingClientRect()
  const panel = casePanel.getBoundingClientRect()
  const prompt = promptBlock.getBoundingClientRect()
  const context = quizContext.getBoundingClientRect()
  const promptStyle = getComputedStyle(promptBlock)
  const licence = document.querySelector<HTMLElement>('.footer-attr')
  const licenceStyle = licence ? getComputedStyle(licence) : null
  const bg = promptStyle.backgroundColor
  const shadow = promptStyle.boxShadow
  const transparent = bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)'
  return {
    chromeTop: Math.round(chrome.top),
    chromeBottom: Math.round(chrome.bottom),
    chromeLeft: Math.round(chrome.left),
    chromeRight: Math.round(chrome.right),
    contextLeft: Math.round(context.left),
    contextRight: Math.round(context.right),
    contextText: (quizContext.textContent ?? '').trim(),
    panelHidden: casePanel.hidden,
    panelTop: Math.round(panel.top),
    panelBottom: Math.round(panel.bottom),
    panelLeft: Math.round(panel.left),
    panelRight: Math.round(panel.right),
    title: caseTitle.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    promptTop: Math.round(prompt.top),
    promptBottom: Math.round(prompt.bottom),
    promptBg: bg,
    promptShadow: shadow,
    promptRaised: !transparent || (shadow !== 'none' && shadow !== ''),
    skipBottom: Math.round(skipBtn.getBoundingClientRect().bottom),
    skipHidden: skipBtn.hidden,
    licenceText: (licence?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    licenceSize: licenceStyle ? Number.parseFloat(licenceStyle.fontSize) : 0,
    licenceOpacity: licenceStyle ? Number.parseFloat(licenceStyle.opacity) : 1,
    licenceTop: licence ? Math.round(licence.getBoundingClientRect().top) : 0,
    licenceBottom: licence ? Math.round(licence.getBoundingClientRect().bottom) : 0,
    licenceLeft: licence ? Math.round(licence.getBoundingClientRect().left) : 0,
    licenceRight: licence ? Math.round(licence.getBoundingClientRect().right) : 0,
    licenceDisplay: licenceStyle?.display ?? '',
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    progress: (pillRound.textContent ?? '').trim(),
  }
}

async function qaShowStudyCase(
  kind: 'actions' | 'hamstring',
  mode: 'menu' | 'learn' | 'type' | 'tap' | 'peak' | 'rest',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    const sport = btnMuscleActions
    const ham = btnHamstringCase
    const target = kind === 'actions' ? sport : ham
    target.scrollIntoView({ block: 'center' })
    const sportRect = sport.getBoundingClientRect()
    const hamRect = ham.getBoundingClientRect()
    return {
      sportTitle: sport.querySelector('.mode-title')?.textContent ?? '',
      hamTitle: ham.querySelector('.mode-title')?.textContent ?? '',
      sportVisible: sportRect.width > 8 && sportRect.bottom > 0 && sportRect.top < window.innerHeight,
      hamVisible: hamRect.width > 8 && hamRect.bottom > 0 && hamRect.top < window.innerHeight,
      ...qaLayout(),
    }
  }
  if (!state.caseActive || state.caseKind !== kind) await startStudyCase(kind)
  const learn = kind === 'hamstring' ? HAMSTRING_LEARN : ACTION_LEARN
  const quiz = kind === 'hamstring' ? HAMSTRING_QUIZ : ACTION_QUIZ
  if (mode === 'learn' || mode === 'peak' || mode === 'rest') {
    const motionIndex = learn.findIndex((card) => card.motion)
    const index = mode === 'learn' ? 0 : motionIndex
    state.casePhase = 'learn'
    state.caseLearnIndex = index < 0 ? 0 : index
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
    const card = learn[state.caseLearnIndex]
    const holdPeak = mode === 'peak' || (mode === 'learn' && !!card && card.focus.cue !== 'none')
    if (card) scene.holdStudyCue(holdPeak ? 1 : 0)
  } else {
    const index = quiz.findIndex((step) => step.kind === (mode === 'tap' ? 'tap' : 'type'))
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    renderCaseHud()
  }
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  return { ...scene.getStudyReport(), ...qaLayout(), mode, kind }
}

/** Let a learn card or quiz step play its cue. Does not freeze the pose. */
async function qaPlayStudy(
  kind: 'actions' | 'hamstring',
  phase: 'learn' | 'quiz',
  which: number | string,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(0)
  if (!state.caseActive || state.caseKind !== kind) await startStudyCase(kind)
  appliedFocusId = ''
  if (phase === 'learn') {
    state.casePhase = 'learn'
    state.caseLearnIndex = typeof which === 'number' ? which : 0
    state.finished = false
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const quiz = kind === 'hamstring' ? HAMSTRING_QUIZ : ACTION_QUIZ
    const id = String(which)
    const index = quiz.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    hiddenInput.value = ''
    casePanel.hidden = true
    playHud.hidden = false
    renderCaseHud()
  }
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  return { ...scene.getStudyReport(), ...qaLayout(), phase, kind }
}

function qaStudySample(): Record<string, unknown> {
  return { ...scene.getStudyReport(), ...qaLayout() }
}

function qaReplayStudy(): Record<string, unknown> {
  scene.replayStudyCue()
  return qaStudySample()
}

/** In-page pointer drag. OrbitControls listens on the canvas; this is not an OS mouse drag. */
function qaOrbitStudy(): Record<string, unknown> {
  const rect = mainCanvas.getBoundingClientRect()
  const x = rect.left + rect.width * 0.55
  const y = rect.top + rect.height * 0.42
  const fire = (type: string, cx: number, cy: number, buttons: number) => {
    mainCanvas.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: cx,
        clientY: cy,
        button: 0,
        buttons,
        isPrimary: true,
      }),
    )
  }
  fire('pointerdown', x, y, 1)
  fire('pointermove', x + 72, y + 28, 1)
  fire('pointerup', x + 72, y + 28, 0)
  return qaStudySample()
}

function qaSetViewDisplay(partial: {
  subjectFilter?: ViewSubjectFilter
  muscleLayer?: MuscleLayerFilter
  cartilageVisible?: boolean
  ligamentsVisible?: boolean
  tissueVisible?: boolean
  landmarksVisible?: boolean
}): {
  subjectFilter: ViewSubjectFilter
  muscleLayer: MuscleLayerFilter
  cartilageVisible: boolean
  ligamentsVisible: boolean
  tissueVisible: boolean
  landmarksVisible: boolean
} {
  if (partial.subjectFilter !== undefined) viewSubjectFilter = partial.subjectFilter
  if (partial.muscleLayer !== undefined) muscleLayerFilter = partial.muscleLayer
  if (partial.cartilageVisible !== undefined) viewCartilageVisible = partial.cartilageVisible
  if (partial.ligamentsVisible !== undefined) viewLigamentsVisible = partial.ligamentsVisible
  if (partial.tissueVisible !== undefined) viewTissueVisible = partial.tissueVisible
  if (partial.landmarksVisible !== undefined) viewLandmarksVisible = partial.landmarksVisible
  applyViewDisplay()
  return {
    subjectFilter: viewSubjectFilter,
    muscleLayer: muscleLayerFilter,
    cartilageVisible: viewCartilageVisible,
    ligamentsVisible: viewLigamentsVisible,
    tissueVisible: viewTissueVisible,
    landmarksVisible: viewLandmarksVisible,
  }
}

function qaViewChrome(): Record<string, unknown> {
  const box = (el: Element | null) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }
  }
  const visible = (el: Element) => {
    const cs = getComputedStyle(el)
    return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0
  }
  const filters = document.querySelector<HTMLElement>('.view-filters')
  const groups = filters
    ? [...filters.querySelectorAll<HTMLElement>('.view-filter-group')].filter(visible)
    : []
  const btns = filters
    ? [...filters.querySelectorAll<HTMLButtonElement>('.view-filter-btn')].filter(visible)
    : []
  const uniqueYs = [...new Set(btns.map((b) => Math.round(b.getBoundingClientRect().top)))]
  const canvas = document.querySelector('#main-canvas') ?? document.querySelector('canvas')
  const handle = document.querySelector('#view-panel-handle-label')
  const panel = document.querySelector('#view-panel')
  const ligamentBtn = document.querySelector('#btn-view-ligaments')
  const tissueBtn = document.querySelector('#btn-view-tissue')
  const landmarkBtn = document.querySelector('#btn-view-landmarks')
  const menuBtn = document.querySelector('#btn-menu-top')
  const licence = document.querySelector<HTMLElement>('.footer-attr')
  const licenceStyle = licence ? getComputedStyle(licence) : null
  const licenceBox = box(licence)
  const deepBtn = btns.find((b) => /deep/i.test((b.textContent || '').trim()))
  const deepBox = box(deepBtn ?? null)
  return {
    groupCount: groups.length,
    groupLabels: groups.map((g) => g.getAttribute('aria-label')),
    btnLabels: btns.map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim()),
    btnHeights: btns.map((b) => Math.round(b.getBoundingClientRect().height)),
    btnWidths: btns.map((b) => Math.round(b.getBoundingClientRect().width)),
    uniqueChipRows: uniqueYs.length,
    filtersRect: box(filters),
    filtersDisplay: filters ? getComputedStyle(filters).display : null,
    ligamentsPressed: ligamentBtn?.getAttribute('aria-pressed') ?? null,
    tissuePressed: tissueBtn?.getAttribute('aria-pressed') ?? null,
    landmarksPressed: landmarkBtn?.getAttribute('aria-pressed') ?? null,
    canvasRect: box(canvas),
    handleRect: box(handle),
    handleText: handle?.textContent ?? null,
    panelExpanded: panel?.classList.contains('is-expanded') ?? false,
    menuRect: box(menuBtn),
    menuHeight: menuBtn ? Math.round(menuBtn.getBoundingClientRect().height) : 0,
    licenceRect: licenceBox,
    licenceFontSize: licenceStyle ? Number.parseFloat(licenceStyle.fontSize) : 0,
    licenceOpacity: licenceStyle ? Number.parseFloat(licenceStyle.opacity) : 1,
    licenceText: (licence?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    licenceDisplay: licenceStyle?.display ?? '',
    deepRect: deepBox,
    deepClipped: deepBox ? deepBox.x + deepBox.w > window.innerWidth - 1 : false,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
  }
}

function qaMenuSnapshot(): Record<string, unknown> {
  const headings = [...document.querySelectorAll('#menu-scroll h2')].map((el) => (el.textContent ?? '').trim())
  const regions = [...document.querySelectorAll('#rehab-section .region-label')].map((el) => (el.textContent ?? '').trim())
  const rows = [...document.querySelectorAll('#sport-modules .module-row, #rehab-section .module-row')].map((row) => {
    const learn = row.querySelector<HTMLButtonElement>('[data-revision$="-learn"]')
    const quiz = row.querySelector<HTMLButtonElement>('[data-revision$="-quiz"]')
    const rect = row.getBoundingClientRect()
    return {
      title: row.querySelector('.mode-title')?.textContent ?? '',
      sub: row.querySelector('.mode-sub')?.textContent ?? '',
      learn: learn?.querySelector('.module-btn-label')?.textContent ?? '',
      quiz: quiz?.querySelector('.module-btn-label')?.textContent ?? '',
      learnDone: learn?.classList.contains('module-btn--done') ?? false,
      quizDone: quiz?.classList.contains('module-btn--done') ?? false,
      top: Math.round(rect.top),
      height: Math.round(rect.height),
      visible: rect.width > 8 && rect.height > 8 && getComputedStyle(row).display !== 'none',
    }
  })
  return {
    headings,
    regions,
    sportRegions: document.querySelectorAll('#sport-section .region-label').length,
    sportRows: document.querySelectorAll('#sport-modules .module-row').length,
    rows,
    searchInRehab: Boolean(document.querySelector('#rehab-section input, #rehab-section [type="search"]')),
  }
}

function qaSetRevision(next: RevisionState | null): Record<string, unknown> {
  if (!next) saveRevision({ done: [], resume: null })
  else saveRevision(parseRevision(JSON.stringify(next)))
  showMenu()
  return qaMenuSnapshot()
}

async function qaShowActionStep(id: string, keyboardPx = 0): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (!state.caseActive || state.caseKind !== 'actions') await startStudyCase('actions', 'quiz')
  const index = ACTION_QUIZ.findIndex((step) => step.id === id)
  state.casePhase = 'quiz'
  state.caseQuizIndex = index < 0 ? 0 : index
  state.finished = false
  state.revealing = false
  state.missed = false
  state.typed = ''
  state.caseTyping = true
  hiddenInput.value = ''
  casePanel.hidden = true
  playHud.hidden = false
  renderCaseHud()
  if (state.caseTyping) focusInputNow()
  syncTapHint()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  const skip = skipBtn.getBoundingClientRect()
  const gloss = glossLine.getBoundingClientRect()
  const hint = tapHint.getBoundingClientRect()
  const label = typeLabel.getBoundingClientRect()
  const hintStyle = getComputedStyle(tapHint)
  const menu = btnMenuTop.getBoundingClientRect()
  const lookBtn = document.querySelector<HTMLElement>('#quiz-look .view-filter-btn')
  const look = lookBtn?.getBoundingClientRect()
  return {
    ...qaTypeBar(),
    id: ACTION_QUIZ[state.caseQuizIndex]?.id ?? '',
    skipHeight: Math.round(skip.height),
    skipWidth: Math.round(skip.width),
    menuHeight: Math.round(menu.height),
    menuWidth: Math.round(menu.width),
    lookHeight: look ? Math.round(look.height) : 0,
    glossBottom: Math.round(gloss.bottom),
    hintTop: Math.round(hint.top),
    hintBottom: Math.round(hint.bottom),
    labelTop: Math.round(label.top),
    clusterHeight: Math.round(skip.bottom - label.top),
    gapPromptToHint: Math.round(hint.top - gloss.bottom),
    gapHintToSkip: Math.round(skip.top - hint.bottom),
    sportQuiz: document.documentElement.classList.contains('sport-quiz'),
    promptDisplay: getComputedStyle(promptBlock).display,
    hintDisplay: hintStyle.display,
  }
}

function qaSkip(): Record<string, unknown> {
  revealCaseAnswer()
  const step = currentCaseStep()
  return {
    ...qaTypeBar(),
    id: step?.id ?? '',
    official: step && step.kind === 'type' ? step.official : '',
  }
}

function qaAdvance(): Record<string, unknown> {
  skipRevealAdvance = true
  const release = releaseRevealHoldFn
  revealHold = null
  releaseRevealHoldFn = () => {}
  release()
  advanceCaseQuiz()
  queueMicrotask(() => {
    skipRevealAdvance = false
  })
  const step = currentCaseStep()
  return {
    ...qaTypeBar(),
    id: step?.id ?? '',
    official: step && step.kind === 'type' ? step.official : '',
  }
}

function qaChoose(text: string): { revealing: boolean; id: string; prompt: string; word: string; focused: boolean } {
  onTypeChoice(text)
  const step = currentCaseStep()
  return {
    revealing: state.revealing,
    id: step?.id ?? '',
    prompt: (glossLine.textContent ?? '').replace(/\s+/g, ' ').trim(),
    word: (targetWord.textContent ?? '').replace(/\s+/g, ' ').trim(),
    focused: document.activeElement === hiddenInput,
  }
}

function qaAnswer(text: string): { revealing: boolean; id: string; typed: string } {
  hiddenInput.value = text
  hiddenInput.dispatchEvent(new Event('input', { bubbles: true }))
  const step = currentCaseStep()
  return { revealing: state.revealing, id: step?.id ?? '', typed: state.typed }
}

async function qaShowHighAnkle(
  mode: 'menu' | 'learn' | 'anatomy' | 'type' | 'tap',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnHighAnkleCase.scrollIntoView({ block: 'center' })
    const rect = btnHighAnkleCase.getBoundingClientRect()
    const region = btnHighAnkleCase.closest('.region-group')
    return {
      title: btnHighAnkleCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnHighAnkleCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
    }
  }
  if (!state.caseActive || state.caseKind !== 'high-ankle') {
    await startHighAnkleCase(mode === 'learn' || mode === 'anatomy' ? 'learn' : 'quiz')
  }
  if (mode === 'learn' || mode === 'anatomy') {
    state.casePhase = 'learn'
    state.caseLearnIndex = mode === 'anatomy' ? 1 : 0
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'type' ? 'type-injury' : 'tap-aitfl'
    const index = HIGH_ANKLE_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (mode === 'tap') blurQuizInput()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  return {
    ...scene.getAnkleReport(),
    mode,
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    innerHeight: window.innerHeight,
  }
}

async function qaShowRehabType(
  kind: 'ankle' | 'high-ankle' | 'hamstring' | 'achilles' | 'lisfranc' | 'prevention' | 'acl' | 'demands' | 'faster' | 'stronger' | 'lasting' | 'changing' | 'recovering',
  id: string,
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  const quiz =
    kind === 'ankle'
      ? ANKLE_QUIZ
      : kind === 'high-ankle'
        ? HIGH_ANKLE_QUIZ
        : kind === 'achilles'
          ? ACHILLES_QUIZ
          : kind === 'lisfranc'
            ? LISFRANC_QUIZ
            : kind === 'prevention'
              ? PREVENTION_QUIZ
              : kind === 'acl'
                ? ACL_QUIZ
                : kind === 'demands'
                  ? DEMANDS_QUIZ
                  : kind === 'faster'
                    ? FASTER_QUIZ
                    : kind === 'stronger'
                      ? STRONGER_QUIZ
                      : kind === 'lasting'
                        ? LASTING_QUIZ
                        : kind === 'changing'
                          ? CHANGING_QUIZ
                          : kind === 'recovering'
                            ? RECOVERING_QUIZ
                            : HAMSTRING_QUIZ
  const index = quiz.findIndex((step) => step.id === id)
  if (index < 0) throw new Error(`unknown rehab step ${kind}/${id}`)
  if (kind === 'ankle') {
    if (!state.caseActive || state.caseKind !== 'ankle') await startAnkleCase('quiz', index)
    else startAnkleQuiz(index)
  } else if (kind === 'high-ankle') {
    if (!state.caseActive || state.caseKind !== 'high-ankle') await startHighAnkleCase('quiz', index)
    else startHighAnkleQuiz(index)
  } else if (kind === 'achilles') {
    if (!state.caseActive || state.caseKind !== 'achilles') await startAchillesCase('quiz', index)
    else startAchillesQuiz(index)
  } else if (kind === 'lisfranc') {
    if (!state.caseActive || state.caseKind !== 'lisfranc') await startLisfrancCase('quiz', index)
    else startLisfrancQuiz(index)
  } else if (kind === 'prevention') {
    if (!state.caseActive || state.caseKind !== 'prevention') await startStudyCase('prevention', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'demands') {
    if (!state.caseActive || state.caseKind !== 'demands') await startStudyCase('demands', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'faster') {
    if (!state.caseActive || state.caseKind !== 'faster') await startStudyCase('faster', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'stronger') {
    if (!state.caseActive || state.caseKind !== 'stronger') await startStudyCase('stronger', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'lasting') {
    if (!state.caseActive || state.caseKind !== 'lasting') await startStudyCase('lasting', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'changing') {
    if (!state.caseActive || state.caseKind !== 'changing') await startStudyCase('changing', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'recovering') {
    if (!state.caseActive || state.caseKind !== 'recovering') await startStudyCase('recovering', 'quiz', index)
    else startStudyQuiz(index)
  } else if (kind === 'acl') {
    if (!state.caseActive || state.caseKind !== 'acl') await startAclCase('quiz', index)
    else startAclQuiz(index)
  } else if (!state.caseActive || state.caseKind !== 'hamstring') {
    await startStudyCase('hamstring', 'quiz', index)
  } else {
    startStudyQuiz(index)
  }
  state.typed = ''
  state.revealing = false
  state.missed = false
  hiddenInput.value = ''
  casePanel.hidden = true
  playHud.hidden = false
  renderCaseHud()
  if (state.caseTyping) focusInputNow()
  syncTapHint()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  const step = quiz[index]
  const skip = skipBtn.getBoundingClientRect()
  return {
    ...qaTypeBar(),
    ...(kind === 'demands' || kind === 'faster' || kind === 'stronger' || kind === 'lasting' || kind === 'changing' || kind === 'recovering' ? qaBookFrame() : {}),
    id: step?.id ?? '',
    official: step && step.kind === 'type' ? step.official : '',
    kind,
    skipHeight: Math.round(skip.height),
  }
}

async function qaShowAchilles(
  mode: 'menu' | 'learn' | 'anatomy' | 'thompson' | 'type' | 'tap',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnAchillesCase.scrollIntoView({ block: 'center' })
    const rect = btnAchillesCase.getBoundingClientRect()
    const region = btnAchillesCase.closest('.region-group')
    return {
      title: btnAchillesCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnAchillesCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
    }
  }
  if (!state.caseActive || state.caseKind !== 'achilles') {
    await startAchillesCase(mode === 'learn' || mode === 'anatomy' || mode === 'thompson' ? 'learn' : 'quiz')
  }
  if (mode === 'learn' || mode === 'anatomy' || mode === 'thompson') {
    const cardId = mode === 'anatomy' ? 'anatomy' : mode === 'thompson' ? 'thompson' : 'scenario'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, ACHILLES_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'type' ? 'type-injury' : 'tap-tendon'
    const index = ACHILLES_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (mode === 'tap') blurQuizInput()
    if (keyboardPx > 0) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  const step = ACHILLES_QUIZ[state.caseQuizIndex]
  return {
    ...scene.getAnkleReport(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    innerHeight: window.innerHeight,
  }
}

async function qaShowLisfranc(
  mode: 'menu' | 'learn' | 'anatomy' | 'intervals' | 'sources' | 'type' | 'tap',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnLisfrancCase.scrollIntoView({ block: 'center' })
    const rect = btnLisfrancCase.getBoundingClientRect()
    const region = btnLisfrancCase.closest('.region-group')
    const rows = [...document.querySelectorAll('#rehab-section [data-region="ankle-foot"] .mode-title')].map(
      (el) => (el.textContent ?? '').trim(),
    )
    return {
      title: btnLisfrancCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnLisfrancCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      order: rows.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
    }
  }
  if (!state.caseActive || state.caseKind !== 'lisfranc') {
    const learnMode = mode === 'learn' || mode === 'anatomy' || mode === 'intervals' || mode === 'sources'
    await startLisfrancCase(learnMode ? 'learn' : 'quiz')
  }
  if (mode === 'learn' || mode === 'anatomy' || mode === 'intervals' || mode === 'sources') {
    const cardId = mode === 'anatomy' ? 'anatomy' : mode === 'sources' ? 'totaps' : 'scenario'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, LISFRANC_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
    if (mode === 'intervals') {
      appliedFocusId = ''
      applyLisfrancFocus('intervals', 'interval', 'interval')
    }
  } else {
    const id = mode === 'type' ? 'type-injury' : 'tap-dorsal'
    const index = LISFRANC_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (mode === 'tap') blurQuizInput()
    if (keyboardPx > 0) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = LISFRANC_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const links = sources
    ? [...sources.querySelectorAll('a')].map((a) => ({ text: a.textContent ?? '', href: a.getAttribute('href') ?? '' }))
    : []
  return {
    ...scene.getAnkleReport(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    sourcesLinks: links,
    innerHeight: window.innerHeight,
  }
}

async function qaShowPrevention(
  mode: 'menu' | 'learn' | 'conditioning' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnPreventionCase.scrollIntoView({ block: 'center' })
    const rect = btnPreventionCase.getBoundingClientRect()
    const region = btnPreventionCase.closest('.region-group')
    const groups = [...document.querySelectorAll('#rehab-section .region-group')].map((el) => el.getAttribute('data-region') ?? '')
    const rows = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) => (el.textContent ?? '').trim())
    return {
      title: btnPreventionCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnPreventionCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      groups: groups.join('|'),
      order: rows.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
    }
  }
  const learnMode = mode === 'learn' || mode === 'conditioning' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'prevention') {
    await startStudyCase('prevention', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId = mode === 'conditioning' ? 'conditioning' : mode === 'sources' ? 'load' : 'scenario'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, PREVENTION_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-emphasis' : 'type-neuromuscular'
    const index = PREVENTION_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = PREVENTION_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  return {
    ...scene.getStudyReport(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowDemands(
  mode: 'menu' | 'learn' | 'together' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnDemandsCase.scrollIntoView({ block: 'center' })
    const rect = btnDemandsCase.getBoundingClientRect()
    const region = btnDemandsCase.closest('.region-group')
    const muscleRegion = btnMuscleActions.closest('.region-group')
    const groups = [...document.querySelectorAll('#sport-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    const labels = [...document.querySelectorAll('#sport-section .region-label')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rows = [...document.querySelectorAll('#sport-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rehabTitles = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    return {
      title: btnDemandsCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnDemandsCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      muscleTitle: btnMuscleActions.querySelector('.mode-title')?.textContent ?? '',
      muscleSub: btnMuscleActions.querySelector('.mode-sub')?.textContent ?? '',
      muscleRegion: muscleRegion?.getAttribute('data-region') ?? '',
      muscleRegionLabel: (muscleRegion?.querySelector('.region-label')?.textContent ?? '').trim(),
      groups: groups.join('|'),
      labels: labels.join('|'),
      order: rows.join('|'),
      rehabOrder: rehabTitles.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
      ...qaBookFrame(),
    }
  }
  const learnMode = mode === 'learn' || mode === 'together' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'demands') {
    await startStudyCase('demands', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId = mode === 'together' ? 'together' : mode === 'sources' ? 'later' : 'scenario'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, DEMANDS_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-health' : 'type-specificity'
    const index = DEMANDS_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
    state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = DEMANDS_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  return {
    ...qaBookFrame(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowFaster(
  mode: 'menu' | 'learn' | 'phases' | 'together' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnFasterCase.scrollIntoView({ block: 'center' })
    const rect = btnFasterCase.getBoundingClientRect()
    const region = btnFasterCase.closest('.region-group')
    const muscleRegion = btnMuscleActions.closest('.region-group')
    const groups = [...document.querySelectorAll('#sport-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    const labels = [...document.querySelectorAll('#sport-section .region-label')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rows = [...document.querySelectorAll('#sport-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const subs = [...document.querySelectorAll('#sport-section .mode-sub')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rehabTitles = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    return {
      title: btnFasterCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnFasterCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      muscleTitle: btnMuscleActions.querySelector('.mode-title')?.textContent ?? '',
      muscleSub: btnMuscleActions.querySelector('.mode-sub')?.textContent ?? '',
      muscleRegion: muscleRegion?.getAttribute('data-region') ?? '',
      demandsTitle: btnDemandsCase.querySelector('.mode-title')?.textContent ?? '',
      demandsSub: btnDemandsCase.querySelector('.mode-sub')?.textContent ?? '',
      groups: groups.join('|'),
      labels: labels.join('|'),
      order: rows.join('|'),
      subs: subs.join('|'),
      rehabOrder: rehabTitles.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
      ...qaBookFrame(),
    }
  }
  const learnMode = mode === 'learn' || mode === 'phases' || mode === 'together' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'faster') {
    await startStudyCase('faster', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId = mode === 'phases' ? 'phases' : mode === 'together' ? 'together' : mode === 'sources' ? 'later' : 'after-demands'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, FASTER_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-atp-pc' : 'type-speed'
    const index = FASTER_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
    state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = FASTER_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  const canvas = document.querySelector<HTMLElement>('#main-canvas')
  return {
    ...qaBookFrame(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    canvasShown: Boolean(canvas && canvas.offsetWidth > 0 && canvas.offsetHeight > 0),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowStronger(
  mode: 'menu' | 'learn' | 'fibres' | 'together' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnStrongerCase.scrollIntoView({ block: 'center' })
    const rect = btnStrongerCase.getBoundingClientRect()
    const region = btnStrongerCase.closest('.region-group')
    const muscleRegion = btnMuscleActions.closest('.region-group')
    const groups = [...document.querySelectorAll('#sport-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    const labels = [...document.querySelectorAll('#sport-section .region-label')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rows = [...document.querySelectorAll('#sport-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const subs = [...document.querySelectorAll('#sport-section .mode-sub')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rehabTitles = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    return {
      title: btnStrongerCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnStrongerCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      muscleTitle: btnMuscleActions.querySelector('.mode-title')?.textContent ?? '',
      muscleSub: btnMuscleActions.querySelector('.mode-sub')?.textContent ?? '',
      muscleRegion: muscleRegion?.getAttribute('data-region') ?? '',
      demandsTitle: btnDemandsCase.querySelector('.mode-title')?.textContent ?? '',
      demandsSub: btnDemandsCase.querySelector('.mode-sub')?.textContent ?? '',
      fasterTitle: btnFasterCase.querySelector('.mode-title')?.textContent ?? '',
      fasterSub: btnFasterCase.querySelector('.mode-sub')?.textContent ?? '',
      groups: groups.join('|'),
      labels: labels.join('|'),
      order: rows.join('|'),
      subs: subs.join('|'),
      rehabOrder: rehabTitles.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
      ...qaBookFrame(),
    }
  }
  const learnMode = mode === 'learn' || mode === 'fibres' || mode === 'together' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'stronger') {
    await startStudyCase('stronger', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId = mode === 'fibres' ? 'fibres' : mode === 'together' ? 'together' : mode === 'sources' ? 'later' : 'after-faster'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, STRONGER_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-one-rep' : 'type-strength'
    const index = STRONGER_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
    state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = STRONGER_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  const canvas = document.querySelector<HTMLElement>('#main-canvas')
  return {
    ...qaBookFrame(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    canvasShown: Boolean(canvas && canvas.offsetWidth > 0 && canvas.offsetHeight > 0),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowLasting(
  mode: 'menu' | 'learn' | 'aerobic' | 'anaerobic' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnLastingCase.scrollIntoView({ block: 'center' })
    const rect = btnLastingCase.getBoundingClientRect()
    const region = btnLastingCase.closest('.region-group')
    const muscleRegion = btnMuscleActions.closest('.region-group')
    const groups = [...document.querySelectorAll('#sport-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    const labels = [...document.querySelectorAll('#sport-section .region-label')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rows = [...document.querySelectorAll('#sport-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const subs = [...document.querySelectorAll('#sport-section .mode-sub')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rehabTitles = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    return {
      title: btnLastingCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnLastingCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      muscleTitle: btnMuscleActions.querySelector('.mode-title')?.textContent ?? '',
      muscleSub: btnMuscleActions.querySelector('.mode-sub')?.textContent ?? '',
      muscleRegion: muscleRegion?.getAttribute('data-region') ?? '',
      demandsTitle: btnDemandsCase.querySelector('.mode-title')?.textContent ?? '',
      demandsSub: btnDemandsCase.querySelector('.mode-sub')?.textContent ?? '',
      fasterTitle: btnFasterCase.querySelector('.mode-title')?.textContent ?? '',
      fasterSub: btnFasterCase.querySelector('.mode-sub')?.textContent ?? '',
      strongerTitle: btnStrongerCase.querySelector('.mode-title')?.textContent ?? '',
      strongerSub: btnStrongerCase.querySelector('.mode-sub')?.textContent ?? '',
      groups: groups.join('|'),
      labels: labels.join('|'),
      order: rows.join('|'),
      subs: subs.join('|'),
      rehabOrder: rehabTitles.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
      ...qaBookFrame(),
    }
  }
  const learnMode = mode === 'learn' || mode === 'aerobic' || mode === 'anaerobic' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'lasting') {
    await startStudyCase('lasting', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId =
      mode === 'aerobic' ? 'aerobic-dose' : mode === 'anaerobic' ? 'anaerobic-dose' : mode === 'sources' ? 'later' : 'after-stronger'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, LASTING_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-cardio' : 'type-muscular-endurance'
    const index = LASTING_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
    state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = LASTING_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  const canvas = document.querySelector<HTMLElement>('#main-canvas')
  return {
    ...qaBookFrame(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    canvasShown: Boolean(canvas && canvas.offsetWidth > 0 && canvas.offsetHeight > 0),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowChanging(
  mode: 'menu' | 'learn' | 'balance' | 'distinction' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnChangingCase.scrollIntoView({ block: 'center' })
    const rect = btnChangingCase.getBoundingClientRect()
    const region = btnChangingCase.closest('.region-group')
    const muscleRegion = btnMuscleActions.closest('.region-group')
    const groups = [...document.querySelectorAll('#sport-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    const labels = [...document.querySelectorAll('#sport-section .region-label')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rows = [...document.querySelectorAll('#sport-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const subs = [...document.querySelectorAll('#sport-section .mode-sub')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rehabTitles = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    return {
      title: btnChangingCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnChangingCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      muscleTitle: btnMuscleActions.querySelector('.mode-title')?.textContent ?? '',
      muscleSub: btnMuscleActions.querySelector('.mode-sub')?.textContent ?? '',
      muscleRegion: muscleRegion?.getAttribute('data-region') ?? '',
      demandsTitle: btnDemandsCase.querySelector('.mode-title')?.textContent ?? '',
      demandsSub: btnDemandsCase.querySelector('.mode-sub')?.textContent ?? '',
      fasterTitle: btnFasterCase.querySelector('.mode-title')?.textContent ?? '',
      fasterSub: btnFasterCase.querySelector('.mode-sub')?.textContent ?? '',
      strongerTitle: btnStrongerCase.querySelector('.mode-title')?.textContent ?? '',
      strongerSub: btnStrongerCase.querySelector('.mode-sub')?.textContent ?? '',
      lastingTitle: btnLastingCase.querySelector('.mode-title')?.textContent ?? '',
      lastingSub: btnLastingCase.querySelector('.mode-sub')?.textContent ?? '',
      groups: groups.join('|'),
      labels: labels.join('|'),
      order: rows.join('|'),
      subs: subs.join('|'),
      rehabOrder: rehabTitles.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
      ...qaBookFrame(),
    }
  }
  const learnMode = mode === 'learn' || mode === 'balance' || mode === 'distinction' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'changing') {
    await startStudyCase('changing', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId =
      mode === 'balance' ? 'balance' : mode === 'distinction' ? 'distinction' : mode === 'sources' ? 'later' : 'after-lasting'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, CHANGING_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-static-balance' : 'type-balance'
    const index = CHANGING_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
    state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = CHANGING_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  const canvas = document.querySelector<HTMLElement>('#main-canvas')
  return {
    ...qaBookFrame(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    canvasShown: Boolean(canvas && canvas.offsetWidth > 0 && canvas.offsetHeight > 0),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowRecovering(
  mode: 'menu' | 'learn' | 'detraining' | 'together' | 'sources' | 'type' | 'choice',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnRecoveringCase.scrollIntoView({ block: 'center' })
    const rect = btnRecoveringCase.getBoundingClientRect()
    const region = btnRecoveringCase.closest('.region-group')
    const muscleRegion = btnMuscleActions.closest('.region-group')
    const groups = [...document.querySelectorAll('#sport-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    const labels = [...document.querySelectorAll('#sport-section .region-label')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rows = [...document.querySelectorAll('#sport-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const subs = [...document.querySelectorAll('#sport-section .mode-sub')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    const rehabTitles = [...document.querySelectorAll('#rehab-section .mode-title')].map((el) =>
      (el.textContent ?? '').trim(),
    )
    return {
      title: btnRecoveringCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnRecoveringCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      muscleTitle: btnMuscleActions.querySelector('.mode-title')?.textContent ?? '',
      muscleSub: btnMuscleActions.querySelector('.mode-sub')?.textContent ?? '',
      muscleRegion: muscleRegion?.getAttribute('data-region') ?? '',
      demandsTitle: btnDemandsCase.querySelector('.mode-title')?.textContent ?? '',
      demandsSub: btnDemandsCase.querySelector('.mode-sub')?.textContent ?? '',
      fasterTitle: btnFasterCase.querySelector('.mode-title')?.textContent ?? '',
      fasterSub: btnFasterCase.querySelector('.mode-sub')?.textContent ?? '',
      strongerTitle: btnStrongerCase.querySelector('.mode-title')?.textContent ?? '',
      strongerSub: btnStrongerCase.querySelector('.mode-sub')?.textContent ?? '',
      lastingTitle: btnLastingCase.querySelector('.mode-title')?.textContent ?? '',
      lastingSub: btnLastingCase.querySelector('.mode-sub')?.textContent ?? '',
      changingTitle: btnChangingCase.querySelector('.mode-title')?.textContent ?? '',
      changingSub: btnChangingCase.querySelector('.mode-sub')?.textContent ?? '',
      groups: groups.join('|'),
      labels: labels.join('|'),
      order: rows.join('|'),
      subs: subs.join('|'),
      rehabOrder: rehabTitles.join('|'),
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
      ...qaBookFrame(),
    }
  }
  const learnMode = mode === 'learn' || mode === 'detraining' || mode === 'together' || mode === 'sources'
  if (!state.caseActive || state.caseKind !== 'recovering') {
    await startStudyCase('recovering', learnMode ? 'learn' : 'quiz')
  }
  if (learnMode) {
    const cardId =
      mode === 'detraining' ? 'detraining' : mode === 'together' ? 'together' : mode === 'sources' ? 'later' : 'after-changing'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, RECOVERING_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'choice' ? 'type-seven-weeks' : 'type-reversibility'
    const index = RECOVERING_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
    state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (keyboardPx > 0 && state.caseTyping) focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = RECOVERING_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  const canvas = document.querySelector<HTMLElement>('#main-canvas')
  return {
    ...qaBookFrame(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    canvasShown: Boolean(canvas && canvas.offsetWidth > 0 && canvas.offsetHeight > 0),
    spinning: scene.getStudyReport().spinning,
    innerHeight: window.innerHeight,
  }
}

async function qaShowAcl(
  mode: 'menu' | 'learn' | 'anatomy' | 'triad' | 'sources' | 'type' | 'choice' | 'tap',
  keyboardPx = 0,
): Promise<Record<string, unknown>> {
  pinForcedKeyboard(keyboardPx)
  if (mode === 'menu') {
    showMenu()
    btnAclCase.scrollIntoView({ block: 'center' })
    const rect = btnAclCase.getBoundingClientRect()
    const region = btnAclCase.closest('.region-group')
    const groups = [...document.querySelectorAll('#rehab-section .region-group')].map(
      (el) => el.getAttribute('data-region') ?? '',
    )
    return {
      title: btnAclCase.querySelector('.mode-title')?.textContent ?? '',
      sub: btnAclCase.querySelector('.mode-sub')?.textContent ?? '',
      visible: rect.width > 8 && rect.height > 8 && rect.bottom > 0 && rect.top < window.innerHeight,
      region: region?.getAttribute('data-region') ?? '',
      regionLabel: (region?.querySelector('.region-label')?.textContent ?? '').trim(),
      groups: groups.join('|'),
      rowId: btnAclCase.id,
      studyQuiet: document.documentElement.classList.contains('study-quiet'),
      hudHidden: playHud.hidden,
      panelHidden: casePanel.hidden,
    }
  }
  if (!state.caseActive || state.caseKind !== 'acl') {
    const learnMode = mode === 'learn' || mode === 'anatomy' || mode === 'triad' || mode === 'sources'
    await startAclCase(learnMode ? 'learn' : 'quiz')
  }
  if (mode === 'learn' || mode === 'anatomy' || mode === 'triad' || mode === 'sources') {
    const cardId = mode === 'anatomy' ? 'anatomy' : mode === 'triad' || mode === 'sources' ? 'triad' : 'scenario'
    state.casePhase = 'learn'
    state.caseLearnIndex = Math.max(0, ACL_LEARN.findIndex((card) => card.id === cardId))
    state.finished = false
    appliedFocusId = ''
    casePanel.hidden = false
    playHud.hidden = true
    renderLearnCard()
  } else {
    const id = mode === 'type' ? 'type-ligament' : mode === 'choice' ? 'type-grade' : 'tap-acl'
    const index = ACL_QUIZ.findIndex((step) => step.id === id)
    state.casePhase = 'quiz'
    state.caseQuizIndex = index < 0 ? 0 : index
    state.finished = false
    state.revealing = false
  state.missed = false
    state.typed = ''
    state.caseTyping = mode === 'type'
    appliedFocusId = ''
    casePanel.hidden = true
    playHud.hidden = false
    hiddenInput.value = ''
    renderCaseHud()
    if (mode === 'tap' || mode === 'choice') blurQuizInput()
    if (keyboardPx > 0 && mode === 'type') focusInputNow()
  }
  syncChromeContext()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  syncFramingInsetsNow()
  await scene.whenPoseSettled()
  if (mode === 'sources') document.querySelector('#case-sources')?.scrollIntoView({ block: 'nearest' })
  const step = ACL_QUIZ[state.caseQuizIndex]
  const sources = document.querySelector<HTMLElement>('#case-sources')
  const links = sources
    ? [...sources.querySelectorAll('a')].map((a) => ({ text: a.textContent ?? '', href: a.getAttribute('href') ?? '' }))
    : []
  const body = (caseBody.textContent ?? '').replace(/\s+/g, ' ').trim()
  return {
    ...scene.getKneeReport(),
    ...qaTypeBar(),
    mode,
    official: step && step.kind === 'type' ? step.official : '',
    studyQuiet: document.documentElement.classList.contains('study-quiet'),
    ankleClass: document.documentElement.classList.contains('ankle-case'),
    hudHidden: playHud.hidden,
    panelHidden: casePanel.hidden,
    replayHidden: caseReplay.hidden,
    title: caseTitle.textContent ?? '',
    kicker: caseKicker.textContent ?? '',
    prompt: (glossLine.textContent ?? '').trim(),
    label: (typeLabel.textContent ?? '').trim(),
    context: (quizContext.textContent ?? '').trim(),
    body,
    sourcesText: (sources?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    sourcesLinks: links,
    innerHeight: window.innerHeight,
  }
}

function qaSelectionReport(): Record<string, unknown> {
  const option = (btn: HTMLButtonElement) => ({
    text: (btn.textContent ?? '').replace(/\s+/g, ' ').trim(),
    pressed: btn.getAttribute('aria-pressed') === 'true',
    hidden: btn.hidden,
  })
  return {
    ...scene.selectionPaint(),
    focus: option(viewOptFocus),
    isolate: option(viewOptIsolate),
    hide: option(viewOptHide),
    attachments: option(viewOptAttachments),
    optionsHidden: viewOptions.hidden,
    look: scene.getLook(),
    subjectFilter: scene.getViewSubjectFilter(),
    muscleLayer: scene.getMuscleLayerFilter(),
    cartilage: scene.isCartilageVisible(),
    ligaments: scene.isLigamentsVisible(),
    tissue: scene.isTissueVisible(),
    landmarks: scene.isLandmarksVisible(),
  }
}

function qaLabelBoxes(): Record<string, unknown> {
  const pins = [...document.querySelectorAll<HTMLElement>('.view-pin--origin, .view-pin--insertion')].map((el) => {
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    return {
      text: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
      kind: el.classList.contains('view-pin--insertion') ? 'insertion' : 'origin',
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      bg: style.backgroundColor,
    }
  })
  const panel = document.querySelector('#view-panel')
  const panelRect = panel?.getBoundingClientRect()
  const overlaps: string[] = []
  for (let i = 0; i < pins.length; i++) {
    for (let j = i + 1; j < pins.length; j++) {
      const a = pins[i]!
      const b = pins[j]!
      const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (overlapX > 1 && overlapY > 1) overlaps.push(`${a.text} ∩ ${b.text}`)
    }
  }
  const clipped = pins
    .filter(
      (pin) => pin.left < 0 || pin.top < 0 || pin.right > window.innerWidth || pin.bottom > window.innerHeight,
    )
    .map((pin) => pin.text)
  const covered =
    panelRect == null
      ? []
      : pins
          .filter((pin) => {
            const overlapX = Math.min(pin.right, panelRect.right) - Math.max(pin.left, panelRect.left)
            const overlapY = Math.min(pin.bottom, panelRect.bottom) - Math.max(pin.top, panelRect.top)
            return overlapX > 1 && overlapY > 1
          })
          .map((pin) => pin.text)
  return {
    pins,
    overlaps,
    clipped,
    covered,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
  }
}

async function qaSetViewOptions(partial: {
  mode?: SelectionViewMode
  hide?: boolean
  attachments?: boolean
}): Promise<Record<string, unknown>> {
  if (partial.mode) selectionMode = partial.mode
  if (partial.hide !== undefined) selectionHidden = partial.hide
  if (partial.attachments !== undefined) selectionAttachmentsOn = partial.attachments
  const sel = activeViewSelection
  if (sel) {
    applyViewSelection(sel)
    if (partial.mode === 'focus' || partial.mode === 'isolate') {
      const names = meshesToFrame(sel)
      syncFramingInsetsNow()
      scene.frameViewSelection(names, catalogViewFor(sel.kind, sel.id))
      await scene.whenPoseSettled()
    }
  }
  return qaSelectionReport()
}

function qaCollapseViewSheet(): void {
  viewPanel.classList.remove('is-expanded')
  viewPanelToggle.setAttribute('aria-expanded', 'false')
  syncFramingInsetsNow()
}

function qaExpandViewSheet(): void {
  viewPanel.classList.add('is-expanded')
  viewPanelToggle.setAttribute('aria-expanded', 'true')
  syncFramingInsetsNow()
}

function installQaHooks(): void {
  const api = {
    showQuiz: qaShowQuiz,
    showMenu: () => {
      showMenu()
      return true
    },
    menuSnapshot: qaMenuSnapshot,
    setRevision: qaSetRevision,
    showActionStep: qaShowActionStep,
    showRehabType: qaShowRehabType,
    showAchilles: qaShowAchilles,
    showLisfranc: qaShowLisfranc,
    showPrevention: qaShowPrevention,
    showDemands: qaShowDemands,
    showFaster: qaShowFaster,
    showStronger: qaShowStronger,
    showLasting: qaShowLasting,
    showChanging: qaShowChanging,
    showRecovering: qaShowRecovering,
    showAcl: qaShowAcl,
    showSpecialTest: async (id: string, view?: SpecialViewMode, u?: number) => {
      if (!specialActive) await startSpecialTests()
      const test = SPECIAL_TEST_BY_ID.get(id)
      if (!test) return { error: `unknown special test ${id}` }
      if (view) specialViewMode = view
      selectSpecialTest(test, false)
      if (u !== undefined) scene.holdSpecialTest(u)
      await scene.whenPoseSettled()
      return scene.getSpecialReport()
    },
    specialReport: () => scene.getSpecialReport(),
    specialTests: () => SPECIAL_TESTS.map((t) => t.id),
    answer: qaAnswer,
    choose: qaChoose,
    skip: qaSkip,
    advance: qaAdvance,
    armRevealHold,
    releaseRevealHold,
    showView: qaShowView,
    setViewOptions: qaSetViewOptions,
    selectionReport: qaSelectionReport,
    labelBoxes: qaLabelBoxes,
    sampleMeshes: (names: string[]) => scene.sampleMeshPixels(names),
    filmRects: () => scene.filmScreenRects(),
    collapseViewSheet: qaCollapseViewSheet,
    expandViewSheet: qaExpandViewSheet,
    awaitPose: () => scene.whenPoseSettled(),
    syncTheme: syncChromeTheme,
    startView,
    setViewDisplay: qaSetViewDisplay,
    viewChrome: qaViewChrome,
    showCommonBones: qaShowCommonBones,
    showAnkle: qaShowAnkle,
    showHighAnkle: qaShowHighAnkle,
    showStudy: qaShowStudy,
    showStudyCase: qaShowStudyCase,
    playStudy: qaPlayStudy,
    studySample: qaStudySample,
    replayStudy: qaReplayStudy,
    orbitStudy: qaOrbitStudy,
    typeBar: qaTypeBar,
    setKeyboardViewport: qaSetKeyboardViewport,
    report: () => scene.getFramingReport(),
    visibleOrigins: () => scene.visibleOriginNames(),
    visibleKinds: (kind: 'cartilage' | 'tissue' | 'ligament' | 'tendon' | 'fascia' | 'origin' | 'muscle' | 'bone') =>
      scene.visibleKindNames(kind),
    quizLigamentPaint: () => scene.quizLigamentPaint(),
    quizLigamentFrame: () => scene.quizLigamentFrame(),
    frameMeshes: async (names: string[], view: AnatomicalView) => {
      syncFramingInsetsNow()
      scene.frameViewSelection(names, view)
      await scene.whenPoseSettled()
      return scene.getFramingReport()
    },
    ankleReport: () => scene.getAnkleReport(),
    simulateControlsEnd: () => {
      scene.simulateControlsEnd()
      return scene.getAnkleReport()
    },
  }
  ;(window as unknown as { __anatomyQA: typeof api }).__anatomyQA = api
}

async function runQaMode(mode: string): Promise<void> {
  if (mode === 'shot') return
  await wait(500)
  if (mode === 'menu' || mode === 'ribs') {
    showMenu()
    chromeTop.hidden = true
    if (mode === 'ribs') {
      menuOverlay.hidden = true
      scene.setTarget([
        'rib_l1','rib_r1','rib_l2','rib_r2','rib_l3','rib_r3','rib_l4','rib_r4',
        'rib_l5','rib_r5','rib_l6','rib_r6','rib_l7','rib_r7','rib_l8','rib_r8',
        'rib_l9','rib_r9','rib_l10','rib_r10','rib_l11','rib_r11','rib_l12','rib_r12',
        'sternum_body','sternum_manubrium','sternum_xiphoid',
      ], 'anterior-medial')
      await wait(300)
      scene.freezeUprightProof()
      // Pull camera back a bit for full cage
      scene.showMenuView()
      scene.freezeUprightProof()
    } else {
      scene.freezeUprightProof()
      scene.showMenuView()
    }
    return
  }
  if (mode === 'typing') {
    state.subject = 'bones'
    state.mode = 'see'
    state.sessionCount = 8
    setPreset('spine_ribs')
    await startSession()
    const rib = state.queue.find((b) => b.id.startsWith('rib')) ?? state.queue[0]
    if (rib) {
      state.queue = [rib, ...state.queue.filter((b) => b !== rib)]
      state.index = 0
      state.typed = preferredAnswer(rib).replace(/\s+/g, '').slice(0, 3).toLowerCase()
      applyTarget()
      updateHud()
    }
    await wait(400)
  }
  if (mode === 'filters') {
    showMenu()
    chromeTop.hidden = true
    scene.freezeUprightProof()
    scene.showMenuView()
    return
  }
  if (mode === 'hand' || mode === 'bones-ul-ll') {
    state.subject = 'bones'
    setPreset(mode === 'hand' ? 'hand_wrist' : 'upper')
    state.mode = 'see'
    state.sessionCount = 6
    await startSession()
    await wait(500)
    scene.freezeUprightProof()
    return
  }
  if (mode === 'muscles-menu') {
    state.subject = 'muscles'
    await scene.setSubjectAsync('muscles')
    showMenu()
    scene.freezeUprightProof()
    await wait(800)
    return
  }
  if (mode === 'scaphoid') {
    state.subject = 'bones'
    setPreset('hand_wrist')
    state.mode = 'see'
    state.sessionCount = 8
    await startSession()
    const scaphoid = AXIAL_BONES.find((b) => b.id === 'scaphoid')
    if (scaphoid) {
      const entry = boneToEntry(scaphoid)
      state.queue = [entry, ...state.queue.filter((b) => b.id !== 'scaphoid')]
      state.index = 0
      applyTarget()
      updateHud()
    }
    await wait(800)
    return
  }
  if (mode === 'muscles' || mode === 'muscles-slice') {
    state.subject = 'muscles'
    scene.setSubject('muscles')
    for (const r of MUSCLE_REGIONS) selectedMuscleRegions.add(r.id)
    state.mode = 'see'
    state.sessionCount = 6
    await startSession()
    const deltoid = MUSCLES.find((b) => b.id === 'deltoid')
    if (deltoid) {
      const entry = muscleToEntry(deltoid)
      state.queue = [entry, ...state.queue.filter((b) => b.id !== 'deltoid')]
      state.index = 0
      applyTarget()
      updateHud()
    }
    await wait(500)
    return
  }
  if (mode === 'view') {
    await startView()
    await wait(400)
    return
  }
}

void (async () => {
  installChromeTheme()
  try {
    await scene.load(assetUrl('models/thorax.glb'))
    statusEl.style.display = 'none'
    const names = scene.listMeshNames()
    const ribs = names.filter((k) => k.startsWith('rib_'))
    const cartilage = names.filter((k) =>
      k.startsWith('costal_') ||
      k.startsWith('disc_') ||
      k.startsWith('nasal_') ||
      k.startsWith('arytenoid_') ||
      k.startsWith('corniculate_') ||
      k.startsWith('cuneiform_') ||
      k === 'thyroid_cartilage' ||
      k === 'cricoid' ||
      k === 'epiglottis',
    )
    console.info('[skeleton] meshes', names.length, 'ribs', ribs.length, 'cartilage', cartilage.length, 'catalog', CARTILAGE.length)
    setPreset('all')
    subjectCount.textContent = `${AXIAL_BONES.length} · ${BONE_REGIONS.length} regions`
    muscleCountEl.textContent = `${MUSCLES.length} · ${MUSCLE_REGIONS.length} regions`
    scene.setLook(currentLook)
    syncLookButtons()
    showMenu()
    updatePoolCount()
    const qa = new URLSearchParams(location.search).get('qa')
    if (qa) {
      installQaHooks()
      await runQaMode(qa)
    }
  } catch (err) {
    console.error(err)
    statusEl.classList.add('error')
    statusEl.textContent = 'Failed to load 3D model'
  }
})()
