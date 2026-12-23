# Design tokens (first design, December 2026)

> Kept for reference. The spec is now `DESIGN.md`, and the values are in `app/globals.css`.

Extracted from the 30 Stitch screens in `docs/design/stitch-code/` (rendered to
`docs/design/screens/`) and from `stitch-code/design-system.md`. All 30 screens embed the same
Tailwind config, and it matches the design system file. The app's copy of these values is
`app/globals.css`.

**Where Stitch and the PRD disagreed, Jawad chose Stitch:** base color `#0B191B` (PRD: `#0e1f22`)
and the fonts Space Mono, Space Grotesk and Ubuntu (PRD: JetBrains Mono + one display font).

## Colors

Contrast is measured against `base`. WCAG AA needs 4.5:1 for normal text.

| Token | Value | Stitch name(s) | Used for | Contrast |
|---|---|---|---|---|
| `base` | `#0B191B` | `surface`, `background`, `ethiack-bg` | Page background | n/a |
| `signal` | `#5EFF88` | `ethiack-green`, `primary-container` | Headings, prompts, primary buttons, active state, focus ring | 13.80 |
| `on-signal` | `#003914` | `on-primary-container` | Text on a `signal` fill | n/a |
| `signal-soft` | `#90D797` | `secondary` | Hover fill of primary buttons | 10.57 |
| `neuron` | `#7BD0FF` | `synapse-cyan`, `tertiary` | Section labels, secondary data, network nodes | 10.53 |
| `text` | `#D6E5E8` | `on-surface`, `on-background` | Main text, card titles | 13.88 |
| `muted` | `#BBCBB8` | `on-surface-variant` | Body copy, inactive nav, labels | 10.56 |
| `faint` | `#869584` | `outline` | Separators, placeholders, minor metadata | 5.68 |
| `line` | `#3C4A3C` | `outline-variant` | 1px borders and dividers | 1.91 |
| `warn` | `#FACC15` | `signal-amber` | Terminal window dot | 11.73 |
| `error` | `#FFB4AB` | `error` | Terminal window dot, errors | 10.58 |

### Surface steps, darkest to lightest

| Token | Value | Stitch name | Used for |
|---|---|---|---|
| `surface-lowest` | `#031012` | `surface-container-lowest` | Terminal and code bodies, footer |
| `surface-dim` | `#071517` | `surface-dim` | Header, alternate sections |
| `base` | `#0B191B` | `surface` | Page |
| `surface-low` | `#101E20` | `surface-container-low` | Cards |
| `surface` | `#142224` | `surface-container` | Title bars, chips, inputs |
| `surface-high` | `#1E2C2E` | `surface-container-high` | Secondary buttons, status badge |

Defined by Stitch but used by no screen, so not carried over: `primary` `#FDFFF8`, `on-primary`,
`on-secondary`, `on-tertiary`, `tertiary-container`, `on-tertiary-container`, `on-error`,
`error-container`, `on-error-container`, `surface-bright`, `surface-container-highest`,
`surface-variant`, the three `inverse-*` colors, `shadow` and `scrim`. `secondary-container`
`#095524` and `on-secondary-container` `#ABF4B2` appear only in the ANN settings panel.

## Typography

| Role | Font | Fallback |
|---|---|---|
| `display` | Space Grotesk | sans-serif |
| `body` | Ubuntu | sans-serif |
| `mono` | Space Mono | monospace |

| Token | Size | Line height | Weight | Letter spacing | Font | Used for |
|---|---|---|---|---|---|---|
| `display-lg` | 56px | 64px | 300 | -1.2px | display | Page title, desktop |
| `display-lg-mobile` | 32px | 38px | 300 | -0.6px | display | Page title, mobile |
| `headline-lg` | 36px | 44px | 500 | -0.5px | display | Home section titles, counters |
| `headline-lg-mobile` | 26px | 32px | 500 | -0.3px | display | Same, mobile |
| `headline-md` | 24px | 30px | 500 | -0.2px | display | Card titles, article headings |
| `title-lg` | 20px | 28px | 600 | 0 | display | Small card titles, stats |
| `body-lg` | 17px | 26px | 400 | 0 | body | Intro paragraphs |
| `body-md` | 15px | 23px | 400 | 0 | body | Body copy |
| `label-lg` | 14px | 20px | 700 | 0.4px | mono | Large buttons, logo |
| `label-md` | 12px | 18px | 400 | 0.3px | mono | Nav, terminal text |
| `label-sm` | 11px | 16px | 400 | 0.5px | mono | Chips, metadata |

## Spacing and layout

Every Stitch spacing token sits on Tailwind's default 4px scale, so the app uses plain utilities.

| Stitch name | Value | Tailwind step | Used for |
|---|---|---|---|
| `gutter-xs` | 4px | `1` | Chip padding, tight gaps |
| `gutter-sm` | 8px | `2` | Inline gaps |
| `gutter-md` | 16px | `4` | Card grids, title bars, mobile margin |
| `gutter-lg` | 24px | `6` | Card padding, footer |
| `gutter-xl` | 32px | `8` | Column gaps |
| `section` | 48px | `12` | Defined, not used by any screen |
| `section-lg` | 64px | `16` | Section padding, desktop |
| `page-margin` | 24px | `6` | Page side margin, desktop |

Page width 1280px (`max-w-7xl`), reading width 65ch (`max-w-prose`), 12-column grid.

## Border radius

| Token | Value | Used for |
|---|---|---|
| `xs` | 2px | Status badge, command chips |
| `sm` | 4px | Buttons, tags, inputs |
| `md` | 12px | Cards, terminal windows |
| `full` | 9999px | Status dots, progress bars |

Stitch also defines 8px (`DEFAULT`) and 16px (`lg`); no screen uses either class.

## Motion

| Token | Duration | Easing | Used for | Source |
|---|---|---|---|---|
| `state-change` | 120ms | Tailwind default (`ease-out` intended) | Hover color and border | Config |
| `terminal-reveal` | 280ms | `cubic-bezier(0.2, 0, 0, 1)` | Nothing yet | Config |
| `synapse-pulse` | 1800ms | `ease-in-out` | Nothing yet | Config |
| `glow` | 180ms | `ease-out` | Card glow and border | Raw CSS |
| `lift` | 220ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Card hover, moves up 2px | Raw CSS |
| `reveal` | 520ms | `cubic-bezier(0.22, 1, 0.36, 1)` | Fade in, up 14px | Raw CSS |
| `cursor-blink` | 1.05s | `steps(1, end)` | Block cursor | Raw CSS |
| `neon-border` | 4s | `ease` | Gradient border, v2 screens only | Raw CSS |

ANN canvas defaults: 38 nodes on home and 36 elsewhere, links drawn under 175px, drift speed 1.0.
The PRD caps it at about 60 nodes on desktop and 25 on mobile. Stitch turns the animations off under
`prefers-reduced-motion`.

## Inconsistencies across screens

| # | What | Where | Suggested fix |
|---|---|---|---|
| 1 | One color, several names: `ethiack-green` / `primary-container`, `synapse-cyan` / `tertiary`, `surface` / `background` / `ethiack-bg` | All screens | One token each, as above |
| 2 | Off-palette `#143638` in the neon border gradient | 12 v2 screens, Tri-Sync sheet | Name it when v2 starts |
| 3 | Off-palette `#0F2528` and `#A9C7C9` | Tri-Sync sheet | Use `surface` and `muted` |
| 4 | Off-palette `#829492`, almost the same as `faint` | Training log chart axis | Use `faint` |
| 5 | Glows and grid lines hardcoded as `rgba()` green and cyan at many opacities | Every screen with effects | Derive them from `signal` and `neuron` |
| 6 | Border opacity varies: 40, 50, 60, 70 and 100% of `line`; 50, 60, 70 and 100% of `signal` | Most screens | 50% on cards, 100% on windows, 40% for inner dividers |
| 7 | Section titles switch between 24px, 36px and 56px | Home uses 36 and 56; about and blog use 24 and 56; training log uses 36; the rest use 24 | 56 for side-panel titles, 36 for sections, 24 for cards and articles |
| 8 | No `h1` or `h2` at all | All 5 dashboard screens | Add real headings in v2 |
| 9 | Neon border: radius 8px or 6px, speed 4s or 3.5s, and 6px is not in the scale | Login and recovery mix both | Pick one in v2 |
| 10 | Reveal takes 520ms on desktop and 480ms on mobile | Home, home-mobile | 520ms |
| 11 | One-off `transition-all duration-150` | Blog post | 120ms |
| 12 | `terminal-reveal` and `synapse-pulse` are defined but unused | All screens | Keep for the terminal and ANN work |
| 13 | Mono font falls back to `sans-serif` | All screens | Fall back to `monospace` |
| 14 | Home nav links to page sections (`~/modules`, `~/logs`, `~/stack`); every other page links to routes | Home, home-mobile | Use the route nav everywhere |
| 15 | Header and status badge text sizes differ: 12px desktop, 11px mobile | Home-mobile | Keep, it is responsive |
| 16 | The design system text names `#38BDF8` as a cyan, but no screen uses it | `design-system.md` | Ignore it |

**Contrast:** `faint` drops to 4.57:1 on `surface-high` and 3.91:1 on Stitch's lightest surface, so
keep it off anything lighter than `surface-high`. `line` is 1.91:1, so it can't be the only thing
that marks an input's edge; inputs also need their lighter fill and the `signal` focus ring.

## Design vs PRD: open questions

| Topic | Stitch | PRD |
|---|---|---|
| CV link | Not in the nav or the home hero | Must be visible in the hero within 2 s |
| Projects | Six invented projects, `synapse_probe` as the case study | UniConnect only at launch |
| Share links route | `/dashboard/shares` | `/dashboard/share-links` (file names here follow the PRD) |
| Security route | `/dashboard/security` | `/dashboard/settings/security` (same) |
| Inbox | Contact messages | New repos; messages have their own page |
| Missing designs | No `/verify` and most dashboard pages | Listed for v2 |

## Reference images

`reference-ann-terminal.png` is an earlier neural_shell hero. `reference-ethiack-cards.png` and
`reference-ethiack-blog.png` are screenshots of Ethiack's own website. Use them for mood only, and
don't copy their layouts, icons or text.
