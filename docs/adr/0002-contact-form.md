# 2. Contact messages are saved first and emailed second

Date: 2026-12-16 · Status: accepted

## Decision

- A Server Action receives the form. There is no `/api/contact`, unlike in the PRD.
- The message is saved, the visitor sees success, and then the email is sent. The daily job retries failures, up to 5 attempts.
- Rate limits use token buckets in Redis: 3 messages per visitor with one back every 10 minutes, and 50 a day in total. If Redis can't answer, rows in Postgres are counted instead.
- IP addresses are stored only as a keyed hash. Messages are deleted after 12 months.

## Why

- A Server Action checks the request's origin and works without JavaScript.
- An outage at Resend or Upstash must not lose a message or stop the form.

## Consequences

- Someone could use up the daily total and block the form for others, so the page always shows direct addresses too.
- Until there is a domain, Resend's shared sender reaches only the address that owns the Resend account. Replies go through a normal mail program.
