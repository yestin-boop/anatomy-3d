# Anatomy 3D — design system

Locked 1 Dec 2026. Two rooms, one type scale. The catalog is a workbook. The lab is a charcoal bench. The Home Screen icon stays the shipped joint mark (`#0B0D12` + `#7CC4FF`) and is not part of this in-app palette.

## Rooms

| Room | Where | Ground |
|---|---|---|
| Catalog | Start menu. Follows the system appearance. | Paper, or the dark twin |
| Reading sheet | Learn cards | Always the light paper |
| Lab | View, Quiz, type-it, and the Learn model well | Always charcoal |

## Catalog — light

| Role | Token | Value |
|---|---|---|
| Page | `--paper` | `#F3EFE6` |
| Card | `--paper-raised` | `#FFFCF6` |
| Ink | `--ink` | `#1C1A16` |
| Body / meta | `--ink-secondary` | `#5C574E` |
| Eyebrow | `--ink-tertiary` | `#4F4B44` |
| Hairline | `--rule` | `rgba(28, 26, 22, 0.12)` |
| Filled button | `--accent-paper` | `#163A5F` |
| Label on the filled button | `--text-on-accent-paper` | `#F8F6F0` |
| Text link and selection ring | `--accent-link` | `#163A5F` |

## Catalog — dark twin

Same roles. Warm near-black, not the old HUD black.

| Role | Value |
|---|---|
| `--paper` | `#1B1A17` |
| `--paper-raised` | `#24221D` |
| `--ink` | `#F1EEE6` |
| `--ink-secondary` | `#C4BFB5` |
| `--ink-tertiary` | `#A39E94` |
| Filled button | navy `#163A5F` with a cream `#F8F6F0` label |
| Text link and selection ring | `--accent-link` `#8FB7E0` |

Applied with `prefers-color-scheme: dark`. `html.catalog-dark` forces the same twin.

## Lab — always

| Role | Token | Value |
|---|---|---|
| Well | `--lab` | `#12141A` |
| Opaque panel | `--lab-panel` | `#1C1F28` |
| Ink | `--lab-ink` | `#EDE9E0` |
| Secondary | `--lab-secondary` | `#C4BFB5` |
| Tertiary (13px+) | `--lab-tertiary` | `#9B968C` |
| Accent | `--accent-lab` | `#8FB7E0` |
| Label on accent | `--text-on-accent-lab` | `#0E1A28` |
| Correct | `--correct` | `#3DDC97` |
| Wrong | `--wrong` | `#FF8A7A` |
| Hint letter | `--highlight` | `#E8C15A` |

`:root` `--accent` is the lab steel, because the stage, View, and type-it sit on charcoal. The catalog and the Learn sheet set `--accent` to navy for the controls inside them.

Pin colours (`--pin-origin`, `--pin-insertion`, `--pin-atfl`, `--pin-cfl`) stay on the model. They are not the accent.

## Type

System stack only: `"SF Pro Text", "SF Pro Display", "Segoe UI", system-ui`. No Inter, no display face, no serif.

| Style | Size | Weight |
|---|---|---|
| Caption | 13px | 400 / 600 |
| Label | 15px | 600 |
| Body | 17px / 1.5 on a reading sheet | 400 |
| Title | 22px | 600 |
| App title | 28px | 600 |
| Type-it word | 28–34px, landscape floor 24px | 700 |
| Input | at least 16px | 400 |

Nothing is set below 13px. Weights are 400, 600, and 700.

## Space, radius, motion

Space is 4, 8, 12, 16, 24, 32. Hit targets are 44px.

Radius is 12px on controls and 16px on sheets. A pill is only the Lessons | Drill segment and a tiny status chip.

Motion is 150ms and 250ms, ease `cubic-bezier(0.2, 0.8, 0.2, 1)`. `prefers-reduced-motion` drops the correct pulse and the wrong shake. The keyboard lift stays; it is layout.

## Surfaces

Text sits on opaque paper or opaque `--lab-panel`. There is no glass on the catalog, the reading sheet, or the lab panels. A short fade at the foot of the model is allowed when the keyboard lifts the word into the mesh. The type-it word stays on the open charcoal well, not on a card.

## One primary

| Screen | Filled | Secondary |
|---|---|---|
| Lessons | The row opens Learn | Quiz is trailing text |
| Drill | Start · N bones or muscles | Filters, modes, the Run all three levels switch |
| View | Tap the model | Search, the settings button, Menu |
| Learn | Next, or Start quiz on the last card | Back |
| Type-it, phone | The word and keyboard Go / Enter | Skip · show answer. Next appears after a wrong answer |
| Type-it, desktop | Check | Skip · show answer |

Start is not on the Lessons segment. It is disabled at 0 with the existing reason. A finished Learn is a small check beside the title.

## Type-it word

The answer is a typographic word: 28–34px, weight 700, landscape floor 24px, on the open charcoal well. The empty state is one filled mark per letter, with the word’s spaces kept, plus a caret. Typing replaces a mark with a letter. It is not a row of letter boxes, and it is not underscore or dash glyphs (a 28px underscore is only a hairline). See-it and hint letters, and anything the learner has typed, wrap as text. A wrong answer is still the large word plus “It was \<name\>.” The prompt is not a card. On a phone the progress line sits in the top chrome with Menu and the look control, not in a second pill over the model. Phone Go / Enter checks. Desktop keeps a filled Check. Skip stays “Skip · show answer.”

## Chrome follows the room

`theme-color` and `apple-mobile-web-app-status-bar-style` update when the room changes. A static light/dark pair is not enough: View, Quiz, type-it, and the Learn model well are `#12141A` even when the system appearance is light.

| Room | theme-color | Status bar | Page and safe-area ground |
|---|---|---|---|
| Catalog, light | `#F3EFE6` | `default` (dark icons, opaque) | paper `#F3EFE6` |
| Catalog, dark | `#1B1A17` | light icons | `#1B1A17` |
| Lab, including Learn’s model well | `#12141A` | light icons | `#12141A` |
| Lab, View sheet open | `#1C1F28` | light icons | `#1C1F28` |

`black-translucent` blurs the installed Web App title when the colour behind the status bar is not the page colour. The light catalog uses `default`. The title is ink `#1C1A16` and starts below the status-bar inset, on an opaque paper strip, so a translucent bar cannot frost it. Dark rooms may use `black-translucent` only because the page background is the same flat colour as `theme-color`.

The manifest `background_color` stays `#0B0D12` for the splash. The Home Screen icon stays `#0B0D12` + `#7CC4FF`.

The catalog column uses the same 22px inset on the left and the right. Start sits in a bottom dock whose padding includes `safe-area-inset-bottom`. Both Quick filter rows stay above that dock.

View does not keep the filter dock on screen. A 44×44 settings button sits at the bottom right, on the lab ground, just above the home indicator. It opens a full-width `#1C1F28` sheet of the grouped filters. Dismiss it with the button, a downward swipe, or a tap on the model. A selected structure still raises its own sheet, and the button moves up above that sheet. Filters are not placed inside the selection sheet.

iOS paints the home-indicator band from `theme-color`, outside the layout box. An idle lab keeps `#12141A`. An open View sheet sets `theme-color` and the page background to `#1C1F28`, and the sheet itself is `position: fixed` with padding through `safe-area-inset-bottom`. The home indicator sits on that surface. Emulated stills that draw the home pill inside the layout box are not installed-Web-App proof.

## Scroll and tap

In a scrolling list, a touch that moves more than 12px does not fire the control. Quiz, Continue, the lesson row, drill filters, and the View search list use that slop. A real tap still has a 44px target.
