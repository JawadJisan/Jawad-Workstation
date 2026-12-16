# 3. Static public pages without nonces, private pages with them

Date: 2026-12-16 · Status: accepted, the private part is untested

## Decision

- Public pages use one fixed policy from `next.config.ts` that allows inline scripts.
- The dashboard, login and share links (v2) get a policy with nonces from `proxy.ts`.

## Why

A nonce is new for every request, so it needs pages that render for every request. That conflicts with `cacheComponents`, static pages and the 2-second target in the PRD. Public pages hold no private data and show no visitor input.

## Consequences

- Next's own guide says nonces don't work with partial prerendering, which `cacheComponents` turns on. v2 therefore starts with a test: does a private layout that renders nothing ahead of time still get its nonces? If not, private pages use the public policy and rely on sanitized Markdown.
- The two policies must never both apply to a page, because browsers enforce them together.
