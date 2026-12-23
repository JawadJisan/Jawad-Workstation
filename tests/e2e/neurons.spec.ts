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
  const play = page.getByRole("button", { name: "Play" }).first();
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

test("links above the canvas still work", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "See the work" }).click();
  await expect(page).toHaveURL(/\/projects$/);
});

test("home is accessible, also while playing", async ({ page }) => {
  await open(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Play" }).first().click();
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
    await expect(page.getByRole("button", { name: "Play" })).toHaveCount(0);
  });
});
