# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: recruiters and employers** hiring for full-stack or AI-leaning web roles. They arrive
  from a CV, LinkedIn or a job application. They skim for under a minute: who Jawad is, what he has
  shipped, the stack, and how to reach him or get the CV. When design trade-offs come up, this reader
  wins.
- **Secondary:**
  - Master's admissions committees, who read the academic view, writing and research interests;
  - students, who read the blog and teaching notes, in English and later Bangla;
  - freelance clients, who look for shipped work and a way to get in touch.
- **Owner: Jawad**, the only user of the private dashboard (`/dashboard`). He uses it daily to track
  projects, workstreams (Master's applications, thesis, freelancing, learning), tasks, notes and
  contact messages.

## Product Purpose

neural_shell is Jawad's single source of truth:

- a public portfolio and blog that shows the world who he is;
- a private control room where he sees everything he is building, learning and planning.

Success means:

- a recruiter finds the name, the CV link and real shipped work within seconds;
- every project has one record (repo, live URL, docs, status);
- Jawad stops losing track of work spread across GitHub, Vercel, Calendar and memory.

## Positioning

- **A working full-stack web developer moving into AI, learning AI/ML in the open** (Phitron) and
  logging that progress publicly (training log, blog).
- **A web instructor:** he explains things clearly and writes for students. The writing itself is
  evidence.
- **The site is a working build, not a template.** It has its own command parser and trie, a
  neural-network canvas and a passkey-secured dashboard.

## Operating Context

- **Public visitors:** read-only, no account, often on a phone, often skimming. Every page must work
  without JavaScript; the terminal and the network canvas are extras on top.
- **Owner:** one account, passkey sign-in with TOTP step-up, used on desktop for focused work.
- **Bilingual later:** posts carry `lang: en | bn`, and the Bangla interface will live under `/bn/...`
  (v2). The dashboard stays English only.

## Capabilities and Constraints

- **Stack:** Next.js App Router, TypeScript, Tailwind CSS with theme tokens (never raw hex), MDX
  content in the repo, Neon Postgres and Prisma, Better Auth. Hosted on Vercel Hobby at $0 a month.
- **Server Components by default;** Client Components only at the leaves.
- **Every terminal command also exists as a real link or button.**
- **Budgets:**
  - under 150 KB of JavaScript on the home page;
  - LCP under 2.5 s on a mid-range phone on 4G;
  - hero (name + CV link) visible within 2 s on 4G;
  - Lighthouse performance 90+ and accessibility 95+.
- **ANN canvas:** loads after first paint, at most about 60 nodes on desktop and 25 on mobile, and
  stops when the tab is hidden.
- **The core data structures are plain, tested TypeScript** (terminal parser and trie, ring buffer,
  ANN graph), written so Jawad can explain them. Never claim on the site that he wrote them by hand.
- **Deadline:** the whole project ships by 12 January 2027.

## Brand Commitments

- **Name:** `neural_shell`; the prompt is `jawad@neural_shell`.
- **Logo:** a drawn signature "Jawad Jisan" and its first J as the mark (rules in `DESIGN.md`).
- **Theme:** a terminal and a neural network, on a dark-only site.
- **Voice:** plain first person ("I build…"), short sentences, concrete facts, a little dry. Terminal
  commands are small accents, not every label.
- **Truth:** no invented numbers, percentages, testimonials or dates.

## Evidence on Hand

- **Projects:** one case study, `content/projects/uniconnect.mdx`. Its structure is in place; its
  content is still to be written.
- **Blog:** one sample post, `content/posts/sample-post.mdx`.
- **Profile** (`content/profile.ts`): roles named in the PRD (Full-Stack Developer, Web Instructor,
  Phitron AI/ML learning). Dates, organizations and results are still `TODO(jawad)`.
- **Contact** (`content/site.ts`): email, GitHub and availability are still `TODO(jawad)`.
- **Not available yet:** project screenshots, testimonials or metrics. Design for sparse content;
  never fill the gaps with made-up material.

## Product Principles

1. **Proof over claims.** Show the shipped project, the real code and the real log; don't decorate.
2. **The recruiter's minute.** Name, role, CV and best work come first on every entry point.
3. **Learning in the open is a feature.** Unfinished or in-progress work is shown honestly, with dates.
4. **Works without the tricks.** Plain HTML first, then the terminal, the network and motion on top.
5. **A calm control room.** The dashboard puts density, speed and clarity before showpieces.

## Accessibility & Inclusion

- **Standard:** WCAG 2.2 AA, with axe run in CI on every page.
- **Keyboard:** full keyboard navigation, with visible focus rings in the signal color.
- **Motion:** `prefers-reduced-motion` turns off the boot animation and freezes the network.
- **Terminal:** the input has a label, and its output is announced through `aria-live`.
- **Contrast:** checked for the green and cyan text on the dark background.
