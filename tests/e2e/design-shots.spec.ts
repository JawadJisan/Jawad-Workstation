import { createHmac, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";

import { test } from "@playwright/test";
import pg from "pg";

import { AUTH_SECRET, DATABASE } from "./global-setup";

/**
 * Screenshots of every page at desktop and phone width, for design reviews.
 * Runs only through `pnpm design:shots <folder>`, never in CI. The dashboard is
 * filled with made-up rows in the temporary test database, never in Neon.
 */
const OUT = process.env.DESIGN_SHOTS ?? "";

const publicRoutes = [
  "/",
  "/about",
  "/projects",
  "/projects/uniconnect",
  "/training-log",
  "/blog",
  "/blog/sample-post",
  "/cv",
  "/contact",
  "/privacy",
  "/nope",
  "/login",
  "/login/recovery",
];

const dashboardRoutes = [
  "/dashboard",
  "/dashboard/tasks",
  "/dashboard/workstreams",
  "/dashboard/workstreams/masters-applications",
  "/dashboard/notes",
  "/dashboard/notes/new",
  "/dashboard/messages",
  "/dashboard/settings/security",
];

const widths = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

async function query(sql: string, values: unknown[] = []) {
  const client = new pg.Client(DATABASE);
  await client.connect();
  try {
    return (await client.query(sql, values)).rows;
  } finally {
    await client.end();
  }
}

async function seedOwnerAndSampleData() {
  await query(
    `TRUNCATE "User", "Totp", "Task", "Note", "Workstream", "ContactMessage" CASCADE`,
  );
  await query(
    `INSERT INTO "User" ("id", "name", "email", "updatedAt")
     VALUES ('owner', 'Owner', 'owner@example.com', now())`,
  );
  await query(
    `INSERT INTO "Totp" ("id", "encryptedSecret", "confirmedAt")
     VALUES ('totp', 'not-used', now())`,
  );
  await query(
    `INSERT INTO "Workstream" ("id", "slug", "name", "goal", "updatedAt") VALUES
     ('ws1', 'masters-applications', 'Master''s applications', 'Apply to five programmes before the deadlines.', now()),
     ('ws2', 'ai-ml-learning', 'AI/ML learning', 'Finish the Phitron course projects.', now())`,
  );
  await query(
    `INSERT INTO "Task" ("id", "title", "status", "priority", "dueAt", "workstreamId", "updatedAt") VALUES
     ('t1', 'Write the statement of purpose draft', 'DOING', 'HIGH', now() + interval '3 days', 'ws1', now()),
     ('t2', 'Ask two referees for letters', 'TODO', 'NORMAL', now() + interval '9 days', 'ws1', now()),
     ('t3', 'Finish the linear regression notebook', 'TODO', 'NORMAL', now() - interval '1 day', 'ws2', now()),
     ('t4', 'Order transcripts', 'DONE', 'LOW', NULL, 'ws1', now())`,
  );
  await query(
    `INSERT INTO "Note" ("id", "title", "body", "workstreamId", "updatedAt") VALUES
     ('n1', 'Programme shortlist', 'Sample note: compare deadlines, fees and course structure.', 'ws1', now())`,
  );
  await query(
    `INSERT INTO "ContactMessage" ("id", "name", "email", "scope", "body", "ipHash") VALUES
     ('m1', 'Sample Sender', 'sender@example.com', 'WORK', 'Sample message: is there time for a short call next week?', 'x')`,
  );
}

async function signInCookie() {
  const token = randomUUID();
  await query(
    `INSERT INTO "Session" ("id", "token", "expiresAt", "updatedAt", "userId")
     VALUES ($1, $1, now() + interval '1 day', now(), 'owner')`,
    [token],
  );
  await query(`INSERT INTO "SessionState" ("sessionId") VALUES ($1)`, [token]);
  const signature = createHmac("sha256", AUTH_SECRET)
    .update(token)
    .digest("base64");
  return {
    name: "better-auth.session_token",
    value: encodeURIComponent(`${token}.${signature}`),
    url: "http://localhost:3000",
  };
}

const fileName = (route: string, width: string) =>
  `${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}.${width}.jpg`;

test.describe.configure({ mode: "serial", timeout: 600_000 });

test("capture every page", async ({ browser }) => {
  test.skip(!OUT, "Run through pnpm design:shots <folder>.");
  mkdirSync(OUT, { recursive: true });
  await seedOwnerAndSampleData();
  const cookie = await signInCookie();

  for (const size of widths) {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
    });
    const page = await context.newPage();
    for (const route of [...publicRoutes, ...dashboardRoutes]) {
      // Signed in, /login would redirect to the dashboard: sign in only now.
      if (route === dashboardRoutes[0]) await context.addCookies([cookie]);
      await page.goto(route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(OUT, fileName(route, size.name)),
        fullPage: true,
        type: "jpeg",
        quality: 70,
        animations: "disabled",
      });
    }
    await context.close();
  }
});
