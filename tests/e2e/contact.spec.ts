import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";

// One after another: the rate limit counts messages per visitor.
test.describe.configure({ mode: "serial" });

/** Each test is a different visitor, so reruns don't hit the rate limit. */
const newVisitor = () => ({
  "x-forwarded-for": `test-${crypto.randomUUID()}`,
});

async function fillIn(page: Page, name = "Ada") {
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByRole("radio", { name: "Teaching" }).check();
  await page
    .getByLabel("Message", { exact: true })
    .fill("Hello Jawad, this is a test.");
}

const send = (page: Page) =>
  page.getByRole("button", { name: "Send message" }).click();

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });

    test("sends a message", async ({ page }) => {
      await page.setExtraHTTPHeaders(newVisitor());
      await page.goto("/contact");
      await fillIn(page);
      await send(page);
      await expect(page.getByText("Message received")).toBeVisible();
      await expect(page.getByLabel("Message", { exact: true })).toHaveValue("");
    });

    test("keeps what was typed when a field is wrong", async ({ page }) => {
      await page.setExtraHTTPHeaders(newVisitor());
      await page.goto("/contact");
      await fillIn(page, "   ");
      await send(page);

      const name = page.getByLabel("Name", { exact: true });
      await expect(name).toHaveAccessibleDescription("Enter your name.");
      if (javaScriptEnabled) await expect(name).toBeFocused();
      await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
        "Hello Jawad, this is a test.",
      );
      await expect(page.getByRole("radio", { name: "Teaching" })).toBeChecked();
    });
  });
}

test("stops a visitor after three messages", async ({ page }) => {
  await page.setExtraHTTPHeaders(newVisitor());
  for (let sent = 0; sent < 3; sent += 1) {
    await page.goto("/contact");
    await fillIn(page);
    await send(page);
    await expect(page.getByText("Message received")).toBeVisible();
  }
  await page.goto("/contact");
  await fillIn(page);
  await send(page);
  await expect(page.getByText("Too many messages")).toBeVisible();
});

test("is accessible, also with errors showing", async ({ page }) => {
  await page.setExtraHTTPHeaders(newVisitor());
  await page.goto("/contact");
  await fillIn(page, "   ");
  await send(page);
  await expect(page.getByText("Enter your name.")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
