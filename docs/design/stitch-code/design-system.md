---
name: "neural_shell Design System"
description: "Terminal-typed, hacker-styled, and artificial-neural-network inspired design system for Jawad's neural_shell portfolio, blog, and command center."
---

## Overview

`neural_shell` is Jawad's single source of truth—a public portfolio and technical logbook paired with a unified workstream hub. Its visual language fuses three worlds: **terminal-typed CLI precision**, **Ethiack-inspired offensive-security aesthetics**, and **artificial neural network (ANN) topology**. The interface feels like an active, intelligent shell: deep abyssal teal-black surfaces (`#0B191B`), electric phosphor-green signals (`#5EFF88`), crisp monospace telemetry, and subtle synaptic node-graph animations.

## Colors

Anchored to the Ethiack reference palette, the system pairs an abyssal cyber-teal canvas (`#0B191B`) with high-voltage phosphor green (`#5EFF88`) for active states, terminal prompts, and neural signal paths. Cyan-blue (`#38BDF8` / `#7BD0FF`) serves as a secondary synaptic telemetry accent, while cool off-white (`#D6E5E8`) and muted sage-slate (`#BBCBB8`) ensure comfortable long-form reading without halation.

- **Primary & Phosphor Accent:** `#5EFF88` (`ethiack-green` / `primary-container`) drives primary CTAs, active terminal cursors, live status indicators, and neural impulse highlights.
- **Abyssal Surfaces:** `#0B191B` (`ethiack-bg`) and tonal surface steps (`#071517` to `#293739`) create depth without pure `#000000`.
- **Semantic States:** Error (`#FFB4AB`), warning (`#FACC15`), and live-signal green are reserved strictly for system status, build logs, and form feedback.

```yaml
colors:
  ethiack-green: "#5EFF88"
  ethiack-bg: "#0B191B"
  synapse-cyan: "#7BD0FF"
  signal-amber: "#FACC15"
  primary: "#FDFFF8"
  on-primary: "#003914"
  primary-container: "#5EFF88"
  on-primary-container: "#003914"
  secondary: "#90D797"
  on-secondary: "#003914"
  secondary-container: "#095524"
  on-secondary-container: "#ABF4B2"
  tertiary: "#7BD0FF"
  on-tertiary: "#00354A"
  tertiary-container: "#004C69"
  on-tertiary-container: "#C4E7FF"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  background: "#0B191B"
  on-background: "#D6E5E8"
  surface: "#0B191B"
  surface-dim: "#071517"
  surface-bright: "#2E3C3E"
  surface-container-lowest: "#031012"
  surface-container-low: "#101E20"
  surface-container: "#142224"
  surface-container-high: "#1E2C2E"
  surface-container-highest: "#293739"
  on-surface: "#D6E5E8"
  surface-variant: "#253335"
  on-surface-variant: "#BBCBB8"
  outline: "#869584"
  outline-variant: "#3C4A3C"
  inverse-surface: "#D6E5E8"
  inverse-on-surface: "#101E20"
  inverse-primary: "#006E2E"
  shadow: "#000000"
  scrim: "#000000"
```

## Typography

A three-font technical hierarchy balances editorial legibility with authentic shell telemetry:

- **Headline (`Space Grotesk`):** Geometric, light-to-bold display headlines with tight tracking for hero statements and section titles.
- **Body (`Ubuntu`):** Clean, humanist neo-grotesque for project descriptions, blog excerpts, and readable narrative copy.
- **Mono (`Space Mono`):** Authentic terminal monospace for CLI prompts (`jawad@neural_shell:~$`), timestamps, neural layer weights, tags, and code snippets.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 56px
    fontWeight: 300
    lineHeight: 64px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 300
    lineHeight: 38px
    letterSpacing: -0.6px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 500
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 26px
    fontWeight: 500
    lineHeight: 32px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Ubuntu"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Ubuntu"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Space Mono"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.4px
  label-md:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.3px
  label-sm:
    fontFamily: "Space Mono"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.5px
```

## Layout & Spacing

Desktop layouts use a **12-column fixed-max-width grid** (`max-w-7xl`, 1280px) with `24px` gutters and generous `48px`–`64px` vertical section rhythm. Mobile layouts (`390px`) collapse to a single-column fluid grid with `16px` page margins and `12px`–`16px` component gaps. A strict `4px` / `8px` spatial scale keeps terminal windows, neural topology canvases, and project matrices aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  section-lg: 64px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through **tonal surface stepping** (`#0B191B` -> `#101E20` -> `#142224` -> `#1E2C2E`) paired with **crisp 1px hairline borders** (`outline-variant` `#3C4A3C` at rest, `ethiack-green` `#5EFF88` on active/hover focus). Drop shadows are avoided in favor of clean terminal-pane framing and subtle phosphor border highlights.

## Shapes

Sharp, engineered geometry reinforces the CLI and schematic neural aesthetic. Terminal panes, buttons, and data cards use tight `4px` (`sm`) or `8px` (`DEFAULT`) corner radii; status pills and node badges use `full` (`9999px`) or `2px` (`xs`) micro-chamfered tags.

```yaml
rounded:
  xs: 2px
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and purposeful—evoking terminal keystrokes and neural forward-pass propagation:

- **Terminal Typing & Cursor:** Blinking block cursor (`█`) and typed command-line reveals on initial load.
- **Synaptic Pulse:** Subtle canvas/SVG signal propagation along neural edges connecting Jawad's domains (ML, Security, Systems, Tools).
- **State Transitions:** Fast `120ms` color/border snaps on hover and tab switches. Honor `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  terminal-reveal:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  synapse-pulse:
    duration: 1800ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone:** Direct, technical, builder-first—confident without marketing fluff. Writes like a systems engineer's live shell log.
- **Capitalisation:** Lowercase snake_case for system identifiers (`neural_shell`, `v1.0_rc`, `workstream_sync`), sentence case for headlines and descriptions, uppercase monospace for status tags (`LIVE`, `TRAINING`, `SHIPPED`).
- **Terminology:** Projects are `modules` or `builds`; blog posts are `logs` or `dispatches`; the upcoming January hub is `command_center`.
- **Numbers & Dates:** ISO-style dates (`2026-12-31`, `2026-12-14`) and `tabular-nums` for all metrics, latency, and model parameters.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
