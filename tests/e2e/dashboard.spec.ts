import { createHmac, randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import {
  expect as baseExpect,
  type Locator,
  type Page,
  test as baseTest,
} from "@playwright/test";
import pg from "pg";

import { AUTH_SECRET, DATABASE } from "./global-setup";

// `pnpm dev` builds each page at its first visit, which can take a while.
const expect = baseExpect.configure({ timeout: 20_000 });

async function query(sql: string, values: unknown[] = []) {
  const client = new pg.Client(DATABASE);
  await client.connect();
  try {
    return (await client.query(sql, values)).rows;
  } finally {
    await client.end();
  }
}

/** Signed in through the database. The login itself is tested in auth.spec. */
const test = baseTest.extend({
  context: async ({ context }, provide) => {
    const token = randomUUID();
    await query(
      `INSERT INTO "Session" ("id", "token", "expiresAt", "updatedAt", "userId")
       VALUES ($1, $1, now() + interval '1 day', now(), 'owner')`,
      [token],
    );
    await query(`INSERT INTO "SessionState" ("sessionId") VALUES ($1)`, [
      token,
    ]);
    const signature = createHmac("sha256", AUTH_SECRET)
      .update(token)
      .digest("base64");
    await context.addCookies([
      {
        name: "better-auth.session_token",
        value: encodeURIComponent(`${token}.${signature}`),
        url: "http://localhost:3000",
      },
    ]);
    await provide(context);
  },
});
test.describe.configure({ mode: "serial", timeout: 120_000 });

test.beforeAll(async () => {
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
});

const press = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true }).click();

async function expectAccessible(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test("track a deadline from a workstream to done", async ({ page }) => {
  await page.goto("/dashboard/tasks");
  await page.getByRole("link", { name: "Create one first." }).click();

  await page.getByLabel("NAME").fill("থিসিস");
  await page.getByLabel("GOAL").fill("Finish the MSc");
  await press(page, "./create_workstream");
  // A Bangla name also has to work in the address.
  await page.getByRole("link", { name: "থিসিস" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("থিসিস");

  await page.getByLabel("TITLE").fill("Send the draft");
  await page.getByLabel("DUE_DATE").fill("2026-01-05");
  await press(page, "./add_task");
  await expect(page.getByText("OVERDUE 2026-01-05")).toBeVisible();

  await page.getByText("edit Send the draft").click();
  const subTask = page.locator("form", { hasText: "./add_sub_task" });
  await subTask.getByLabel("TITLE").fill("Check the references");
  await press(subTask, "./add_sub_task");
  await expect(
    page.getByRole("button", { name: "done: Check the references" }),
  ).toBeVisible();
  await expectAccessible(page);

  await page.goto("/dashboard");
  await expect(page.getByText("OVERDUE 2026-01-05")).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "done: Send the draft" }).click();
  await expect(page.getByText("OVERDUE 2026-01-05")).toBeHidden();

  await page.goto("/dashboard/tasks?view=finished");
  await expect(
    page.getByRole("button", { name: "reopen: Send the draft" }),
  ).toBeVisible();
  await expectAccessible(page);
  expect(
    await query(
      `SELECT count(*)::int AS total FROM "AuditLog"
       WHERE "action" = 'task.create' AND "entityId" IS NOT NULL`,
    ),
  ).toEqual([{ total: 2 }]);
});

test("a note is safe from scripts and from a second tab", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard/notes/new");
  await page.getByLabel("TITLE").fill("Plan");
  await page
    .getByLabel("TEXT")
    .fill(
      "# Heading\n\n<img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1))",
    );
  await press(page, "./create_note");
  await expect(page).toHaveURL(/\/dashboard\/notes\/c\w+$/);
  const saved = page.locator("section", { hasText: "SAVED_TEXT" }).last();
  await expect(saved.getByRole("heading", { name: "Heading" })).toBeVisible();
  await expect(saved.locator("img, script")).toHaveCount(0);
  await expect(saved.locator('a[href^="javascript"]')).toHaveCount(0);
  await expectAccessible(page);

  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByLabel("TEXT").fill("From the other tab");
  await press(other, "./save_note");
  await expect(
    other.getByText("Saved.", { exact: false }).first(),
  ).toBeVisible();
  // Saving twice in a row is not a conflict with yourself.
  await other.getByLabel("TEXT").fill("From the other tab, again");
  await press(other, "./save_note");
  await expect(
    other.getByText("From the other tab, again").last(),
  ).toBeVisible();

  await page.getByLabel("TEXT").fill("Too late");
  await press(page, "./save_note");
  await expect(page.getByText("changed in another tab")).toBeVisible();
  await expect(page.getByLabel("TEXT")).toHaveValue("Too late");

  await page.goto("/dashboard/notes?q=other+tab");
  await expect(page.getByRole("link", { name: "Plan" })).toBeVisible();
  await expectAccessible(page);
});

test("read a message and mark it as spam", async ({ page }) => {
  await query(
    `INSERT INTO "ContactMessage" ("id", "name", "email", "scope", "body", "ipHash")
     VALUES ('m1', 'Ada', 'a?bcc=x@example.com', 'WORK', '<b>Hello</b>', 'hash')`,
  );
  await page.goto("/dashboard/messages");
  await expect(page.getByText("<b>Hello</b>")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "reply by email" }),
  ).toHaveAttribute(
    "href",
    "mailto:a%3Fbcc%3Dx@example.com?subject=Re%3A%20your%20message",
  );
  await expectAccessible(page);

  await page.getByRole("button", { name: "spam: message from Ada" }).click();
  await expect(page.getByText("No messages here.")).toBeVisible();
  await page.getByRole("link", { name: "spam", exact: true }).click();
  await expect(page.getByText("FROM: Ada")).toBeVisible();
});

test("nothing is wider than a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["", "/tasks", "/workstreams", "/notes", "/messages"]) {
    await page.goto(`/dashboard${path}`);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
