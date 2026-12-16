/**
 * Device follow-up: typographic type-it caret, room theme-color, 12px list-tap slop.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { chromeForBookRead, chromeForRoom, CHROME_THEME, labGround } from '../src/ui/chromeTheme.ts'
import { LIST_TAP_SLOP_PX, listTapExceeded } from '../src/input/listTap.ts'
import { typedWordMarkup, untypedLetterClass } from '../src/ui/wordMarks.ts'

let passed = 0
let failed = 0

function assert(cond: unknown, msg: string): void {
  if (cond) {
    passed += 1
    return
  }
  failed += 1
  console.error(`FAIL  ${msg}`)
}

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8')
const design = readFileSync(new URL('../DESIGN_SYSTEM.md', import.meta.url), 'utf8')

assert(chromeForRoom('catalog', false).themeColor === CHROME_THEME.catalogLight, 'light catalog is paper')
assert(chromeForRoom('catalog', false).statusBarStyle === 'default', 'light catalog uses an opaque status bar')
assert(chromeForRoom('catalog', false).colorScheme === 'light', 'light catalog asks for dark icons')
assert(chromeForRoom('catalog', true).themeColor === CHROME_THEME.catalogDark, 'dark catalog is warm near-black')
assert(chromeForRoom('catalog', true).statusBarStyle === 'black-translucent', 'dark catalog uses light status icons')
assert(chromeForRoom('lab', false).themeColor === CHROME_THEME.lab, 'lab stays charcoal in light appearance')
assert(chromeForRoom('lab', true).themeColor === CHROME_THEME.lab, 'lab stays charcoal in dark appearance')
assert(chromeForRoom('lab', false).colorScheme === 'dark', 'lab uses light icons')
assert(labGround(false) === CHROME_THEME.lab, 'an idle lab band is the lab ground')
assert(labGround(true) === CHROME_THEME.labPanel, 'an open sheet band matches the panel')
assert(chromeForBookRead().themeColor === '#F3EFE6', 'book-read theme-color is the cream sheet')
assert(chromeForBookRead().colorScheme === 'light', 'book-read asks for a light page')
assert(chromeForBookRead().themeColor !== CHROME_THEME.lab, 'book-read does not use the lab ground')

assert(index.includes('content="#F3EFE6"'), 'the document starts on paper, not a media-query pair')
assert(index.includes('content="default"'), 'the document does not boot black-translucent')
assert(!index.includes('media="(prefers-color-scheme: light)"'), 'theme-color is not a static light/dark pair')
assert(index.includes('#12141A') === false, 'lab theme is applied when the room changes, not baked into the head')

assert(LIST_TAP_SLOP_PX === 12, 'list tap slop is 12px')
assert(listTapExceeded(0, 12) === false, 'a 12px move is still a tap')
assert(listTapExceeded(0, 13) === true, 'a move past 12px is a scroll')
assert(listTapExceeded(9, 9) === true, 'diagonal travel past 12px is a scroll')
assert(listTapExceeded(8, 8) === false, 'a short diagonal is still a tap')
assert(main.includes('bindListTap('), 'lesson and drill controls use the list tap')
assert(main.includes('bindDelegatedListTap('), 'scrolling lists use the same slop')
assert(main.includes('syncChromeTheme('), 'the room updates theme-color')

const empty = typedWordMarkup('anterior talofibular ligament', '', -1, () => 'tw-blank')
assert((empty.html.match(/tw-mark/g) || []).length === 27, 'empty memory type-it has one mark per letter')
assert((empty.html.match(/tw-caret|tw-cursor/g) || []).length === 1, 'empty type-it has one caret')
assert(!empty.html.includes('_'), 'empty type-it does not paint an underscore')
assert(!empty.html.includes('tw-blank'), 'empty type-it is not a box grid')
assert(!empty.html.includes('tw-on'), 'empty memory does not reveal the word')

const typed = typedWordMarkup('femur', 'fe', -1, (index) => untypedLetterClass('memory', index))
assert(typed.html.includes('>f</span>'), 'typed letters stay in the word')
assert(typed.html.includes('>e</span>'), 'the second typed letter stays')
assert((typed.html.match(/tw-mark/g) || []).length === 3, 'untyped memory letters stay as marks')
assert((typed.html.match(/tw-caret|tw-cursor/g) || []).length === 1, 'one caret follows the typed letters')
assert(!typed.html.includes('_'), 'a partial word has no underscore')
assert(!typed.html.includes('>m</span>'), 'untyped memory letters stay hidden')

const seen = typedWordMarkup('femur', '', -1, (index) => untypedLetterClass('see', index))
assert(seen.html.includes('>f</span>') && seen.html.includes('>r</span>'), 'see-it shows the word as text')
assert(!seen.html.includes('tw-blank'), 'see-it is not a slot grid')
const seenQuiet = typedWordMarkup('femur', '', -1, (index) => untypedLetterClass('see', index), false)
assert(seenQuiet.html.includes('>f</span>') && seenQuiet.html.includes('>r</span>'), 'see-it still shows the name without a caret')
assert(!/tw-caret|tw-cursor/.test(seenQuiet.html), 'an untyped see-it name has no caret')
const seenTyping = typedWordMarkup('femur', 'f', -1, (index) => untypedLetterClass('see', index), true)
assert((seenTyping.html.match(/tw-caret|tw-cursor/g) || []).length === 1, 'typing on see-it keeps one caret')
const hinted = typedWordMarkup('femur', '', -1, (index) => untypedLetterClass('hint', index))
assert((hinted.html.match(/tw-caret|tw-cursor/g) || []).length === 1, 'hint keeps a caret')

const wrong = typedWordMarkup('femur', 'zz', 0, () => 'tw-blank')
assert(wrong.sawWrong && wrong.html.includes('tw-wrong'), 'wrong letters stay in the large word')

assert(!css.includes('.tw-blank::before'), 'letter boxes are gone')
assert(css.includes('width: 2px'), 'the caret is a bar')
assert(main.includes('id="view-settings"'), 'View collapses to a settings button')
assert(main.includes('labGround('), 'an open sheet paints the home-indicator band')
assert(css.includes('position: fixed'), 'bottom sheets are fixed through the safe area')
assert(css.includes('height: 100dvh'), 'the catalog and app fill the dynamic viewport')
assert(css.includes('.tw-caret:empty'), 'an empty memory word is a caret, not a dash line')
assert(!css.includes('var(--lab-fade-foot)'), 'the type-it word has no fade layer over the model')
assert(!css.includes('height: 88px'), 'the HUD has no fade scrim over the model')

assert(design.includes('underscore marks'), 'the design system describes typographic letter marks')
assert(design.includes('12px'), 'the design system names the scroll slop')
assert(main.includes('Skip · show answer'), 'Skip wording stays')
assert(main.includes('placeholder="Bones, muscles, ligaments"'), 'search placeholder names ligaments')
assert(!main.includes('placeholder="Bones, muscles, attachments"'), 'search placeholder does not stop before ligaments')
assert(main.includes("level !== 'see' || compactTyped.length > 0"), 'see-it drops the caret until typing starts')
const scene = readFileSync(new URL('../src/scene/ThoraxScene.ts', import.meta.url), 'utf8')
assert(scene.includes("matchMedia('(prefers-reduced-motion: reduce)')"), 'the camera ease checks reduced motion')
assert(scene.includes('jumpViewPose('), 'reduced motion jumps the camera to the end pose')

const shortEmpty = typedWordMarkup('tibia', '', -1, () => 'tw-blank')
assert((shortEmpty.html.match(/tw-mark/g) || []).length === 5, 'a short empty word still has one mark per letter')
assert((shortEmpty.html.match(/tw-caret|tw-cursor/g) || []).length === 1, 'a short empty word still has a leading caret')
assert(!shortEmpty.html.includes('_'), 'a short empty word does not paint an underscore character')

assert(!main.includes("playHud.hidden = phase !== 'quiz'"), 'the typing HUD stays hidden while a case model loads')
assert(main.includes('concealPlayHudForLoad('), 'case entry clears a stale prompt before the model loads')
assert(!main.includes('sideViews.hidden = false'), 'drill does not turn leftover side canvases on')
assert(/\.side-views\s*\{[^}]*display:\s*none/.test(css), 'side canvases stay hidden on desktop as well as phone')

if (failed > 0) {
  console.error(`${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`${passed} passed`)
