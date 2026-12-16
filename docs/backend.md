# Backend

How the server side works and what is planned. The reasons are in `docs/adr/`.

| Part | Phase | State |
|---|---|---|
| A: contact form, daily job, SEO routes, CI | v1 | Built |
| B: auth, registry, sync, profile, blog studio, apps | v2 | Designed, not built |
| C: AI | v3 | Designed, not built |

## Run it on your machine

1. Copy `.env.example` to `.env.local` and fill in the two secrets and your email address.
2. `neon login`, then `neon link --branch dev` and pick this project. This writes the two database addresses into `.env.local` and leaves your other lines alone.
3. `pnpm dev`. Without a Resend key, emails are printed in the terminal.

To work offline, keep the addresses from `.env.example` and leave `pnpm db:dev` running in a second terminal. It starts a local Postgres and applies the migrations.

`pnpm test` and `pnpm test:e2e` start and delete their own databases and never use Neon. Stop `pnpm dev` before `pnpm test:e2e`.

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
| `IP_HASH_SECRET`, `CRON_SECRET` | random | other random values | other random values | placeholder |
| `CONTACT_TO_EMAIL` | your address | your address | your address | placeholder |
| `RESEND_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | optional | required | required | not needed |

A build on Vercel stops if a required variable is missing. Vercel tells the build where it is with `VERCEL=1`, so leave "Automatically expose System Environment Variables" on.

## Deploy

- `vercel.json` applies migrations before each build, and runs `/api/cron/daily` at 03:00 UTC.
- Functions run in `cle1`, next to the database in AWS us-east-2. Neon projects can't change region.
- **Preview must point at its own Neon branch.** Preview builds run migrations too, so with production's address a pull request would change the production database.

## What differs from the plan

- `publicAction` and `ownerAction` wrappers, the `actor` argument, cache tags and the other error codes arrive with auth in v2. One public action doesn't need them.
- Share images use Next's `opengraph-image` files, not `/og/[slug]`, so the meta tags are added automatically.
- Migrations run before preview builds too, not only production.

## Where this plan corrects the PRD

| PRD says | Problem | Plan |
|---|---|---|
| `/api/contact` route | A Server Action gives an origin check and works without JavaScript | `actions/contact.ts`; no `/api/contact` |
| Reject webhooks older than 5 minutes | GitHub webhooks carry no signed timestamp | GitHub: signature + unique delivery id. The 5-minute rule applies to `/api/ingest` |
| Vercel deployment webhooks | Account webhooks need Pro or Enterprise | Poll daily and on dashboard open. Test GitHub's `deployment_status` event as a near-live source |
| Uptime check on `/api/health` | Frequent DB pings stop Neon sleeping: about 180 CU-hours a month at 0.25 CU, over the free 100 | `/api/health` never touches the DB; the daily cron checks it |
| `syncCursor` on each project's Integration | Calendar cursors and tokens belong to the account, not a project | Split into `Connection` (account) and `Integration` (project link) |
| `ActivityEvent.projectId` required; unique on source + commit id | Calendar events may have no project; forks share commit ids | Nullable `projectId`; `externalId` = `repoId:sha` |
| `ShareLink.extraItemIds[]` | An array has no foreign keys, so deleted items leave broken ids | Join table `ShareLinkItem` |
| Priority queue for sync | Serverless memory disappears between runs | A Postgres index is the queue (see Data structures) |
| Reply to messages (Stitch design) | Resend's shared domain can't send to visitors | `mailto:` + "mark replied" until you own a domain |
| 10 backup codes (one design shows 8) | Mismatch | 10 |

## Architecture rules

```
UI (app, components) → actions/ + app/api/ → server/services/ → server/db/ → Postgres
                                                     └→ server/integrations/ (GitHub, Google, Resend)
```

- **ESLint enforces the layers** (`no-restricted-imports` per folder): UI can't import `server/db`, services can't import React or HTTP code, and only `server/db` imports the Prisma client.
- **Typed results:** `Result<T>` with a closed list of error codes: `VALIDATION, NOT_FOUND, CONFLICT, RATE_LIMITED, UNAUTHENTICATED, STEP_UP_REQUIRED, UPSTREAM`.
- **Wrappers, so checks can't be forgotten:** `publicAction(schema, fn)` and `ownerAction(schema, fn, { stepUp })` handle auth, Zod and audit logging. A test lists every export in `actions/` and proves each owner action rejects a signed-out caller.
- **Every service call takes an `actor`** (`owner | system | app | agent`). v3 agents then reuse the same services and audit log.
- **Public reads live in `server/services/public-*.ts`**, the only service files that may use `'use cache'`. They filter `visibility = PUBLIC` and return small DTOs. Private reads are never cached.
- **Cache tags** are constants in `lib/cache-tags.ts`. Actions call `updateTag`; webhooks and cron call `revalidateTag(tag, "max")`.

**Versions:** Prisma pinned to **7.10.x** (npm `latest` is an 8.0 release candidate), `@prisma/adapter-pg` with a pooled connection (the same driver runs against plain Postgres in CI), Better Auth 1.7 + `@better-auth/passkey`, Resend 6, `@upstash/ratelimit` 2.

## Database

**Conventions:** cuid ids · `timestamptz` everywhere · Postgres enums for closed sets (status, visibility) · text + Zod for open sets (provider, event type, profile kind), so a new provider needs no migration · `archivedAt` soft delete on projects and notes · no `userId` on content tables, since multi-user is a non-goal.

| Migration | Tables | Key constraints and indexes |
|---|---|---|
| M1 `contact` **(v1)** | ContactMessage | `(status, createdAt)`, `(emailStatus, createdAt)` |
| M2 `auth` | User, Session, Account, Verification, Passkey, TwoFactor, RateLimit, AuditLog | Unique index on a constant = only one owner row can exist. Trigger blocks UPDATE/DELETE on AuditLog |
| M3 `registry` | Project, Link, Workstream, ProjectWorkstream, Task, Note | Project `(status, lastActivityAt)`; Task `(dueAt) WHERE status <> 'DONE'` |
| M4 `sync` | Connection, Integration, InboxItem, ActivityEvent, SyncRun, WebhookDelivery | Unique `(source, externalId)`; `(occurredAt DESC, id DESC)` and the same with `projectId`; unique `deliveryId` |
| M5 `profile` | ProfileItem, View, ShareLink, ShareLinkItem, Document | Unique `tokenHash`; CHECK that a ShareLinkItem has exactly one target |
| M6 `search` | Generated `tsvector` columns on Project, Note, Task | GIN + `pg_trgm` for typos; `simple` config, since text mixes English and Bangla |
| M7 `blog` | PostStat, PostFeedback | Unique `(slug, day)` |
| M8 `apps` | App, AppEvent | Unique `(appId, externalId)` |
| M9 `ai` (v3) | ContentChunk (pgvector), AgentRun, Proposal | HNSW vector index |

**v1 model**

```prisma
model ContactMessage {
  id            String        @id @default(cuid())
  name          String
  email         String
  scope         ContactScope  // WORK RESEARCH TEACHING GENERAL (the form's chips)
  body          String
  ipHash        String        // HMAC, not a plain hash: IPv4 is easy to brute-force
  status        MessageStatus @default(NEW)      // NEW READ REPLIED SPAM ARCHIVED
  emailStatus   EmailStatus   @default(PENDING)  // PENDING SENT FAILED
  emailAttempts Int           @default(0)
  createdAt     DateTime      @default(now()) @db.Timestamptz(3)
  @@index([status, createdAt])
  @@index([emailStatus, createdAt])
}
```

**Migration workflow**

1. `prisma migrate dev --create-only` on the Neon `dev` branch, read and edit the SQL, then apply. Never `db push` or `migrate reset`.
2. CI applies all migrations to an empty Postgres and fails if the schema and migrations differ.
3. The Vercel **production** build runs `prisma migrate deploy` before `next build`; a failed migration stops the release. Previews use a separate Neon `preview` branch.
4. **Expand, then contract:** old code is still live during a build, so add first, backfill, and remove in a later release.
5. Take a Neon branch before risky migrations. Free-plan restore covers only 6 hours, so a weekly encrypted `pg_dump` from GitHub Actions is required before v2 stores real data.

Runtime uses `DATABASE_URL` (pooled); migrations use `DATABASE_URL_UNPOOLED` (direct).

## Data structures and algorithms (server)

| Problem | Approach | Cost |
|---|---|---|
| Which connection to sync first | B-tree on `(dirty DESC, lastSyncedAt ASC NULLS FIRST)`, claimed with a lease and `FOR UPDATE SKIP LOCKED`: a priority queue that survives restarts | O(log n) |
| Duplicate events and replays | Unique keys + `ON CONFLICT DO NOTHING` | O(log n) |
| Activity feed pages | Keyset cursor on `(occurredAt, id)`, base64url, Zod-checked | O(log n + page) |
| Contact and AI flooding | Token bucket in Redis: one per IP hash, one global to protect the Resend quota | O(1) |
| Provider failures | Exponential backoff with full jitter, 3 tries; `error` state after 3 failed runs | n/a |
| Sync on dashboard open | One atomic `UPDATE … WHERE lastSyncedAt < now() - 5 min RETURNING`, so two tabs can't both sync | O(log n) |
| Stored provider tokens | AES-256-GCM, key version prefix (`v1:`), row id as extra authenticated data | O(n) |
| Signatures and tokens | HMAC-SHA256 + `timingSafeEqual`; share tokens are 32 random bytes, only the SHA-256 is stored | O(n) |

Trie, ring buffer, parser and ANN graph stay yours to write; nothing here touches them.

## Auth (v2)

- **One owner, no sign-up.** `scripts/seed-owner.ts` creates the user and prints a one-time enrolment code (15 minutes, stored hashed). `/login/enroll` exchanges it for a passkey through Better Auth's `resolveUser` hook.
- **Sign-in:** passkey only, user verification required. **First test to write:** a virtual authenticator *without* user verification must be rejected by the server, because asking the browser for it is not proof.
- **Sessions:** 7-day absolute limit from Better Auth with refresh off; our own `lastSeenAt` enforces the 12-hour idle limit. No cookie cache, so "sign out everywhere" is immediate.
- **Step-up:** a valid TOTP sets `stepUpUntil = now + 10 min` on the session. Required for: passkey changes, new backup codes, connecting a provider, export, deleting a project, creating app keys, and share links with private items. *Revoking* access never needs it.
- **Recovery:** backup code + TOTP gives a one-time enrolment code, not a dashboard session. It ends all sessions, emails you and is audited. 5 tries an hour, counted in Postgres, so a Redis outage can't open or lock it.
- **Three checks:** `proxy.ts` redirects when no cookie is present (convenience only) → `requireOwner()` in every page, action and handler (the real check) → services require an `actor`.

## Routes

**Route Handlers**

| Route | Phase | Protection |
|---|---|---|
| `GET /api/health` | v1 | None; static, no DB |
| `GET /api/cron/daily` | v1 | `CRON_SECRET`. v1: retry failed emails, delete messages after 12 months. v2 adds sync and stale checks |
| `/sitemap.xml`, `/robots.txt`, `/rss.xml`, `/og/[slug]` | v1 | Public, static |
| `/api/auth/[...all]` | v2 | Better Auth + rate limit |
| `POST /api/webhooks/github` | v2 | HMAC on the raw body + delivery id |
| `GET /api/oauth/google/callback` | v2 | Owner + `state` + PKCE |
| `GET /api/private/export`, `/documents/[id]` | v2 | Owner; export also needs step-up |
| `GET /s/[token]/documents/[id]` | v2 | Valid token and the document belongs to that link |
| `POST /api/ingest/[appId]` | v2 | HMAC + 5-minute timestamp + rate limit |
| `POST /api/ask`, `POST /api/agents/run` | v3 | Public bucket + daily cost cap / owner |

**Server Actions** (`actions/`, one file per area)

| File | Actions |
|---|---|
| `contact` (v1) | sendMessage |
| `auth` | verifyStepUp, recover, rotateBackupCodes, revokeSession, signOutEverywhere |
| `projects` | create, update, archive, delete, addLink, removeLink |
| `workstreams`, `tasks`, `notes` | create, update, archive/complete, linkProject |
| `inbox` | accept (new or existing project), ignore |
| `messages` | setStatus |
| `integrations` | connect, disconnect, syncNow |
| `profile`, `views` | save, delete, reorder, setVisibility |
| `share-links` | create, rotate, revoke |
| `blog` | saveDraft (commits to a `content/` branch), submitFeedback (public) |
| `apps` | create, rotateKey, revoke |

Dashboard **reads** are direct service calls from Server Components, so they need no API routes. `/s/[token]` is `noindex`, `no-store`, `no-referrer`, and gives the same 404 for unknown, expired and revoked links.

## Part B: v2 order (January)

1. **B1 Auth:** M2, passkeys, step-up, recovery, audit log, `proxy.ts`, backups. Starts with two quick experiments: user verification (see Auth), and nonces on private pages with `cacheComponents`. If nonces fail there, private pages use the public CSP plus sanitized Markdown, and I tell you before continuing.
2. **B2 Registry:** projects, links, workstreams, tasks, notes. A one-time import moves project and profile metadata into Postgres; MDX keeps only the article body. Public pages switch from `content/*.ts` to `public-*` services with the same data shape.
3. **B3 GitHub:** a read-only GitHub App (one webhook for all repos, short-lived tokens), inbox, activity feed, daily sync.
4. **B4 Messages, Vercel polling, Google Calendar.** Publish the Google OAuth app; in "Testing" mode its refresh tokens expire after 7 days.
5. **B5 Profile hub, views, share links, PDF export.**
6. **B6 Search, blog studio, connected apps.** Blog commits use a separate token limited to this one repo.

Each slice ends with something you can use, so stopping after any of them is safe.

## Part C and future upgrades

- **v3 AI:** chunks come only from `public-*` services, so private data can't reach the public agent. Owner agents write `Proposal` rows; after your approval, normal services apply them with `actor = agent`. Daily cost cap per agent.
- **New provider:** one file implementing `IntegrationProvider` (`fetchChanges(cursor)`, `verifyWebhook`, `mapEvents`) plus a registry line; no migration.
- **Moving to Vercel Pro:** add `/api/webhooks/vercel` and more frequent schedules; services stay the same.
- **Key rotation:** the version prefix lets old and new encryption keys work side by side.
- **Leaving Neon or Vercel:** standard Postgres driver and SQL; only `server/integrations/` and the deploy config know the vendor.
