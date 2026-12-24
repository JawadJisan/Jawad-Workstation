---
name: neural_shell
description: A dish of living nerve cells, seen through the frame of a code editor.
colors:
  base: "#0b191b"
  surface-lowest: "#031012"
  surface: "#142224"
  surface-high: "#1e2c2e"
  signal: "#5eff88"
  signal-dim: "#3f9f60"
  signal-soft: "#90d797"
  on-signal: "#003914"
  neuron: "#7bd0ff"
  text: "#d6e5e8"
  muted: "#bbcbb8"
  faint: "#869584"
  line: "#3c4a3c"
  error: "#ffb4ab"
typography:
  hero:
    fontFamily: "Host Grotesk, sans-serif"
    fontSize: "clamp(2.625rem, 1.2rem + 5.4vw, 5.75rem)"
    fontWeight: 300
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  display:
    fontFamily: "Host Grotesk, sans-serif"
    fontSize: "clamp(2.25rem, 1.5rem + 2.6vw, 3.75rem)"
    fontWeight: 300
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  body-lg:
    fontFamily: "Host Grotesk, sans-serif"
    fontSize: "17px"
    lineHeight: "26px"
  body-md:
    fontFamily: "Host Grotesk, sans-serif"
    fontSize: "15px"
    lineHeight: "23px"
  label-md:
    fontFamily: "Space Mono, monospace"
    fontSize: "12px"
    lineHeight: "18px"
rounded:
  md: "12px"
  lg: "16px"
components:
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    rounded: "{rounded.md}"
  button-primary-hover:
    backgroundColor: "{colors.signal-soft}"
  button-secondary:
    backgroundColor: "{colors.surface-lowest}"
    textColor: "{colors.signal}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "24px"
  dock:
    backgroundColor: "{colors.surface-lowest}"
    rounded: "{rounded.lg}"
    padding: "4px"
---

# Design System: neural_shell

The values live in `app/globals.css`. This file says how to use them. So far the home page and the
frame follow it; the other pages still have the first design (plan step A5).

## Overview

**Creative North Star: "The Living Dish"**

You look through a microscope at living nerve cells, and the microscope is run from a code editor.
The cells are the picture. The editor frame around them (tabs on top, console on the right, dock at
the bottom) is quiet and exact.

ethiack.com inspired the frame and the mood. Its icons, lettering, photos and wording are never used.

## Colors

- **Signal** (`signal`): headlines, primary buttons, the current page, focus. If it is green, it is
  a headline or it does something.
- **Dim signal** (`signal-dim`): the second half of a large headline, and headings before they
  scroll into view. Large text only.
- **Neuron blue** (`neuron`): about one cell in six. Not a second accent for buttons.
- **Surfaces**, dark to light: `surface-lowest` for the frame, `base` for the page, `surface` for
  cards, `surface-high` for hover.
- **Dyes** (`stain-violet`, `stain-amber`, and `neuron` as the third): one per kind of experience, as
  cells are stained to tell them apart. Violet learns, amber teaches, blue builds. Nowhere else,
  except on the cells of the map in the footer, where the training log is violet and the blog amber.
- **Dish** (`dish`): the pale ground behind the portrait, the only light section. It takes
  `on-signal` for text, the `ink` buttons, and `data-light` for a dark focus ring.
- Body text is `text` or `muted`. `faint` is for notes and dates.

## Typography

- **Host Grotesk Light** for headlines: large, tight, sentence case, ending like a sentence.
- **Host Grotesk Regular** for everything people read, 15 or 17 px, at most 75 characters a line.
- **Space Mono** only for commands, tabs, code and measured data. Never for buttons, labels of form
  fields or decoration.

## Layout

- The frame: tab strip 36 px, console 304 px from 1280 px up (it closes to 36 px), dock floating
  20 px above the bottom edge. The footer leaves room for the dock.
- Sections are 12 columns: heading and one sentence on the left, content on the right.
- The first screen is open to the cells. Later sections cover them to 85% so text stays readable.
- Text that must stay clear of cells gets `data-keep-clear`.

## Elevation & Depth

No shadows. Depth comes from the three layers of cells and from the surface steps.

## Shapes

Cards and the dock are 16 px round, buttons and fields 12 px. The blocky light field behind the
cells is the only hard-edged shape. The portrait and the footer take their upper edge from it
(`stepped-top`), and the portrait ends in the same blocks.

## Components

- **Neurons** (`components/network/`): click fires, drag moves, press and hold grows. Fire, grow and
  reset are also buttons. Stands still with reduced motion, and is a picture without JavaScript.
  Login and dashboard use the dim `quiet` version, which ignores the pointer.
- **Split card** (`components/ui/split-card.tsx`): two solid pieces, body and foot, 2 px apart.
- **Card light** (`components/network/card-field.tsx`): on hover or keyboard focus the light field
  fires where the cursor came in, follows it, and fades out in steps. The title and quiet text turn
  light and the button fills. The card itself never moves.
- **Portrait** (`components/home/portrait.tsx`, `components/network/portrait/`): at rest a sharp
  photo. When the cursor moves, it opens into a 3D figure made of cells: the head turns up to 28°,
  the shoulders follow less, and the lit pupils move first. Pointing at the eyes brings the
  sunglasses, pointing at the mouth the smile, and the buttons choose a look to keep. After 2.2 s of
  rest the cells close up into the photo again. On phones the head turns while scrolling. The figure
  ends in blocks (`stepped-bottom`), and the name in connected cells stands still. Every look is a
  real photo, cut out and recolored by `scripts/portrait-photo.py`. The person is never changed, and
  a photo itself never turns: only the cells do (ADR 6).
- **Experience stack**: cards lie down on each other and keep their title bars visible. The
  finished stack rests for a moment, then all cards leave together. Each one plays a small network
  that behaves like the role, and stands still once the next card covers it.
- **Tools**: a chosen tool sinks and grows fibres to the tools it works with. The same relations are
  written on every tile.
- **Footer** (`components/shell/site-map.tsx`, `components/network/scenes/atlas.ts`): the site as a
  nerve network, on every public page. One cell per page; opened pages stay lit, ways that were taken
  grow stronger, the open page has a ring and the next suggestion breathes. The links are normal
  links, and the canvas draws each cell where its link is. Phones get a winding path. The trail stays
  in the browser tab, and the privacy page says so. Behind the map is a dim, endless flight.
- **Scenes** (`components/network/scene-canvas.tsx`): load when their section comes near and run only
  while visible.
- **Dock**: the main navigation. Below 1024 px the links open upwards from a menu button.
- **Console**: every command is a real link or button. The log below it reports what really happened:
  measured times, counts, and the sections that were reached.
- **Moving around**: the frame and the cells never move. A page leaves in 90 ms and the next one rises
  in about 220 ms. From the map, the page opens out of its cell. The console slides in 280 ms while
  headings and cards travel to their new places, and what you read stays where it is. Jumps to a
  section take 420 ms at most, however far. With reduced motion all of this happens at once.
- **Logo** (`components/ui/logo.tsx`, drawn by `scripts/logo.mjs`): the signature "Jawad Jisan" and
  its first J as the mark. The J has a cell as its dot, and its tail runs under the name like a nerve
  fibre to a last cell. The mark stands in the dock, on login and in the dashboard; the signature
  closes every page, where it is written as it scrolls into view, and signs the share images.
  - Colors: signal green on the dark ground, dark green, white or black elsewhere. One color at a time.
  - Smallest size: signature 120 px wide, mark with the loop 48 px high, simple mark 16 px.
  - Clear space: the height of a small letter "a" around the signature, a quarter of its height
    around the mark.
  - It is a picture, so the name also stands next to it as text. To change it, change
    `scripts/logo/name.mjs` and run `pnpm logo`. Files for other places are in `public/brand/`.
- Solid things that lie over the cells carry `data-solid`, so a click on them does not fire a cell.

## Do's and Don'ts

- **Do** hide a fact that is still `TODO(jawad)`, with `known()`.
- **Do** keep one movement per section, and let it mean something: signals, learning, focusing.
- **Do** play the wake-up only once per visit. The headline and buttons never wait for it.
- **Don't** put a small label above a heading, a blinking cursor in a heading, or a `//` between words.
- **Don't** show cards for things that don't exist yet.
- **Don't** use raw hex values, shadows, or a lift on hover.
- **Don't** stretch, tilt or outline the logo, set it in a font, or use Jawad's real legal signature.
- **Don't** claim that Jawad wrote the neuron or terminal code by hand.
