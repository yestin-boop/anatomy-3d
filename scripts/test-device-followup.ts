/**
 * Device follow-up: typographic type-it caret, room theme-color, 12px list-tap slop.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
import { chromeForRoom, CHROME_THEME } from '../src/ui/chromeTheme.ts'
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
assert(empty.html === '<span class="tw-blank tw-caret"></span>', 'empty type-it is one caret')
assert(!empty.html.includes('_'), 'empty type-it does not paint an underscore')
assert(!empty.html.includes('tw-blank"><'), 'empty type-it does not paint a row of blanks')

const typed = typedWordMarkup('femur', 'fe', -1, (index) => untypedLetterClass('memory', index))
assert(typed.html.includes('>f</span>'), 'typed letters stay in the word')
assert(typed.html.includes('>e</span>'), 'the second typed letter stays')
assert((typed.html.match(/tw-caret/g) || []).length === 1, 'one caret follows the typed letters')
assert(!typed.html.includes('_'), 'a partial word has no underscore')

const seen = typedWordMarkup('femur', '', -1, (index) => untypedLetterClass('see', index))
assert(seen.html.includes('>f</span>') && seen.html.includes('>r</span>'), 'see-it shows the word as text')
assert(!seen.html.includes('tw-blank'), 'see-it is not a slot grid')

const wrong = typedWordMarkup('femur', 'zz', 0, () => 'tw-blank')
assert(wrong.sawWrong && wrong.html.includes('tw-wrong'), 'wrong letters stay in the large word')

assert(!css.includes('.tw-blank::before'), 'letter boxes are gone')
assert(css.includes('width: 2px'), 'the caret is a bar, not a hairline dash')
assert(css.includes('#app:has(#view-panel:not([hidden])) .screen-dock'), 'the View dock is pinned on phone')
assert(css.includes('padding-bottom: var(--safe-bottom)'), 'the dock extends through the bottom safe area')
assert(design.includes('not a row of letter boxes'), 'the design system no longer leaves the slot grid as the empty state')
assert(design.includes('12px'), 'the design system names the scroll slop')
assert(main.includes('Skip · show answer'), 'Skip wording stays')

if (failed > 0) {
  console.error(`${failed} failed, ${passed} passed`)
  process.exit(1)
}
console.log(`${passed} passed`)
