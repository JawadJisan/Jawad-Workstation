import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Tests run with reduced motion, see playwright.config.ts. Those that look at a
 * movement turn it on themselves: without a graphics card it is slow.
 */
const withMotion = (page: Page) =>
  page.emulateMedia({ reducedMotion: "no-preference" });

/** Home, with the simulation running and the page interactive. */
async function open(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
}

const scrollTo = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1366, height: 650 },
])
  test(`the experience cards stack and leave together at ${viewport.height} px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await open(page);
    const start = await page
      .locator("#experience ol")
      .evaluate((list) => list.getBoundingClientRect().top + scrollY - 200);
    let resting = 0;
    let left = 0;
    for (let way = 0; way < 2600; way += 50) {
      await scrollTo(page, start + way);
      const [one, two, three] = await page
        .locator("#experience ol > li")
        .evaluateAll((cards) =>
          cards.map((card) => card.getBoundingClientRect().top),
        );
      // A title bar is 72 pixels high and never covered.
      expect(two - one).toBeGreaterThanOrEqual(71.5);
      expect(three - two).toBeGreaterThanOrEqual(71.5);
      const stacked = three - one < 144.5;
      if (stacked && one > 50) resting += 1;
      if (one < 50) {
        expect(stacked).toBe(true);
        left += 1;
      }
    }
    expect(resting).toBeGreaterThan(2);
    expect(left).toBeGreaterThan(5);
  });

test("the console opens and closes, also with two quick clicks", async ({
  page,
}) => {
  await withMotion(page);
  await open(page);
  const console = page.locator("#console");
  const toggle = console.locator("summary");
  await toggle.click();
  await expect(console).not.toHaveAttribute("open");
  await expect(page.locator("html")).not.toHaveAttribute("data-console");
  await toggle.press("Enter");
  await expect(console).toHaveAttribute("open", "");
  await expect(page.locator("html")).not.toHaveAttribute("data-console");

  await toggle.evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });
  await expect(page.locator("html")).not.toHaveAttribute("data-console");
  await expect(console).toHaveAttribute("open", "");
  // Nothing keeps a name from the transition.
  await expect(page.locator('[style*="view-transition-name"]')).toHaveCount(0);
});

for (const reducedMotion of ["no-preference", "reduce"] as const)
  test(`the console keeps your place, motion: ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await open(page);
    const heading = page.getByRole("heading", { name: "Tools", exact: true });
    await heading.evaluate((element) =>
      element.scrollIntoView({ behavior: "instant" }),
    );
    await page.waitForTimeout(600);
    const before = (await heading.boundingBox())!.y;
    await page.locator("#console summary").click();
    await expect(page.locator("html")).not.toHaveAttribute("data-console");
    await expect(page.locator("#console")).not.toHaveAttribute("open");
    expect(Math.abs((await heading.boundingBox())!.y - before)).toBeLessThan(4);
  });

test("with reduced motion the console switches at once", async ({ page }) => {
  await open(page);
  const isOpen = await page
    .locator("#console")
    .evaluate((details: HTMLDetailsElement) => {
      details.querySelector("summary")!.click();
      return details.open;
    });
  expect(isOpen).toBe(false);
});

test("a far tab arrives quickly and sets the address", async ({ page }) => {
  await withMotion(page);
  await open(page);
  const tabs = page.getByRole("navigation", { name: "On this page" });
  const took = await tabs
    .getByRole("link", { name: "contact" })
    .evaluate(async (tab: HTMLElement) => {
      const began = performance.now();
      tab.click();
      while (location.hash !== "#contact" && performance.now() - began < 5000)
        await new Promise(requestAnimationFrame);
      return performance.now() - began;
    });
  expect(took).toBeLessThan(900);
  const top = await page
    .locator("#contact")
    .evaluate((section) => section.getBoundingClientRect().top);
  expect(Math.abs(top - 64)).toBeLessThan(8);
});

test("the footer remembers the way and suggests the next page", async ({
  page,
}) => {
  await open(page);
  const footer = page.getByRole("contentinfo");
  const cell = (href: string) => footer.locator(`[data-page="${href}"]`);
  await expect(cell("/")).toHaveAttribute("aria-current", "page");
  await expect(cell("/projects")).toHaveAttribute("data-next", "true");

  await cell("/projects").click();
  await expect(page).toHaveURL("/projects");
  await expect(cell("/projects")).toHaveAttribute("aria-current", "page");
  await expect(cell("/")).toHaveAttribute("data-seen", "true");
  await expect(cell("/about")).toHaveAttribute("data-next", "true");
  await expect(footer.getByText(/Not seen yet/)).toContainText("About");

  await page.reload();
  await expect(cell("/")).toHaveAttribute("data-seen", "true");
  const stored = await page.evaluate(() =>
    sessionStorage.getItem("neural-shell:trail"),
  );
  expect(JSON.parse(stored!).ways).toEqual({ "/|/projects": 1 });
});

test("the footer works without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/about");
  const map = page.getByRole("navigation", { name: "Footer" });
  await expect(map.locator("[data-page]")).toHaveCount(7);
  await map.locator('[data-page="/cv"]').click();
  await expect(page).toHaveURL("/cv");
  await context.close();
});

test("back to top brings you and the keyboard to the top", async ({ page }) => {
  await withMotion(page);
  await open(page);
  await page.getByRole("link", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator("#main")).toBeFocused();
});

test("the footer and the closed console are accessible", async ({ page }) => {
  await open(page, "/projects");
  await page.locator("#console summary").click();
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  await expect(page.locator("footer canvas")).toHaveAttribute("data-ready", "");
  const { violations } = await new AxeBuilder({ page })
    .include("footer")
    .include("#console")
    .analyze();
  expect(violations).toEqual([]);
});
