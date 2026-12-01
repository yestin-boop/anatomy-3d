/** Copy and letter roles for the type-it / tap-it answer word. */

export type TapCueKind = 'type' | 'tap'

/** One cue before the keyboard is up. Tap-it names the model, never typing. */
export function tapCueFor(kind: TapCueKind): string {
  return kind === 'tap' ? 'Tap the model' : 'Tap the word to type'
}

/**
 * A wrong answer always names the structure. Pedagogical contrast stays;
 * the generic “that is not the answer” line is replaced by the name.
 */
export function ensureItWas(message: string, name: string): string {
  const clean = name.trim()
  const named = clean ? `It was ${clean}` : ''
  const text = message.trim().replace(/\.\s*$/, '')
  if (!named) return text
  if (!text || /^that is not the answer$/i.test(text)) return named
  if (/\bit was\b/i.test(text)) return text.endsWith('.') ? message.trim() : `${text}.`
  return `${text}. ${named}.`
}

export type PromptLevel = 'see' | 'hint' | 'memory'

/**
 * Class for a letter the learner has not typed yet.
 * Hint letters use the highlight role. See-it letters and blanks stay
 * on the text scale — never a low-alpha ghost.
 */
export function untypedLetterClass(
  level: PromptLevel,
  letterIndex: number,
): 'tw-hint' | 'tw-dim' | 'tw-blank' {
  if (level === 'hint' && letterIndex === 0) return 'tw-hint'
  if (level === 'see') return 'tw-dim'
  return 'tw-blank'
}

/** Icon plus a text name so a wrong answer is never colour alone. */
export function wrongMarkHtml(): string {
  return '<span class="tw-wrong-icon" role="img" aria-label="Wrong">✕</span>'
}
