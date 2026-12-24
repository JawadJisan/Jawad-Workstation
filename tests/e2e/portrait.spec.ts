import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** Opens the page with the figure on the screen. */
async function openFigure(page: Page) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.locator("#jawad img").evaluate((image) => {
    const { top } = image.getBoundingClientRect();
    scrollTo({ top: top + scrollY - 40, behavior: "instant" });
  });
  return page.locator("#jawad canvas");
}

test("the buttons change the photo and its description", async ({ page }) => {
  const canvas = await openFigure(page);
  const photo = page.locator("#jawad img");
  const buttons = page.getByRole("group", { name: "Change the portrait" });
  await expect(photo).toHaveAttribute("alt", /looking into the camera/);

  const smile = buttons.getByRole("button", { name: "Smile" });
  await smile.click();
  await expect(smile).toHaveAttribute("aria-pressed", "true");
  await expect(photo).toHaveAttribute("alt", /smiling/);
  await expect(photo).toHaveAttribute("src", "/portrait/smile.webp");
  // With reduced motion there is only the picture: the figure never starts.
  await expect(photo).toBeVisible();
  await expect(canvas).not.toHaveAttribute("data-ready");

  const { violations } = await new AxeBuilder({ page })
    .include("#jawad")
    .analyze();
  expect(violations).toEqual([]);
});

test("the figure follows the cursor and changes its look", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const canvas = await openFigure(page);
  await expect(canvas).toHaveAttribute("data-ready", "");
  await expect(canvas).toHaveAttribute("data-look", "straight");
  await expect(canvas).toHaveAttribute("data-shows", "photo");

  const box = (await canvas.boundingBox())!;
  /** Moves the cursor a little around a place until the check passes. */
  const moveUntil = async (x: number, y: number, check: () => Promise<void>) =>
    expect(async () => {
      const shake = Math.random() * 4;
      await page.mouse.move(
        box.x + box.width * x + shake,
        box.y + box.height * y,
      );
      await check();
    }).toPass({ timeout: 30_000 });
  const turn = async () => Number(await canvas.getAttribute("data-turn"));

  await moveUntil(0.1, 0.25, async () =>
    expect(await turn()).toBeLessThan(-0.2),
  );
  await expect(canvas).toHaveAttribute("data-shows", "cells");
  await moveUntil(0.9, 0.25, async () =>
    expect(await turn()).toBeGreaterThan(0.2),
  );
  await moveUntil(0.5, 0.36, async () =>
    expect(await canvas.getAttribute("data-look")).toBe("sunglasses"),
  );
  await moveUntil(0.5, 0.47, async () =>
    expect(await canvas.getAttribute("data-look")).toBe("smile"),
  );
  // Outside the section it goes back to the photo that was chosen.
  await page.mouse.move(1270, 300);
  await expect(canvas).toHaveAttribute("data-look", "straight", {
    timeout: 30_000,
  });
  await expect(canvas).toHaveAttribute("data-shows", "photo", {
    timeout: 30_000,
  });
});
