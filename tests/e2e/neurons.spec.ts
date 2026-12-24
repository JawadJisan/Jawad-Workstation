import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "no-preference" } });

/** The canvas writes its numbers into data attributes, which tests can read. */
const network = (page: Page) => page.locator("canvas").first();
const read = async (page: Page, name: "cells" | "fired") =>
  Number(await network(page).getAttribute(`data-${name}`));

async function open(page: Page) {
  await page.goto("/");
  await expect(network(page)).toHaveAttribute("data-ready", "");
}

/** Empty background: inside the first screen, away from text and buttons. */
async function emptySpot(page: Page) {
  const { width, height } = page.viewportSize()!;
  return { x: Math.min(width - 60, 560), y: height * 0.6 };
}

test("a click on the background fires cells", async ({ page }) => {
  await open(page);
  const before = await read(page, "fired");
  const { x, y } = await emptySpot(page);
  await page.mouse.click(x, y);
  await expect.poll(() => read(page, "fired")).toBeGreaterThan(before);
});

test("press and hold grows a cell", async ({ page }) => {
  await open(page);
  const before = await read(page, "cells");
  const { x, y } = await emptySpot(page);
  await page.mouse.move(x, y - 60);
  await page.mouse.down();
  await expect.poll(() => read(page, "cells")).toBeGreaterThan(before);
  await page.mouse.up();
});

test("play mode opens from the dock and closes with Escape", async ({
  page,
}) => {
  await open(page);
  const play = page.getByRole("button", { name: "Play", exact: true }).first();
  await play.click();

  const controls = page.getByRole("dialog", {
    name: "Play with the neurons",
  });
  await expect(controls).toBeVisible();
  // The page behind it can't be reached while playing.
  await expect(page.locator("#page")).toHaveAttribute("inert", "");
  await expect(
    controls.getByRole("button", { name: "Back to the page" }),
  ).toBeFocused();

  const before = await read(page, "cells");
  await controls.getByRole("button", { name: "Grow a cell" }).click();
  await expect.poll(() => read(page, "cells")).toBeGreaterThan(before);

  await page.keyboard.press("Escape");
  await expect(controls).toBeHidden();
  await expect(page.locator("#page")).not.toHaveAttribute("inert");
  await expect(play).toBeFocused();
});

test("the wake-up plays once, and a key press ends it", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Shift");
  await page.waitForTimeout(400);
  const woken = () =>
    page.evaluate(() => sessionStorage.getItem("neural-shell:woken"));
  expect(await woken()).toBe("1");
  await page.reload();
  await expect(network(page)).toHaveAttribute("data-ready", "");
  // The headline never waits for the cells.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a card lights up on hover and focus, and cleans up after", async ({
  page,
}) => {
  await open(page);
  const card = page.locator("#work [data-card]").first();
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await expect(card.locator("canvas")).toHaveCount(1);
  await page.mouse.move(2, 300);
  await expect(card.locator("canvas")).toHaveCount(0);

  await page.getByRole("link", { name: "All projects", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(card.getByRole("link")).toBeFocused();
  await expect(card.locator("canvas")).toHaveCount(1);
});

test("links above the canvas still work", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "See the work" }).click();
  await expect(page).toHaveURL(/\/projects$/);
});

test("experience cards stack below each other's title bars", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const cards = page.locator("#experience ol > li");
  await cards.last().evaluate((card) => {
    const { top } = card.getBoundingClientRect();
    scrollTo({ top: top + scrollY - 196, behavior: "instant" });
  });
  const tops = await cards.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().top),
  );
  // Every bar is 72 px high, and none is covered by the next card.
  for (let index = 1; index < tops.length; index++)
    expect(tops[index] - tops[index - 1]).toBeGreaterThanOrEqual(71);
});

test("choosing a tool shows its connections", async ({ page }) => {
  await open(page);
  const tool = page.getByRole("button", { name: /^Prisma/ });
  await tool.click();
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  await page.mouse.move(2, 300);
  await expect(page.locator("#tools path.fibre")).toHaveCount(2);
  await expect(page.locator("[data-tool=PostgreSQL]")).toHaveAttribute(
    "data-lit",
    "",
  );
  await tool.click();
  await expect(tool).toHaveAttribute("aria-pressed", "false");
});

test("the footer map runs on every public page", async ({ page }) => {
  for (const path of ["/", "/projects", "/contact"]) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator("canvas")).toHaveAttribute("data-ready", "");
    await expect(
      footer.getByRole("link", { name: "Write to me" }),
    ).toHaveAttribute("href", "/contact");
  }
});

test("home is accessible, also while playing", async ({ page }) => {
  await open(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Play", exact: true }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // Past the fade, or axe would measure half-transparent text.
  await page.waitForTimeout(500);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the cells stand still", async ({ page }) => {
    await open(page);
    const picture = () =>
      network(page).evaluate((canvas) =>
        (canvas as HTMLCanvasElement).toDataURL(),
      );
    const first = await picture();
    await page.waitForTimeout(600);
    expect(await picture()).toBe(first);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("shows a still picture and no dead buttons", async ({ page }) => {
    await page.goto("/");
    await expect(network(page)).toHaveCSS("opacity", "1");
    await expect(network(page)).toHaveCSS("background-image", /neurons\.webp/);
    await expect(
      page.getByRole("button", { name: "Play", exact: true }),
    ).toHaveCount(0);
    for (const name of ["Jawad Jisan", "Experience", "Tools"])
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toHaveCount(1);
    await expect(page.getByText("Building web apps from")).toBeVisible();
  });
});
