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

/**
 * Book-read Check. A partial row stays quiet, including a wrong prefix
 * such as "spe". Check is ready for a finished word: the full letter
 * count, or a complete alias or reject.
 */
export function bookCheckReady(
  typedLetters: number,
  officialLetters: number,
  settledWord: boolean,
): boolean {
  if (typedLetters <= 0) return false
  if (settledWord) return true
  return officialLetters > 0 && typedLetters >= officialLetters
}

/** A partial book-read row is not a graded miss. A finished wrong word is. */
export function bookShowsWrongMark(settledWrong: boolean): boolean {
  return settledWrong
}

function escapeWord(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/**
 * Typographic type-it word on the open well. Memory blanks are one
 * underscore-shaped mark per letter, with a caret at the first untyped
 * letter. The model shows through — no fade layer. See-it and hint still
 * show their letters as text. See-it omits the caret until a letter is
 * typed, because the name is already on screen. Not a box grid, a filled
 * pill, or a connected hangman line.
 */
export function typedWordMarkup(
  answer: string,
  compactTyped: string,
  wrongAt: number,
  untypedClass: (letterIndex: number) => string,
  caret = true,
): { html: string; sawWrong: boolean } {
  const chars = [...answer]
  let html = ''
  let letterIdx = 0
  let caretPlaced = false
  let sawWrong = false
  let pendingSpace = false

  const flushSpace = () => {
    if (!pendingSpace) return
    html += `<span class="tw-space">&nbsp;</span>`
    pendingSpace = false
  }

  for (const ch of chars) {
    if (/\s/.test(ch)) {
      if (html || caretPlaced) pendingSpace = true
      continue
    }
    if (letterIdx < compactTyped.length) {
      flushSpace()
      const typed = compactTyped[letterIdx]!
      const wrong = wrongAt >= 0 && letterIdx >= wrongAt
      if (wrong) sawWrong = true
      html += `<span class="${wrong ? 'tw-wrong' : 'tw-on'}">${escapeWord(typed)}</span>`
    } else {
      const cls = untypedClass(letterIdx)
      if (cls === 'tw-blank') {
        flushSpace()
        if (caret && !caretPlaced) {
          html += `<span class="tw-mark tw-caret"></span>`
          caretPlaced = true
        } else {
          html += `<span class="tw-mark"></span>`
        }
      } else {
        flushSpace()
        const inner = escapeWord(ch.toLowerCase())
        if (caret && !caretPlaced) {
          html += `<span class="${cls} tw-caret">${inner}</span>`
          caretPlaced = true
        } else html += `<span class="${cls}">${inner}</span>`
      }
    }
    letterIdx++
  }

  if (compactTyped.length > letterIdx) {
    sawWrong = true
    flushSpace()
    html += [...compactTyped.slice(letterIdx)]
      .map((ch) => `<span class="tw-wrong">${escapeWord(ch)}</span>`)
      .join('')
  }
  if (caret && !caretPlaced) html += `<span class="tw-cursor"></span>`
  return { html, sawWrong }
}
