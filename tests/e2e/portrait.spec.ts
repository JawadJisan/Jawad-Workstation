import { expect, type Page, test } from "@playwright/test";

/** Opens the section with the photo in the middle of the screen. */
async function openPortrait(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const photo = page.locator("#jawad img");
  await photo.evaluate((image) => {
    const { top } = image.getBoundingClientRect();
    scrollTo({ top: top + scrollY - 40, behavior: "instant" });
  });
  const canvas = page.locator("#jawad canvas");
  await expect(canvas).toHaveAttribute("data-ready", "");
  await expect
    .poll(() =>
      photo.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  return { photo, canvas };
}

const picture = (page: Page) =>
  page
    .locator("#jawad canvas")
    .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());

test("the photo has a description, and stands still with reduced motion", async ({
  page,
}) => {
  const { photo, canvas } = await openPortrait(page);
  await expect(photo).toHaveAttribute("alt", /Jawad Jisan/);
  // The canvas really shows something: the suit in the lower middle is solid.
  await expect
    .poll(() =>
      canvas.evaluate((element) => {
        const { width, height } = element as HTMLCanvasElement;
        const context = (element as HTMLCanvasElement).getContext("2d")!;
        return context.getImageData(width / 2, height * 0.8, 1, 1).data[3];
      }),
    )
    .toBe(255);

  const before = await picture(page);
  await canvas.hover({ force: true });
  await page.waitForTimeout(300);
  expect(await picture(page)).toBe(before);
});

test("the cursor opens the photo, and it closes again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { canvas } = await openPortrait(page);
  const box = (await canvas.boundingBox())!;

  /** Waits until two looks in a row are the same. */
  async function atRest() {
    let last = "";
    await expect
      .poll(async () => {
        const now = await picture(page);
        const same = now === last;
        last = now;
        return same;
      })
      .toBe(true);
    return last;
  }

  // Next to the page there is no cursor in the section: nothing is open.
  await page.mouse.move(1400, 300);
  const closed = await atRest();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => picture(page)).not.toBe(closed);
  await page.mouse.move(1400, 300);
  await expect.poll(() => picture(page)).toBe(closed);
});
