# neural_shell (jawad workstation) — CLAUDE.md

neural_shell is Jawad's portfolio + blog with a terminal + neural-network (ANN) theme,
plus (later) a private owner-only dashboard that tracks every project and workstream.
Full spec: `docs/Portfolio_PRD.docx`. Designs: `docs/design/` (Google Stitch exports).

**Current phase: v2 backend.** The whole project (v1, v2 and v3) is due by 12 January 2027.
Modules are built one after another, in the order of `docs/backend-v2.md` section 10: finish
and verify one, then start the next. Each module gets its own branch.

## Tech stack
- Next.js (App Router) + TypeScript; Server Components, Server Actions, Route Handlers
- Tailwind CSS + CSS variables for theme tokens; shadcn/ui restyled for form controls
- Canvas 2D for the ANN background; Framer Motion for page transitions (no 3D in v1)
- MDX content in the repo (blog posts, case studies); posts carry `lang: en | bn`
- Neon Postgres + Prisma; Zod for forms, API input, webhooks and env vars
- Better Auth (passkey + TOTP step-up) — v2; Resend (contact email); Upstash Redis (rate limits)
- Zustand only for terminal client state
- Vitest (unit) + Playwright (E2E, screenshots, axe); GitHub Actions CI; Vercel Hobby
- v3: Gemini API + pgvector. Free tiers only — $0/month infra.

## Folder structure
```
app/
  (public)/        # /, about, projects, blog, cv, contact
  (auth)/          # login, recovery, verify (v2)
  dashboard/       # owner-only (v2)
  api/             # auth, contact, ingest, webhooks, cron, ask
components/
  ui/              # restyled shadcn/ui
  shell/           # terminal, command nav, boot sequence
  network/         # ANN canvas, graph + spatial grid
  dashboard/       # tables, editors, activity feed (v2)
actions/           # Server Actions, one file per area
server/
  services/        # business logic
  db/              # Prisma client + repositories (server-only)
  auth/            # Better Auth config, requireOwner, step-up
  integrations/    # github, vercel, gcal clients
lib/
  terminal/        # tokenizer, parser, trie, registry, ring buffer
  schemas/         # Zod schemas shared by client and server
  utils/
content/           # MDX posts + case studies
prisma/            # schema.prisma + migrations
tests/             # unit (Vitest) + e2e (Playwright)
docs/adr/          # architecture decision records
```

## Code rules
- **4 layers, one direction:** UI (`app/`, `components/`) → entry points (`actions/`,
  `app/api/`) → services (`server/services/`) → repositories (`server/db/`).
  Only repositories talk to the database.
- **Never import Prisma (or secrets) in UI code.** `server/db/` is `server-only`.
- **Zod at every boundary:** forms, Server Actions, Route Handler bodies, webhooks, env vars.
- Entry points: check auth (`requireOwner()` for anything private), validate with Zod,
  call one service. No business logic there.
- Services return typed results (`{ ok: true, data } | { ok: false, error }`) for
  expected failures; they know nothing about HTTP or React.
- **Server Components by default; Client Components only at the leaves** (terminal,
  ANN canvas, forms, editors). Pass server data down as props.
- **No raw hex colors.** Use theme tokens (CSS variables / Tailwind theme) only.
- Public queries filter `visibility = PUBLIC`; private data never reaches public pages.
- Every terminal command also exists as a real link/button (a11y, works without JS).

## Design
- `DESIGN.md` is the design spec. The direction for each surface is in `.impeccable/surfaces/`.
- The Stitch screens in docs/design/ are old reference, no longer the spec. Never copy Stitch HTML into app code.
- ethiack.com is the inspiration for the frame and the mood. Never copy its icons, lettering, photos or wording.
- If a design and the PRD disagree, ask me.

## Workflow rules
- **Plan before coding.** State the approach and the files you'll touch, then build.
- **Small changes.** One focused change at a time; no drive-by refactors.
- **Explain every change:** what changed, why, and how it was verified.
- **Write tests for `lib/terminal/` and `components/network/`** (Vitest) for every change there.
- Run typecheck, lint and tests before calling work done; report failures honestly.

## Core data structures
**Trie, ring buffer, parser (tokenizer + recursive-descent) and ANN graph** (`lib/terminal/`,
`components/network/`). Jawad handed these to Claude on 2026-12-23.
- Keep them plain TypeScript, separate from React, with unit tests.
- Write them so Jawad can study and explain them: small files, clear names, and comments that
  give the reason and the complexity.

@AGENTS.md
