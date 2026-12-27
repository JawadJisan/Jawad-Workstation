import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { commandLinks, navItems } from "@/content/site";

// The sample post and run are drafts, so they exist because these tests run on `pnpm dev`.
const routes = [
  "/",
  "/about",
  "/projects",
  "/projects/uniconnect",
  "/training-log",
  "/blog",
  "/blog/sample-post",
  "/blog/tags/sample",
  "/cv",
  "/contact",
  "/privacy",
];

for (const route of routes) {
  test(`${route} renders without errors`, async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));

    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(problems).toEqual([]);
  });
}

for (const route of ["/nope", "/projects/nope", "/blog/nope", "/blog/tags/x"]) {
  test(`${route} answers with the 404 page`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "404 // command not found",
    );
    await expect(page.locator("main")).toHaveCount(1);
  });
}

test("every nav link and terminal command opens a page", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const uniconnect = { href: "/projects/uniconnect" };
  for (const { href } of [...navItems, ...commandLinks, uniconnect]) {
    await expect(page.locator(`a[href="${href}"]`).first()).toBeAttached();
    expect((await request.get(href)).status(), href).toBe(200);
  }
});

test("the UniConnect page has its links and no open notes", async ({
  page,
}) => {
  await page.goto("/projects/uniconnect");
  const main = page.getByRole("main");
  for (const href of [
    "https://uni-connect-ist.vercel.app",
    "https://github.com/JawadJisan/UniConnect",
  ]) {
    await expect(main.locator(`a[href="${href}"]`)).toBeVisible();
  }
  await expect(main).not.toContainText("TODO");
  for (const picture of await main.locator("figure img").all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveJSProperty("complete", true);
    await expect(picture).not.toHaveJSProperty("naturalWidth", 0);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("the blog search narrows the list", async ({ page }) => {
  await page.goto("/blog");
  const post = page.getByRole("link", { name: "Sample post" });
  await expect(post).toBeVisible();
  await expect(async () => {
    await page.getByRole("searchbox").fill("no such post");
    await expect(post).toBeHidden({ timeout: 500 });
  }).toPass();
  await page.getByRole("searchbox").fill("mdx");
  await expect(post).toBeVisible();
});

test("the timeline filter works without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/about");
  const release = page.getByRole("heading", { name: /^Phase 02/ });
  await expect(release).toBeVisible();
  await page.getByRole("radio", { name: /^experience/ }).check();
  await expect(release).toBeHidden();
  await context.close();
});

test("the privacy page is linked from the footer and accessible", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "privacy" })
    .click();
  await expect(page).toHaveURL("/privacy");
  await expect(
    page.getByRole("heading", { name: "What this site stores" }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
