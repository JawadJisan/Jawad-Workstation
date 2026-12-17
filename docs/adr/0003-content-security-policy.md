# 3. Static public pages without nonces, private pages with them

Date: 2026-12-16 · Status: accepted. The private part was tested and built on 2026-12-17

## Decision

- Public pages use one fixed policy from `next.config.ts` that allows inline scripts.
- The dashboard, login and share links (v2) get a policy with nonces from `proxy.ts`.

## Why

A nonce is new for every request, so it needs pages that render for every request. That conflicts with `cacheComponents`, static pages and the 2-second target in the PRD. Public pages hold no private data and show no visitor input.

## Consequences

- Next's own guide says nonces don't work with partial prerendering, which `cacheComponents` turns on. That holds only for pages with a part that is built ahead of time. A layout that waits for the request before it renders anything, plus `instant = false`, makes the page fully dynamic, and then every script gets its nonce. A production build confirmed it.
- A private page that renders something ahead of time would lose its nonces, and the browser would block its scripts. `pnpm build` must show `ƒ` for every private page. Pages with a parameter, such as `/dashboard/notes/[id]`, show `◐` because their values are unknown at build time. That is fine as long as their `.html` file in `.next/server/app/dashboard` is empty.
- The two policies must never both apply to a page, because browsers enforce them together.
