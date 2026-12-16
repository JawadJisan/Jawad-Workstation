# 4. Design for auth and sync in v2

Date: 2026-12-16 · Status: accepted, not built

## Decision

- **Auth:** Better Auth with passkeys only, one seeded owner, and TOTP as a second step before risky actions. `requireOwner()` runs in every private page, action and handler. `proxy.ts` only redirects.
- **Sync:** account-level credentials and cursors live in `Connection`, project links in `Integration`. Postgres itself is the work queue. Events are unique on `(source, externalId)`.
- **Share links:** a view plus extra items. The link is shown once and only its hash is stored.

## Why

- Memory doesn't survive between serverless runs, so an in-memory priority queue would lose its order.
- GitHub webhooks have no signed timestamp, so replays are stopped with the delivery id.
- Vercel account webhooks need a paid plan, so deployments are polled.

## Consequences

The details are in `docs/backend.md`.
