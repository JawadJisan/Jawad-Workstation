/**
 * Makes public/neurons.webp, the background for visitors without JavaScript.
 * The picture comes from our own neuron engine in its "still" mode.
 *
 *   pnpm dev                          (in another terminal)
 *   node scripts/neurons-still.mjs
 */
import { writeFile } from "node:fs/promises";

import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "http://localhost:3000/";

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1600, height: 1000 },
  reducedMotion: "reduce",
});
await page.goto(url, { waitUntil: "load", timeout: 120_000 });
await page.waitForSelector("canvas[data-ready]");
const picture = await page
  .locator("canvas")
  .first()
  .evaluate((canvas) => canvas.toDataURL("image/webp", 0.45));
await browser.close();

const bytes = Buffer.from(picture.split(",")[1], "base64");
await writeFile("public/neurons.webp", bytes);
console.log(`public/neurons.webp, ${Math.round(bytes.length / 1024)} KB`);
