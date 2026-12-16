import { hipAttachmentById, hipAttachmentsForMuscle, type HipAttachment } from './hipAttachments'
import { getMuscleView, type ViewSide } from './viewInfo'

export type SelectionViewMode = 'full' | 'focus' | 'isolate'

export type SelectionKind = 'bone' | 'muscle' | 'cartilage' | 'tissue' | 'attachment'

/** Same side rule as a View pick: vertebra ids are midline, `_l` / `_r` mark a side. */
export function structureMeshSide(name: string): 'l' | 'r' | null {
  if (name.startsWith('vertebra_')) return null
  if (/_l\d+$/.test(name) || name.endsWith('_l')) return 'l'
  if (/_r\d+$/.test(name) || name.endsWith('_r')) return 'r'
  return null
}

export function selectionHasAttachments(input: {
  kind: SelectionKind
  id: string
  side: ViewSide | null
}): boolean {
  if (input.kind === 'attachment') return true
  if (input.kind !== 'muscle') return false
  if (hipAttachmentsForMuscle(input.id).length > 0) return true
  const info = getMuscleView(input.id)
  if (!info) return false
  const sides: ViewSide[] = input.side ? [input.side] : ['l', 'r']
  return sides.some((side) => info.sitesForSide(side).length > 0)
}

/**
 * Bones a muscle attaches to, plus — for one attachment — that attachment's muscle.
 * Used by Isolate, and to keep those bones readable when the muscle is hidden.
 */
export function isolateKeepNames(input: {
  kind: SelectionKind
  id: string
  side: ViewSide | null
}): string[] {
  if (input.kind !== 'muscle' && input.kind !== 'attachment') return []
  const rows: HipAttachment[] =
    input.kind === 'muscle'
      ? [...hipAttachmentsForMuscle(input.id)]
      : (() => {
          const row = hipAttachmentById(input.id)
          return row ? [row] : []
        })()
  const names = new Set<string>()
  const keep = (name: string) => {
    const side = structureMeshSide(name)
    if (!input.side || side === input.side || side === null) names.add(name)
  }
  for (const row of rows) {
    for (const bone of row.boneMeshes ?? []) keep(bone)
    if (input.kind === 'attachment') {
      for (const muscle of row.muscleMeshes) keep(muscle)
    }
  }
  if (input.kind === 'muscle') {
    const info = getMuscleView(input.id)
    const sides: ViewSide[] = input.side ? [input.side] : ['l', 'r']
    for (const side of sides) {
      for (const site of info?.sitesForSide(side) ?? []) {
        for (const bone of site.boneMeshes) names.add(bone)
      }
    }
  }
  return [...names]
}

/** Focus dims surroundings. A hidden muscle leaves the bones it attaches to at full strength. */
export function contextIsDimmed(input: {
  hasSelection: boolean
  selected: boolean
  mode: SelectionViewMode
  hideSelected: boolean
  related: boolean
}): boolean {
  return (
    input.hasSelection &&
    !input.selected &&
    input.mode === 'focus' &&
    !(input.hideSelected && input.related)
  )
}

/**
 * A selected muscle shows only its own films.
 * Attachment browse with nothing selected shows every film.
 * One selected attachment row hides the other films.
 */
export function originFilmVisible(input: {
  selected: boolean
  browsing: boolean
  muscleSelection: boolean
  showAttachments: boolean
  oppositeHidden: boolean
  /** An attachment row is selected, so the other films stay hidden. */
  attachmentRowSelected?: boolean
}): boolean {
  if (input.oppositeHidden) return false
  if (input.muscleSelection) return input.selected && input.showAttachments
  if (input.browsing) {
    if (input.attachmentRowSelected) return input.selected && input.showAttachments
    return !input.selected || input.showAttachments
  }
  return input.selected && input.showAttachments
}

/**
 * Bone-landmark discs share the origin kind and the `landmark_` name prefix.
 * The View chip hides those discs only. Origin films, insertion films, and
 * every other mesh stay. The bone-landmark drill does not call this.
 */
export function landmarkMarkerShown(meshName: string, landmarksVisible: boolean): boolean {
  if (!meshName.startsWith('landmark_')) return true
  return landmarksVisible
}

/** The selected muscle's own films paint over that solid muscle. Hiding the muscle seats them on the bone again. */
export function footprintOnTop(input: {
  selected: boolean
  muscleSelection: boolean
  showAttachments: boolean
  hideSelected: boolean
}): boolean {
  return input.selected && input.muscleSelection && input.showAttachments && !input.hideSelected
}
