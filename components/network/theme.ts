/** Reads a color from the CSS variables, so canvases use the same tokens as the page. */
export function themeColor(name: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${name}`)
    .trim();
}
