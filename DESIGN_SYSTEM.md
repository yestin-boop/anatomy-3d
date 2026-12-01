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
| View | Tap the model | Search, the filter tray, Menu |
| Learn | Next, or Start quiz on the last card | Back |
| Type-it, phone | The word and keyboard Go / Enter | Skip · show answer. Next appears after a wrong answer |
| Type-it, desktop | Check | Skip · show answer |

Start is not on the Lessons segment. It is disabled at 0 with the existing reason. A finished Learn is a small check beside the title.
