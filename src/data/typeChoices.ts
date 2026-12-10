import { normalizeAnswerText } from './answerMatch'

/** Shown when a tapped choice is wrong and is not a known reject phrase. */
export const TYPE_CHOICE_WRONG = 'That is not the answer.'

/** How the quiz panel answers the step that is on screen. */
export type QuizAnswerMode = 'type' | 'choice' | 'tap' | 'idle'

export function quizAnswerMode(
  step: { kind: string; choices?: readonly string[] } | null | undefined,
): QuizAnswerMode {
  if (!step) return 'idle'
  if (step.kind === 'tap') return 'tap'
  if (step.kind === 'type') return step.choices && step.choices.length > 0 ? 'choice' : 'type'
  return 'idle'
}

/** Choice questions are tap-only. Short names stay type-it. */
export function acceptsTypedInput(mode: QuizAnswerMode): boolean {
  return mode === 'type'
}

/**
 * The hidden field follows the question that is about to be on screen.
 * Call this inside the user gesture that moved the quiz: iOS will not
 * raise the keyboard from a later timer. Type-it focuses. Choice, tap,
 * and the end of a quiz blur.
 */
export function fieldActionForArrival(mode: QuizAnswerMode): 'focus' | 'blur' {
  return mode === 'type' ? 'focus' : 'blur'
}

/**
 * Stable order for one item. The official wording is not left in front,
 * and the same item keeps the same order between visits.
 */
export function orderTypeChoices(id: string, choices: readonly string[], official: string): string[] {
  const list = [...choices]
  if (list.length < 2) return list
  let seed = 2166136261
  for (let i = 0; i < id.length; i++) {
    seed ^= id.charCodeAt(i)
    seed = Math.imul(seed, 16777619)
  }
  const next = () => {
    seed ^= seed >>> 16
    seed = Math.imul(seed, 2246822507)
    seed ^= seed >>> 13
    seed = Math.imul(seed, 3266489909)
    seed ^= seed >>> 16
    return seed >>> 0
  }
  for (let i = list.length - 1; i > 0; i--) {
    const j = next() % (i + 1)
    const swap = list[i]!
    list[i] = list[j]!
    list[j] = swap
  }
  const officialKey = normalizeAnswerText(official)
  if (officialKey && normalizeAnswerText(list[0] ?? '') === officialKey) {
    list.push(list.shift()!)
  }
  return list
}

export function choiceIsOfficial(choice: string, official: string): boolean {
  const picked = normalizeAnswerText(choice)
  const name = normalizeAnswerText(official)
  return picked.length > 0 && picked === name
}

export function gradeTypeChoice(
  choice: string,
  official: string,
  rejectMessage: string | null,
): { ok: true; fill: string } | { ok: false; message: string } {
  const picked = normalizeAnswerText(choice)
  const name = normalizeAnswerText(official)
  if (picked && name && picked === name) return { ok: true, fill: official }
  const message = rejectMessage?.trim()
  return { ok: false, message: message || TYPE_CHOICE_WRONG }
}
