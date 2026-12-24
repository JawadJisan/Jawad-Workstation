import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * The colors of the theme, for files that can't read CSS variables: the share
 * images and the manifest. Read synchronously, so they are made during the build.
 */
export function themeColors() {
  const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
  return (name: string) => {
    const value = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`))?.[1];
    if (!value) throw new Error(`No --color-${name} in app/globals.css`);
    return value;
  };
}
