# 4. Design for auth and sync in v2

Date: 2026-12-16 · Status: accepted. Auth is built, sync is not. Revised the same day: own TOTP code, hourly sync, calendar table

## Decision

- **Auth:** Better Auth with passkeys only, one seeded owner, and TOTP as a second step before risky actions. `requireOwner()` runs in every private page, action and handler. `proxy.ts` only redirects.
- **TOTP and backup codes** are our own small module, not Better Auth's two-factor plugin. Step-up state has its own table.
- **Sync:** runs every hour and on webhooks. Account-level credentials and cursors live in `Connection`, project links in `Integration`. Postgres itself is the work queue. Events are unique on `(source, externalId)`. Calendar events have their own table.
- **Share links:** a view plus extra items. The link is shown once and only its hash is stored.

## Why

- Memory doesn't survive between serverless runs, so an in-memory priority queue would lose its order.
- GitHub webhooks have no signed timestamp, so replays are stopped with the delivery id.
- Vercel account webhooks need a paid plan, and a Vercel token would be a powerful secret. Deployments therefore come from GitHub's `deployment_status` events.
- The two-factor plugin is built around password sign-in, and recovery must work without a session. Better Auth also lets a client change extra session fields, so step-up can't live there.
- Vercel's free plan now allows a schedule every 15 minutes. Hourly uses about 720 of 5,000 free runs and about 16 of Neon's 100 free compute hours a month.
- Calendar events move and get cancelled, so they don't fit an append-only feed.

## Consequences

- Security code of our own needs its own tests: replayed codes, parallel guesses and clock drift.
- Passkeys belong to one domain. Moving from `*.vercel.app` to a custom domain means registering them again.
- The details are in `docs/backend-v2.md`.
