# 5. Connected apps sign their events, and training runs use the same API

Date: 2026-12-16 · Status: accepted, not built

## Decision

- Own apps send events to `POST /api/ingest/[appId]`, signed with HMAC-SHA256 over the timestamp and the body.
- The app key is stored **encrypted**, not hashed as the PRD says. It is shown once.
- Training scripts use the same API. An event can carry `run`, `step` and `metrics`, and `/dashboard/training` reads those.

## Why

- Checking an HMAC needs the key itself, so a hash isn't enough.
- The dashboard design shows a live training run, but the PRD has no page or table for it. Reusing the events avoids both a second API and a second table.

## Consequences

- A stolen database is not enough to forge events, because the encryption key lives only in Vercel.
- Rotating a key keeps the old one valid for 24 hours, so a running training job doesn't stop.
- The public training log stays in `content/training.ts`. Nothing becomes public by itself.
