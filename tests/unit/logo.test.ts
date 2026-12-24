import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import manifest from "@/app/manifest";
import { markPath, signaturePaths } from "@/components/ui/logo-paths";
import { themeColors } from "@/lib/utils/theme-colors";

const color = themeColors();
const inks = {
  green: color("signal"),
  dark: color("on-signal"),
  white: "white",
  black: "black",
};
const read = (file: string) => readFileSync(file, "utf8");

/** Width and height are in the header of every PNG. */
function sizeOf(file: string) {
  const data = readFileSync(file);
  return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

describe("the logo files", () => {
  it.each(Object.entries(inks))("has every version in %s", (name, ink) => {
    for (const kind of ["signature", "mark", "logo"])
      expect(read(`public/brand/${kind}-${name}.svg`)).toContain(
        `fill="${ink}"`,
      );
    expect(existsSync(`public/brand/signature-${name}.png`)).toBe(true);
  });

  it("draws the tab icon in the colors of the theme", () => {
    const icon = read("app/icon.svg");
    expect(icon).toContain(`fill="${color("surface-lowest")}"`);
    expect(icon).toContain(`fill="${color("signal")}"`);
  });

  it("shows the same shapes on the site as in the files", () => {
    const { fibre, letters, cells, end } = signaturePaths;
    const file = read("public/brand/signature-green.svg");
    for (const shape of [fibre, letters, cells, end])
      expect(file).toContain(shape);
    expect(read("app/icon.svg")).toContain(markPath.shape);
  });

  // It is part of every page, so it has to stay light.
  it("keeps the signature small", () => {
    expect(JSON.stringify(signaturePaths).length).toBeLessThan(4500);
  });

  it("has 16, 32 and 48 pixels in the favicon", () => {
    const icon = readFileSync("app/favicon.ico");
    const count = icon.readUInt16LE(4);
    const sides = Array.from({ length: count }, (_, i) => icon[6 + 16 * i]);
    expect(sides).toEqual([16, 32, 48]);
  });

  it("has every icon of the manifest in its size", () => {
    const { icons = [] } = manifest();
    expect(icons).toHaveLength(3);
    for (const { src, sizes } of icons)
      expect(sizeOf(`public${src}`).join("x")).toBe(sizes);
    expect(sizeOf("app/apple-icon.png")).toEqual([180, 180]);
  });
});
