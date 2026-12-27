import { createHash, createHmac, randomUUID } from "node:crypto";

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

const BACKUP_CODE = "ABCD-EFGH-IJKL-MNOP";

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
    `TRUNCATE "User", "Totp", "BackupCode", "AuthAttempt", "Task", "Note",
       "Workstream", "ContactMessage" CASCADE`,
  );
  await query(
    `INSERT INTO "User" ("id", "name", "email", "updatedAt")
     VALUES ('owner', 'Owner', 'owner@example.com', now())`,
  );
  await query(
    `INSERT INTO "Totp" ("id", "encryptedSecret", "confirmedAt")
     VALUES ('totp', 'not-used', now())`,
  );
  await query(`INSERT INTO "BackupCode" ("id", "codeHash") VALUES ('b', $1)`, [
    createHash("sha256").update(BACKUP_CODE.replaceAll("-", "")).digest("hex"),
  ]);
  // UniConnect comes with the migrations. Everything else is from an old run.
  await query(`DELETE FROM "Project" WHERE "slug" <> 'uniconnect'`);
});

const press = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true }).click();

async function expectAccessible(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test("track a deadline from a workstream to done", async ({ page }) => {
  await page.goto("/dashboard/workstreams");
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

test("publish a project, take it back and delete it", async ({ page }) => {
  await page.goto("/dashboard/projects");
  await page.getByRole("link", { name: "./new_project" }).click();
  await page.getByLabel("NAME").fill("স্মার্ট Farm");
  await page.getByLabel("STACK").fill("Python, , PyTorch, Python");
  await expectAccessible(page);
  await press(page, "./create_project");
  await expect(page).toHaveURL(/\/dashboard\/projects\/c\w+$/);
  const address = page.url();
  const publicPage = `/projects/${encodeURIComponent("স্মার্ট-farm")}`;
  expect((await page.request.get(publicPage)).status()).toBe(404);

  // Nothing goes online without a summary.
  await press(page, "publish");
  await expect(
    page.getByText("A public project needs a summary."),
  ).toBeVisible();
  await page.getByLabel("SUMMARY").fill("Finds sick plants in photos.");
  await press(page, "./save_project");
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.getByLabel("ADDRESS").fill("https://github.com/example/farm");
  await press(page, "./add_link");
  await expect(
    page.getByRole("link", { name: "github.com/example/farm" }),
  ).toBeVisible();
  const newTask = page.locator("form", { hasText: "./add_task" });
  await newTask.getByLabel("TITLE").fill("Collect photos");
  await press(newTask, "./add_task");
  await expect(
    page.getByRole("button", { name: "done: Collect photos" }),
  ).toBeVisible();
  await expectAccessible(page);

  await press(page, "publish");
  await expect(
    page.getByRole("button", { name: "make private", exact: true }),
  ).toBeVisible();
  await page.goto("/projects");
  await page.getByRole("link", { name: "স্মার্ট Farm" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "স্মার্ট Farm",
  );
  await expect(page.getByText("Python • PyTorch").first()).toBeVisible();
  await expect(page.getByText("Collect photos")).toHaveCount(0);
  await expectAccessible(page);

  await page.goto(address);
  await press(page, "archive and make private");
  await expect(
    page.getByRole("button", { name: "restore", exact: true }),
  ).toBeVisible();
  expect((await page.request.get(publicPage)).status()).toBe(404);
  expect(await (await page.request.get("/projects")).text()).not.toContain(
    "Finds sick plants",
  );

  // Deleting needs a code, and never takes tasks along.
  await press(page, "delete for good");
  await page.getByLabel("CODE").fill(BACKUP_CODE);
  await press(page, "./verify");
  await expect(page.getByText("Move or delete its tasks first.")).toBeVisible();
  await page.getByText("edit Collect photos").click();
  await page
    .getByRole("button", {
      name: "delete for good, with sub-tasks: Collect photos",
    })
    .click();
  await expect(page.getByText("No tasks yet.")).toBeVisible();
  await press(page, "delete for good");
  await expect(page).toHaveURL(/view=archived$/);
  await expect(page.getByText("No projects here.")).toBeVisible();
});

test("nothing is wider than a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [
    "",
    "/tasks",
    "/projects",
    "/projects/new",
    "/projects/uniconnect",
    "/workstreams",
    "/notes",
    "/messages",
  ]) {
    await page.goto(`/dashboard${path}`);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
