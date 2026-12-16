# 1. Postgres through Prisma 7, with one layer that may touch it

Date: 2026-12-16 · Status: accepted

## Decision

- Neon Postgres with Prisma **pinned to 7.x**. On this date npm's `latest` tag is an 8.0 release candidate.
- The plain `pg` driver (`@prisma/adapter-pg`) and not Neon's own, so local machines, CI and Neon all run the same code.
- On Vercel the connection pool is registered with `attachDatabasePool`, which closes idle connections before a function is paused.
- Layers go one way: UI → actions and route handlers → services → repositories. ESLint enforces it.
- Every database runs in UTC. The first migration sets this with `ALTER DATABASE`.
- `GET /api/health` never uses the database.

## Why

- Prisma's driver sends dates in UTC without naming the zone. On a server in another zone every date is wrong by hours, and tests that write and read through Prisma don't notice. The test server therefore starts in `Asia/Dhaka` on purpose.
- Neon's free plan has 100 compute hours a month. A health check every few minutes would keep it awake and use about 180.

## Consequences

- Upgrading to Prisma 8 is a deliberate step, not a side effect of `pnpm update`.
- Neon's free plan restores only the last 6 hours, so a weekly `pg_dump` is needed before v2 stores real data.
