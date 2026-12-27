# Backend design for v2 and v3

Status: designed on 2026-12-16, **being built** since 2026-12-17. Section 10 shows how far it is. v1 and the setup are in [backend.md](backend.md), the reasons in `docs/adr/`.

Everything is due by 12 January 2027. Slices are built one at a time, and the next one starts as soon as the last one is done.

## 1. System

```
 Visitor ──► Public pages (static) ──► actions/contact, blog ─┐
 Share link ► /s/[token] ─────────────────────────────────────┤
 Owner ────► proxy.ts ► /dashboard ► actions/* (ownerAction) ─┤
 GitHub ───► /api/webhooks/github ────────────────────────────┼─► server/services ─► server/db ─► Neon
 Own apps ─► /api/ingest/[appId] ─────────────────────────────┤          │
 Vercel ───► /api/cron/sync, /api/cron/daily ─────────────────┘          └─► server/integrations
                                                                  GitHub, Google, Resend, Upstash, Blob, Gemini
```

Rules (ESLint already enforces the direction of the layers):
- **One direction:** UI → entry points → services → repositories. `server/auth` is used by entry points only.
- **Reads:** Server Components call a service directly. **Writes:** Server Actions. **Route Handlers** only for outside callers, files, streams and type-ahead search.
- **Every service function takes an `actor`:** `visitor`, `owner`, `system`, `app` or `agent`. Private services refuse any actor they don't list.
- **Public reads** live only in `server/services/public-*.ts`. They filter `visibility = PUBLIC` in the query and return small objects. Only these files may use `'use cache'`.
- **Cache tags** are constants in `lib/cache-tags.ts`. Actions call `updateTag`; webhooks and cron call `revalidateTag(tag, "max")`.

## 2. Corrections to the PRD and the designs

| PRD, design or first outline | Problem found | Now |
|---|---|---|
| Sync once a day | Vercel Hobby now allows a schedule every 15 minutes | Sync hourly: about 720 of 5,000 free runs, and about 16 of Neon's 100 free CU-hours a month |
| Only the hash of an app's key is stored | The server needs the key itself to check an HMAC signature | Store the key encrypted |
| Better Auth's two-factor plugin for TOTP | It is built around password sign-in, and recovery has to work without a session | Own small TOTP module (`otpauth` library), own `BackupCode` table, one set of limits |
| Step-up state on Better Auth's session row | Its `updateSession` endpoint can change extra session fields | Own `SessionState` table that Better Auth never touches |
| Calendar events in the append-only activity feed | Events move and get cancelled | Own `CalendarEvent` table |
| Vercel token for deployments | It would be a powerful secret | Use GitHub's `deployment_status` events first. Add a token only for projects deployed without GitHub |
| Reject webhooks older than 5 minutes | GitHub webhooks carry no signed timestamp | GitHub: signature + unique delivery id. The 5-minute rule applies to `/api/ingest` |
| `syncCursor` on each project's Integration | Calendar cursors and tokens belong to the account, not a project | Split into `Connection` (account) and `Integration` (project link) |
| `ActivityEvent.projectId` required; unique on source + commit id | A repo can be active before it is linked to a project; forks share commit ids | Nullable `projectId`; `externalId` = `commit:repoId:sha` |
| `ShareLink.extraItemIds[]` | An array has no foreign keys, so deleted items leave broken ids | Join table `ShareLinkItem` |
| Priority queue for sync | Serverless memory disappears between runs | A Postgres index is the queue (see Data structures) |
| Reply to messages (Stitch design) | Resend's shared domain can't send to visitors | `mailto:` + "mark replied" until there is a domain |
| Nonces on private pages | Next's docs say they don't work with partly static pages | Tested: they work when a layout waits for the request before it renders anything (ADR 0003) |
| Design: one link shares one file, with "Copy" later | Decided earlier: a view plus extras, shown once | That decision stands. The list shows label, views and expiry |
| Design: 8 backup codes; revoking needs TOTP | PRD says 10; revoking should never be slowed down | 10 codes; revoking is instant |

**Passkeys are tied to the domain.** Those made on `*.vercel.app` stop working on a custom domain. Buy the domain before slice 1 if possible; otherwise both passkeys have to be registered again after the move.

## 3. Database

The conventions in [backend.md](backend.md) stay. In addition: projects and notes are archived (`archivedAt`) instead of deleted, and content tables have no `userId`, because there is only ever one user.

| Migration | Table | Main fields and rules |
|---|---|---|
| **M2 auth** | User, Session, Account, Verification, Passkey | Better Auth's own. A unique index allows only one user |
| | SessionState | sessionId (cascade), lastSeenAt, stepUpUntil |
| | Totp | encryptedSecret, confirmedAt, lastUsedStep (a code works once) |
| | BackupCode | codeHash, usedAt. 10 rows |
| | EnrolmentCode | codeHash, purpose FIRST/RECOVERY, expiresAt, usedAt |
| | AuthAttempt | kind, source, createdAt. Guesses, written before the code is checked |
| | AuditLog | actor, action, entity, entityId, outcome, ipHash, userAgent, createdAt. Trigger blocks UPDATE and DELETE |
| **M3 work** | Project | slug, name, type, status, visibility, summary, tags[], role, stack[], lastActivityAt, staleAfterDays, archivedAt |
| | Link | projectId, kind, url, label |
| | Workstream, ProjectWorkstream | slug, name, goal, status |
| | Task | title, status TODO/DOING/WAITING/DONE/CANCELLED, priority, dueAt, allDay, projectId?, workstreamId?, parentId?. CHECK: at least one parent area |
| | Note | title, body, projectId?, workstreamId?, version, archivedAt |
| **M4 sync** | Connection | provider, accountLabel, encryptedSecret?, cursor (JSON), state, dirty, leaseUntil, lastSyncedAt, failures, lastError |
| | Integration | projectId, connectionId, externalId. Unique per connection |
| | InboxItem | provider, externalId, name, url, state NEW/ACCEPTED/IGNORED |
| | ActivityEvent | source, type, title, url, occurredAt, externalId, projectId?. Unique `(source, externalId)` |
| | CalendarEvent | externalId, title, startsAt, endsAt, allDay, status, workstreamId? |
| | SyncRun, WebhookDelivery | Run log (90 days); unique deliveryId (30 days) |
| **M5 profile** | ProfileItem, ProfileItemProject | As in the PRD |
| | View | slug, title, includeTags[], sectionOrder[], layout, isPublic |
| | ShareLink, ShareLinkItem | tokenHash, label, viewId, expiresAt, revokedAt, openCount; extra item or document (exactly one) |
| | Document | kind, blobPath, size, mime, version, visibility |
| **M6 apps** | App | name, kind, level, url, icon, encryptedKey, previousKey + validUntil, lastSeenAt, status |
| | AppEvent | appId, externalId, type, title, value?, run?, step?, metrics (JSON)?, occurredAt. Unique `(appId, externalId)` |
| **M7 search** | `tsvector` columns on Project, Note, Task | GIN index plus `pg_trgm` for typos |
| **M8 blog** | PostStat `(slug, day)`, PostFeedback | Counters only, no visitor data |
| **M9 AI** | ContentChunk, AgentRun, Proposal | pgvector; run log with tokens and cost |

**Master's applications need no extra tables:** the workstream is "Master's", each programme is a task with a deadline, and its requirements are sub-tasks (one level deep).

## 4. Auth

**Built.** How to use it is in [backend.md](backend.md).

Better Auth 1.7 with `@better-auth/passkey`. One owner, no sign-up, no passwords.

**Sign in** (`/login`)
1. Browser asks `/api/auth` for a challenge and the passkey signs it. The server requires user verification (fingerprint, face or PIN).
2. Better Auth creates a session: HttpOnly, Secure, SameSite=Lax, 7 days, no refresh, no cookie cache.
3. We create `SessionState` and write the audit log.

**Every private request:** `proxy.ts` redirects if there is no cookie (convenience only) → `requireOwner()` loads the session, checks 7 days absolute and 12 hours idle, and checks that TOTP is set up → the service checks the actor. `lastSeenAt` is written at most every 5 minutes.

**First setup:** `pnpm owner:enrol` prints a 15-minute, single-use code → `/login/enrol` puts it in an HttpOnly cookie, so it never appears in an address → passkey 1 → sign in → `/login/setup` forces TOTP, 10 backup codes and a second passkey prompt before the dashboard opens.

**Step-up:** an action returns `STEP_UP_REQUIRED` → a modal asks for the 6-digit code → `stepUpUntil = now + 10 min` → the action runs again. A backup code also works, so a lost phone can be replaced.

| Needs step-up | Doesn't |
|---|---|
| Add or remove a passkey, change TOTP, new backup codes, connect a provider, export, delete a project, create or rotate an app key, share private items | Everything else, and every *revoke* |

**Recovery** (`/login/recovery`): backup code first; only if it matches is TOTP checked → a recovery enrolment code → new passkey. All sessions end, and the owner gets an email. Attempts are written to Postgres *before* checking, so parallel guesses can't slip past the limit: 5 an hour per visitor and 20 an hour in total. Step-up allows 5 tries per 10 minutes and 20 a day. Lost everything: run `pnpm owner:enrol` on a machine with the database address. It also resets TOTP and the backup codes.

**Better Auth endpoints:** `app/api/auth` has a list of allowed paths: sign-in and passkey registration, two each. Everything else answers 404, also after an update of the library. Sign-out is our own action, and answers never contain the session token. Registration also needs a step-up or an enrolment code (`hooks.before`). The last passkey can't be removed.

## 5. Route Handlers

| Route | Phase | Who | Does |
|---|---|---|---|
| `GET /api/health` | v1, built | Anyone | Static, no database |
| `GET /api/cron/daily` | v1, built | `CRON_SECRET` | Upkeep: email retries, deletions; later stale projects and log clean-up |
| `/rss.xml`, `/sitemap.xml`, `/robots.txt`, share images | v1, built | Anyone | Static |
| `/api/auth/[...all]` | v2, built | Public, rate limited | Better Auth, allowed paths only |
| `GET /api/cron/sync` | v2 | `CRON_SECRET` | Hourly sync |
| `POST /api/webhooks/github` | v2 | GitHub signature | Push, issues, pull requests, repositories, deployments |
| `GET /api/oauth/google/callback` | v2 | Owner + state + PKCE | Saves the calendar connection |
| `GET /api/private/search?q=` | v2 | Owner | Ctrl+K results |
| `POST /api/private/documents/upload` | v2 | Owner | Permission for a direct upload to private Blob storage |
| `GET /api/private/documents/[id]` | v2 | Owner | Streams a file |
| `GET /api/private/export` | v2 | Owner + step-up | JSON of everything except secrets |
| `GET /api/views/[slug]/pdf` | v2 | Anyone, public views | CV and tailored views as PDF |
| `GET /s/[token]/pdf`, `/s/[token]/documents/[id]` | v2 | Valid token | Only files that belong to that link |
| `POST /api/ingest/[appId]` | v2 | App signature | Events from Jawad's own apps and training scripts |
| `POST /api/ask` | v3 | Public, rate limited | Streams an answer from public content |
| `POST /api/agents/run` | v3 | Owner | Starts an agent |

Private responses send `Cache-Control: private, no-store`. Outside callers get only a short error code, never details.

## 6. Server Actions

All use `ownerAction(schema, handler, { stepUp? })`, which checks the owner, validates, calls one service, writes the audit log and refreshes the right cache tags. Public ones use `publicAction` with a rate limit.

| File | Actions (★ = step-up) | Slice |
|---|---|---|
| `contact` | sendMessage (public, built) | v1 |
| `auth` | enrol (public), recover (public), verifyStepUp, startTotp★, confirmTotp, rotateBackupCodes★, removePasskey★, revokeSession, signOut, signOutEverywhere (built) | 1 |
| `tasks` | create, update, setStatus, reschedule, delete (built) | 2 |
| `workstreams`, `notes` | create, update, archive, linkProject, unlinkProject (built) | 2, 3 |
| `messages` | setStatus (built) | 2 |
| `projects` | create, update, setVisibility, archive, restore, delete★, addLink, removeLink (built) | 3 |
| `inbox` | accept (new or existing project), ignore | 3 |
| `integrations` | connect★, disconnect, syncNow | 3, 4 |
| `profile`, `views`, `documents` | save, delete, reorder, setVisibility | 5 |
| `share-links` | create (★ with private items), extend, revoke | 5 |
| `apps` | create★, update, rotateKey★, revoke | 6 |
| `blog` | saveDraft, openPullRequest; recordView and sendFeedback (public) | 7 |
| `agents` | approve, reject | v3 |

**Error codes:** `VALIDATION, NOT_FOUND, CONFLICT, RATE_LIMITED, UNAUTHENTICATED, STEP_UP_REQUIRED, UPSTREAM`. They extend `lib/utils/result.ts`. `CONFLICT` covers a note changed in another tab (checked with `version`).

## 7. Services and the pages they feed

| Service | Main functions | Pages |
|---|---|---|
| `auth`, `audit` | requireOwner helpers, step-up, recovery, enrolment, record, list | `/login/*`, `/dashboard/settings/security` |
| `overview` | today's deadlines, recent activity, stale projects, sync health, counts for the sidebar | `/dashboard` |
| `tasks`, `workstreams`, `notes` | list with filters, get, the writes above | `/dashboard/tasks`, `/workstreams`, `/workstreams/[slug]`, `/notes`, `/notes/[id]` |
| `contact` (built) | + list, setStatus | `/dashboard/messages` |
| `projects`, `inbox`, `activity` | registry, accept or ignore, feed pages | `/dashboard/projects`, `/new`, `/[id]`, `/inbox`, `/activity` |
| `sync`, `connections` | claim, run, reconcile, record failure | `/dashboard/integrations` |
| `profile`, `views`, `documents`, `pdf` | items, build a view, render a PDF | `/dashboard/profile`, `/profile/[kind]/[id]`, `/views`, `/views/[id]` |
| `share-links` | mint, resolve, count an open, revoke | `/dashboard/share-links`, `/s/[token]` |
| `apps`, `training` | verify and store events, runs with their metrics | `/dashboard/apps`, `/apps/[id]`, `/training` |
| `search`, `blog` | one ranked query; drafts, stats, feedback | Ctrl+K, `/dashboard/blog` |
| `public-projects`, `public-profile`, `public-views` | cached public reads | `/projects`, `/about`, `/cv`, `/academic`, `/engineer`, `/ai` |
| `ask`, `agents`, `proposals` (v3) | retrieval, runs, approvals | Terminal, `/dashboard/agents` |

`/work-with-me` stays out until the site leaves Vercel Hobby, which forbids commercial use.

## 8. Main workflows

1. **GitHub event:** check the signature on the raw body → save the delivery id (a repeat stops here) → answer 202 → save events after the response. If that fails, mark the connection dirty and the next sync repairs it. GitHub needs an answer within 10 seconds.
2. **Hourly sync:** claim the dirtiest, oldest connection with a lease (`FOR UPDATE SKIP LOCKED`) → fetch only changes since its cursor → save events and the new cursor in one transaction → next, until 50 seconds are used. Failures back off; after 3 the connection shows `ERROR` and one email goes out. Opening the dashboard also syncs, at most every 5 minutes.
3. **No duplicates:** webhook and sync build the same id, for example `commit:repoId:sha`, so whichever comes second is ignored.
4. **Inbox:** a new repo appears → Accept creates the project, its link and the integration in one transaction, always private.
5. **Make a project public** (built): needs a summary. The action changes `visibility` → `updateTag("projects")` → the public page is rebuilt on the next visit. No deployment.
6. **Calendar:** sync with Google's token. On "410 Gone", replace all calendar rows in one transaction. A deadline event can be turned into a task.
7. **Share link:** 32 random bytes, shown once, only the hash stored → opening checks hash, expiry and revocation → unknown, expired and revoked look the same. Pages are `noindex`, `no-store`, `no-referrer`, and kept out of analytics. One visitor counts once a day, and link-preview bots don't count.
8. **Document:** upload goes straight to private Blob storage (PDF, PNG or JPEG, 10 MB; real type checked afterwards). Downloads stream through our route, so no file has a public address. Free limit: 1 GB.
9. **Own app or training script:** sends JSON with `X-NS-Timestamp` and `X-NS-Signature` (HMAC of timestamp and body) → reject if older than 5 minutes, badly signed, over 16 KB or too frequent → save once. Training sends `run`, `step` and `metrics` (loss, accuracy). Rotating a key keeps the old one valid for 24 hours.
10. **Blog:** save a draft to a `content/<slug>` branch → open a pull request → merge it on GitHub → Vercel deploys.
11. **Ask the network (v3):** rate limit → reserve the cost in Redis → search public chunks only → stream the answer with sources. At the daily cap it says so and links to the pages.
12. **Agent (v3):** reads with limited tools → writes a `Proposal` → the owner approves → the normal service applies it. Agents have no write access, because READMEs and web pages can contain hidden instructions.

## 9. Security, limits and operations

- **Secrets in the database** (Google token, app keys, TOTP): AES-256-GCM with a key version and the row id bound in. The key is `ENCRYPTION_KEY` in Vercel.
- **Markdown** is shown without raw HTML, and links only allow `https` and `mailto`.
- **Outgoing calls to app status pages:** HTTPS only, no private addresses, 3 seconds, 64 KB.
- **Rate limits** reuse `takeToken` in `server/integrations/rate-limit.ts`. Passkey sign-in stays open if Redis is down; recovery counts in Postgres.
- **Email alerts:** new passkey, recovery used, sync failing. They reuse `sendToOwner`.
- **Backups:** built, see [backend.md](backend.md#backups). Every backup is restored once before it is encrypted. Has to be set up before real data goes in.
- **New variables per slice:** `ENCRYPTION_KEY`, `BETTER_AUTH_SECRET` (1); `GITHUB_APP_*` (3); `GOOGLE_CLIENT_*` (4); `BLOB_READ_WRITE_TOKEN` (5); `GEMINI_API_KEY` (v3). All checked in `lib/schemas/env.ts`.

## 10. Build order

| Slice | What works afterwards | State |
|---|---|---|
| 1 Auth | Sign in with a passkey, step up, recover, see the audit log | Built, plain pages |
| 2 Deadlines and tasks | Track Master's applications, tasks and notes; read contact messages | Built, plain pages |
| 3a Projects | Edit public projects without a deploy; tasks, notes and links per project | Built, plain pages |
| 3b GitHub | See repos, commits and deployments | |
| 4 Calendar | See deadlines from Google Calendar | |
| 5 Profile and share links | Tailored CVs, PDFs, private links per application | |
| 6 Connected apps and training | Live training runs and app cards | Next, before 3b |
| 7 Search and blog studio | Ctrl+K, drafts, views and feedback | |
| v3 AI | Ask the network, weekly review | |

**Each slice is done when:**
- Its migration has been read and tested on the `dev` branch.
- Integration tests run on a real Postgres and browser tests cover the main flow.
- The guard test passes: it lists every file in `actions/` and `app/api/private/` and proves each one refuses a signed-out caller.

The guard test is `tests/integration/guard.test.ts`. Every build needs a database, because the public pages read their projects from it.

## 11. Data structures and algorithms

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

The trie, ring buffer, parser and ANN graph live in `lib/terminal/` and `components/network/`. Nothing here touches them.

## 12. Later upgrades

- **v3 AI:** chunks come only from `public-*` services, so private data can't reach the public agent. Owner agents write `Proposal` rows; after approval, normal services apply them with `actor = agent`. Daily cost cap per agent.
- **New provider:** one file implementing `IntegrationProvider` (`fetchChanges(cursor)`, `verifyWebhook`, `mapEvents`) plus a registry line; no migration.
- **Moving to Vercel Pro:** add `/api/webhooks/vercel` and schedules down to every minute; services stay the same.
- **Key rotation:** the version prefix lets old and new encryption keys work side by side.
- **Leaving Neon or Vercel:** standard Postgres driver and SQL; only `server/integrations/` and the deploy config know the vendor.
