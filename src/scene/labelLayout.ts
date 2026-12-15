/** Screen boxes for origin and insertion labels. Pixels, origin at the top-left. */
export type LabelBox = {
  left: number
  top: number
  right: number
  bottom: number
  kind: 'origin' | 'insertion'
  /** Screen boxes of the patches this label must not cover. */
  avoid?: readonly ScreenRect[]
}

export type ScreenRect = {
  left: number
  top: number
  right: number
  bottom: number
}

export type LabelNudge = { dx: number; dy: number }

function width(box: ScreenRect): number {
  return box.right - box.left
}

function height(box: ScreenRect): number {
  return box.bottom - box.top
}

/** Smallest shift that puts `box` inside `safe`. An oversized box is centered on that axis. */
export function clampInto(box: ScreenRect, safe: ScreenRect): LabelNudge {
  let dx = 0
  let dy = 0
  const boxW = width(box)
  const boxH = height(box)
  const safeW = width(safe)
  const safeH = height(safe)
  if (boxW >= safeW - 0.5) dx = (safe.left + safe.right) / 2 - (box.left + box.right) / 2
  else if (box.left < safe.left) dx = safe.left - box.left
  else if (box.right > safe.right) dx = safe.right - box.right
  if (boxH >= safeH - 0.5) dy = (safe.top + safe.bottom) / 2 - (box.top + box.bottom) / 2
  else if (box.top < safe.top) dy = safe.top - box.top
  else if (box.bottom > safe.bottom) dy = safe.bottom - box.bottom
  return { dx, dy }
}

function shift(box: LabelBox, dx: number, dy: number): LabelBox {
  return {
    left: box.left + dx,
    top: box.top + dy,
    right: box.right + dx,
    bottom: box.bottom + dy,
    kind: box.kind,
    avoid: box.avoid,
  }
}

function overlaps(a: ScreenRect, b: ScreenRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

/** Smallest push that clears `obstacle`, preferring the shorter axis. */
function pushFrom(box: ScreenRect, obstacle: ScreenRect, gap: number): LabelNudge {
  if (!overlaps(box, {
    left: obstacle.left - gap,
    top: obstacle.top - gap,
    right: obstacle.right + gap,
    bottom: obstacle.bottom + gap,
  })) {
    return { dx: 0, dy: 0 }
  }
  const options = [
    { dx: obstacle.left - gap - box.right, dy: 0 },
    { dx: obstacle.right + gap - box.left, dy: 0 },
    { dx: 0, dy: obstacle.top - gap - box.bottom },
    { dx: 0, dy: obstacle.bottom + gap - box.top },
  ]
  options.sort((a, b) => Math.abs(a.dx) + Math.abs(a.dy) - (Math.abs(b.dx) + Math.abs(b.dy)))
  return options[0]!
}

function padded(rect: ScreenRect, gap: number): ScreenRect {
  return {
    left: rect.left - gap,
    top: rect.top - gap,
    right: rect.right + gap,
    bottom: rect.bottom + gap,
  }
}

function coversAny(box: ScreenRect, avoid: readonly ScreenRect[] | undefined, gap: number): boolean {
  if (!avoid) return false
  return avoid.some((rect) => overlaps(box, padded(rect, gap)))
}

type PushDir = 'up' | 'down' | 'left' | 'right'

const PREFER: Record<LabelBox['kind'], readonly PushDir[]> = {
  origin: ['up', 'right', 'left', 'down'],
  insertion: ['down', 'right', 'left', 'up'],
}

/** Shift that puts `box` just clear of `rect` on one side. */
function clearSide(box: ScreenRect, rect: ScreenRect, gap: number, dir: PushDir): LabelNudge {
  const pad = padded(rect, gap)
  if (dir === 'up') return { dx: 0, dy: pad.top - box.bottom }
  if (dir === 'down') return { dx: 0, dy: pad.bottom - box.top }
  if (dir === 'left') return { dx: pad.left - box.right, dy: 0 }
  return { dx: pad.right - box.left, dy: 0 }
}

/**
 * Move a label off the patches it names, preferring above an origin and below an insertion.
 * Returns a no-op when no on-screen position clears the patches.
 */
function nudgeOffPatches(box: LabelBox, safe: ScreenRect, gap: number): LabelNudge {
  if (!coversAny(box, box.avoid, gap)) return { dx: 0, dy: 0 }
  const avoid = box.avoid ?? []
  const dirs = PREFER[box.kind]
  const candidates: LabelNudge[] = []
  for (const rect of avoid) {
    if (!overlaps(box, padded(rect, gap))) continue
    for (const dir of dirs) candidates.push(clearSide(box, rect, gap, dir))
    for (const vertical of ['up', 'down'] as const) {
      for (const horizontal of ['left', 'right'] as const) {
        const a = clearSide(box, rect, gap, vertical)
        const b = clearSide(box, rect, gap, horizontal)
        candidates.push({ dx: b.dx, dy: a.dy })
      }
    }
  }
  for (const push of candidates) {
    if (push.dx === 0 && push.dy === 0) continue
    const moved = shift(box, push.dx, push.dy)
    const correction = clampInto(moved, safe)
    const fitted = shift(moved, correction.dx, correction.dy)
    if (!coversAny(fitted, avoid, gap) && insideRect(fitted, safe, 1)) {
      return { dx: push.dx + correction.dx, dy: push.dy + correction.dy }
    }
  }
  return { dx: 0, dy: 0 }
}

/**
 * Keep origin and insertion labels inside the safe rect, off the patches they name, and apart.
 * Nudges are CSS pixels added to each label's current position.
 * Staying inside the safe rect wins over separation when both cannot fit.
 */
export function layoutLabels(
  boxes: readonly LabelBox[],
  safe: ScreenRect,
  gap = 8,
  obstacles: readonly ScreenRect[] = [],
): LabelNudge[] {
  const placed = boxes.map((box) => ({ ...box }))
  const nudge: LabelNudge[] = boxes.map(() => ({ dx: 0, dy: 0 }))
  const apply = (index: number, dx: number, dy: number) => {
    if (dx === 0 && dy === 0) return
    placed[index] = shift(placed[index]!, dx, dy)
    nudge[index]!.dx += dx
    nudge[index]!.dy += dy
  }

  for (let index = 0; index < placed.length; index++) {
    const correction = clampInto(placed[index]!, safe)
    apply(index, correction.dx, correction.dy)
  }

  for (let pass = 0; pass < 12; pass++) {
    let moved = false
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!
        const b = placed[j]!
        const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (overlapX <= 0 || overlapY <= 0) continue
        const differentKind = a.kind !== b.kind
        const vertical = differentKind || overlapY + gap <= overlapX + gap
        if (vertical) {
          const half = (overlapY + gap) / 2
          const aUp =
            a.kind === 'origin' && b.kind !== 'origin'
              ? true
              : b.kind === 'origin' && a.kind !== 'origin'
                ? false
                : a.top <= b.top
          apply(i, 0, aUp ? -half : half)
          apply(j, 0, aUp ? half : -half)
        } else {
          const half = (overlapX + gap) / 2
          const aLeft = a.left <= b.left
          apply(i, aLeft ? -half : half, 0)
          apply(j, aLeft ? half : -half, 0)
        }
        moved = true
      }
    }
    for (let index = 0; index < placed.length; index++) {
      for (const obstacle of obstacles) {
        const push = pushFrom(placed[index]!, obstacle, gap)
        if (push.dx !== 0 || push.dy !== 0) {
          apply(index, push.dx, push.dy)
          moved = true
        }
      }
      const correction = clampInto(placed[index]!, safe)
      if (correction.dx !== 0 || correction.dy !== 0) {
        apply(index, correction.dx, correction.dy)
        moved = true
      }
      const offPatch = nudgeOffPatches(placed[index]!, safe, gap)
      if (offPatch.dx !== 0 || offPatch.dy !== 0) {
        apply(index, offPatch.dx, offPatch.dy)
        moved = true
      }
    }
    if (!moved) break
  }
  return nudge
}

export function placedLabels(boxes: readonly LabelBox[], nudges: readonly LabelNudge[]): LabelBox[] {
  return boxes.map((box, index) => shift(box, nudges[index]?.dx ?? 0, nudges[index]?.dy ?? 0))
}

export function insideRect(box: ScreenRect, safe: ScreenRect, slop = 0.5): boolean {
  return (
    box.left >= safe.left - slop &&
    box.top >= safe.top - slop &&
    box.right <= safe.right + slop &&
    box.bottom <= safe.bottom + slop
  )
}

/** Positive when the boxes are apart. Negative when they overlap, by the smaller overlap. */
export function labelClearance(a: ScreenRect, b: ScreenRect): number {
  const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  if (overlapX > 0 && overlapY > 0) return -Math.min(overlapX, overlapY)
  if (overlapX > 0) return -overlapY
  if (overlapY > 0) return -overlapX
  return Math.max(-overlapX, -overlapY)
}
