import { expect, test } from "@playwright/test";

// Smoke test: the home page is served and renders a document.
test("home page loads", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("body")).toBeVisible();
});
