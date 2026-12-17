# Backend

How the server side works today and how to run it. The reasons are in `docs/adr/`.

| Part | Phase | State |
|---|---|---|
| Contact form, daily job, SEO routes, CI | v1 | Built |
| Auth, dashboard, sync, share links, apps | v2 | Auth built, the rest designed in [backend-v2.md](backend-v2.md) |
| AI | v3 | Designed in [backend-v2.md](backend-v2.md), not built |

## Run it on your machine

1. Copy `.env.example` to `.env.local` and fill in the secrets and your email address.
2. `neon login`, then `neon link --branch dev` and pick this project. This writes the two database addresses into `.env.local` and leaves your other lines alone.
3. `pnpm dev`. Without a Resend key, emails are printed in the terminal.

To work offline, keep the addresses from `.env.example` and leave `pnpm db:dev` running in a second terminal. It starts a local Postgres and applies the migrations.

`pnpm test` and `pnpm test:e2e` start and delete their own databases and never use Neon. Stop `pnpm dev` before `pnpm test:e2e`.

## Sign in to the dashboard

1. Run `pnpm owner:enrol`. It prints a code for the database in `.env.local`, and says which database that is.
2. Open `/login/enrol` within 15 minutes, enter the code and create a passkey.
3. Sign in at `/login`. The first time you link an authenticator app and save 10 backup codes.

- **Use `localhost:3000`, not another port or address.** A passkey belongs to one host: those made on localhost don't work in production, and preview deployments can't sign in at all.
- **Lost your passkey:** `/login/recovery` with a backup code and a TOTP code.
- **Lost everything:** step 1 again. It resets TOTP and the backup codes, and ends every session. For production, run it once with `DATABASE_URL_UNPOOLED` set to the production address.

## Neon branches

| Branch | Used by |
|---|---|
| `production` | Vercel Production only |
| `dev` | Your machine |
| `preview` | Vercel Preview. Create it together with the Vercel project |

- `neon checkout dev` switches the CLI **and** `.env.local` to a branch. Check `NEON_BRANCH` in `.env.local` when in doubt.
- `pnpm db:deploy` applies migrations to the branch in `.env.local`.
- `neon.ts` lists the Neon services. After a change, run `neon config plan` and then `neon deploy`. Both act on the checked-out branch.

## Where each variable belongs

| Variable | `.env.local` | Vercel Production | Vercel Preview | CI |
|---|---|---|---|---|
| `DATABASE_URL` (pooled, the app) | `dev` | `production` | `preview` | placeholder |
| `DATABASE_URL_UNPOOLED` (direct, migrations) | `dev` | `production` | `preview` | not needed |
| `IP_HASH_SECRET`, `CRON_SECRET`, `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY` | random | other random values | other random values | placeholder |
| `CONTACT_TO_EMAIL` | your address | your address | your address | placeholder |
| `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | optional | required | required | not needed |

A build on Vercel stops if a required variable is missing. Vercel tells the build where it is with `VERCEL=1`, so leave "Automatically expose System Environment Variables" on.

## Deploy

- `vercel.json` applies migrations before each build, and runs `/api/cron/daily` at 03:00 UTC.
- Functions run in `cle1`, next to the database in AWS us-east-2. Neon projects can't change region.
- **Preview must point at its own Neon branch.** Preview builds run migrations too, so with production's address a pull request would change the production database.

## What differs from the plan

- Share images use Next's `opengraph-image` files, not `/og/[slug]`, so the meta tags are added automatically.
- Migrations run before preview builds too, not only production.

## Where this plan corrects the PRD

| PRD says | Problem | Plan |
|---|---|---|
| `/api/contact` route | A Server Action gives an origin check and works without JavaScript | `actions/contact.ts`; no `/api/contact` |
| Uptime check on `/api/health` | Frequent DB pings stop Neon sleeping: about 180 CU-hours a month at 0.25 CU, over the free 100 | `/api/health` never touches the DB; the daily cron checks it |

## Architecture rules

```
UI (app, components) → actions/ + app/api/ → server/services/ → server/db/ → Postgres
                                                     └→ server/integrations/ (Resend, Upstash)
```

- **ESLint enforces the layers** (`no-restricted-imports` per folder): UI can't import `server/db`, services can't import React or HTTP code, and only `server/db` imports the Prisma client.
- **Typed results:** services return `Result<T>` (`lib/utils/result.ts`) for expected failures and don't throw.
- **Every private page** starts with `await requireOwner()`, also when its layout does. **Every private action** is made with `ownerAction` (`server/auth/action.ts`), which checks the owner, the step-up and the input, and writes the audit log.
- `tests/integration/guard.test.ts` fails when a page or action forgets this. A new public action has to be added to its list.
- **Services take an `actor`** and refuse the ones they don't allow (`server/services/actor.ts`).
- **Private pages set `instant = false`** and live under a layout that waits for the request. Otherwise their scripts miss the nonce from `proxy.ts`.

**Versions:** Prisma stays on **7.10.x** (npm `latest` is an 8.0 release candidate), with `@prisma/adapter-pg` and a pooled connection. The same driver runs against plain Postgres in CI.

## Database

**Conventions:** cuid ids · `timestamptz` everywhere · Postgres enums for closed sets (status, scope) · text + Zod for open sets.

The tables are in `prisma/schema.prisma`: `ContactMessage`, and the login tables from [backend-v2.md](backend-v2.md) section 3.

**Migration workflow**

1. `prisma migrate dev --create-only` on the Neon `dev` branch, read and edit the SQL, then apply. Never `db push` or `migrate reset`.
2. CI applies all migrations to an empty Postgres and fails if the schema and migrations differ.
3. The Vercel **production** build runs `prisma migrate deploy` before `next build`; a failed migration stops the release. Previews use a separate Neon `preview` branch.
4. **Expand, then contract:** old code is still live during a build, so add first, backfill, and remove in a later release.
5. Take a Neon branch before risky migrations. Free-plan restore covers only 6 hours, so a weekly encrypted `pg_dump` from GitHub Actions is required before v2 stores real data.

Runtime uses `DATABASE_URL` (pooled); migrations use `DATABASE_URL_UNPOOLED` (direct).

## Routes

| Route | Protection |
|---|---|
| `GET /api/health` | None. Static, never uses the database |
| `GET /api/cron/daily` | `CRON_SECRET`. Retries failed emails, deletes messages after 12 months and cleans up expired login rows |
| `/api/auth/[...all]` | Four passkey paths only, rate limited |
| `/dashboard/*` | Owner only |
| `actions/auth.ts` | Owner only, except `enrol` and `recover` |
| `/sitemap.xml`, `/robots.txt`, `/rss.xml`, share images | Public, static |
| `sendMessage` in `actions/contact.ts` | Public. Origin check, honeypot, rate limit |
