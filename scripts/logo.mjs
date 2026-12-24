/**
 * Draws the logo and writes every file that shows it: `pnpm logo`.
 *
 * The shapes are in logo/name.mjs, the colors come from app/globals.css. The
 * pictures are rendered with the Chromium of Playwright, so run
 * `pnpm exec playwright install chromium` first on a new computer.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { chromium } from "@playwright/test";
import { format } from "prettier";

import { largeMark, signature, smallMark } from "./logo/name.mjs";

const css = readFileSync("app/globals.css", "utf8");
const token = (name) => {
  const value = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`))?.[1];
  if (!value) throw new Error(`No --color-${name} in app/globals.css`);
  return value;
};
const ground = token("surface-lowest");
const inks = {
  green: token("signal"),
  dark: token("on-signal"),
  white: "white",
  black: "black",
};

const browser = await chromium.launch();
const page = await browser.newPage();

/** The place that paths take up: x, y, width, height. */
async function sizeOf(paths) {
  await page.setContent(
    `<svg><g>${paths.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`,
  );
  const box = await page.locator("g").evaluate((group) => {
    const { x, y, width, height } = group.getBBox();
    return [x, y, width, height];
  });
  return box.map(Math.round);
}

const grown = ([x, y, width, height], by) => [
  x - by,
  y - by,
  width + 2 * by,
  height + 2 * by,
];

/** A square around a shape. `fills` is the part of its side that the shape takes. */
function square([x, y, width, height], fills) {
  const side = Math.round(Math.max(width, height) / fills);
  return [
    Math.round(x - (side - width) / 2),
    Math.round(y - (side - height) / 2),
    side,
    side,
  ];
}

const svg = (box, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}">${content}</svg>\n`;
const shapes = (paths, ink) =>
  `<g fill="${ink}">${paths.map((d) => `<path d="${d}"/>`).join("")}</g>`;

/** The mark on the dark ground. `corner` is the part of the side that is round. */
function tile(mark, box, corner) {
  const [x, y, side] = box;
  const round = corner ? ` rx="${Math.round(side * corner)}"` : "";
  return svg(
    box,
    `<rect x="${x}" y="${y}" width="${side}" height="${side}"${round} fill="${ground}"/>` +
      shapes([mark], inks.green),
  );
}

async function png(source, width, height = width) {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${width}px;height:${height}px}</style>${source}`,
  );
  return page.screenshot({ omitBackground: true });
}

/** An .ico file is a list of pictures, and since Windows Vista they may be PNGs. */
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ side, data }, index) => {
    const at = 6 + 16 * index;
    head.writeUInt8(side, at);
    head.writeUInt8(side, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map(({ data }) => data)]);
}

const nameParts = Object.values(signature);
const nameBox = grown(await sizeOf(nameParts), 10);
const largeBox = await sizeOf([largeMark]);
const smallBox = await sizeOf([smallMark]);

// Browser tabs get the simple J, everything larger the one with the loop.
const tab = tile(smallMark, square(smallBox, 0.84), 0.22);
writeFileSync("app/icon.svg", tab);
const sizes = [];
for (const side of [16, 32, 48])
  sizes.push({ side, data: await png(tab, side) });
writeFileSync("app/favicon.ico", ico(sizes));

mkdirSync("public/brand", { recursive: true });
// Phones and social sites cut the corners themselves, some of them to a circle.
const full = tile(largeMark, square(largeBox, 0.62), 0);
const app = tile(largeMark, square(largeBox, 0.72), 0.22);
writeFileSync("app/apple-icon.png", await png(full, 180));
writeFileSync("public/brand/icon-192.png", await png(app, 192));
writeFileSync("public/brand/icon-512.png", await png(app, 512));
writeFileSync(
  "public/brand/icon-maskable-512.png",
  await png(tile(largeMark, square(largeBox, 0.56), 0), 512),
);
writeFileSync("public/brand/profile-1024.png", await png(full, 1024));

/** The J and the name side by side, the J a little higher than the name. */
function logoLine(ink) {
  const [x, y, width, height] = nameBox;
  const scale = (height * 1.05) / largeBox[3];
  const gap = Math.round(height * 0.45);
  const across = Math.round(largeBox[2] * scale);
  const down = Math.round(height * 0.025);
  const place = `translate(${x - gap - across} ${y - down}) scale(${scale.toFixed(3)}) translate(${-largeBox[0]} ${-largeBox[1]})`;
  return svg(
    [x - gap - across, y - down, width + gap + across, height + 2 * down],
    `<g transform="${place}">${shapes([largeMark], ink)}</g>${shapes(nameParts, ink)}`,
  );
}

for (const [color, ink] of Object.entries(inks)) {
  const name = svg(nameBox, shapes(nameParts, ink));
  writeFileSync(`public/brand/signature-${color}.svg`, name);
  writeFileSync(
    `public/brand/mark-${color}.svg`,
    svg(grown(largeBox, 10), shapes([largeMark], ink)),
  );
  writeFileSync(`public/brand/logo-${color}.svg`, logoLine(ink));
  // Mail programs and documents often can't show an SVG.
  const height = Math.round((1600 * nameBox[3]) / nameBox[2]);
  writeFileSync(
    `public/brand/signature-${color}.png`,
    await png(name, 1600, height),
  );
}
await browser.close();

writeFileSync(
  "components/ui/logo-paths.ts",
  await format(
    `/** Written by scripts/logo.mjs. Change the shapes there and run \`pnpm logo\`. */
export const signaturePaths = ${JSON.stringify({ box: nameBox.join(" "), ...signature })} as const;
export const markPath = ${JSON.stringify({ box: grown(smallBox, 10).join(" "), shape: smallMark })} as const;
`,
    { parser: "typescript" },
  ),
);
