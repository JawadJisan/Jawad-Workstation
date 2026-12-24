import { SpatialGrid } from "../grid";
import { between, seeded } from "../random";
import type { Point } from "../stage";

export type PhotoCell = Point & { radius: number };
export type PhotoNetwork = {
  cells: PhotoCell[];
  links: [PhotoCell, PhotoCell][];
};

/** One cell at most in every square of this size, in pixels. */
const SPACING = 20;
/** Longest connection. Reaches the neighbouring squares, but not further. */
const LONGEST = SPACING * 1.7;
const LINKS_PER_CELL = 2;
/** Lighter places than this stay empty: the background, the shirt. */
const LIGHTEST = 0.25;

/**
 * The network that shows under the cursor. It grows where the picture is dark,
 * so it has the shape of the person. `darkness` gives 0 for white and 1 for
 * black. The same seed gives the same network.
 *
 * Every cell only looks at the squares around it (SpatialGrid), so this takes
 * O(cells) and not O(cells²).
 */
export function growPhotoCells(
  size: { width: number; height: number },
  darkness: (point: Point) => number,
  seed: number,
): PhotoNetwork {
  const random = seeded(seed);
  const grid = new SpatialGrid<PhotoCell>(LONGEST);
  const cells: PhotoCell[] = [];
  for (let top = 0; top + SPACING <= size.height; top += SPACING)
    for (let left = 0; left + SPACING <= size.width; left += SPACING) {
      // Not in the middle of its square, or the squares would be visible.
      const cell = {
        x: left + between(random, 0.1, 0.9) * SPACING,
        y: top + between(random, 0.1, 0.9) * SPACING,
        radius: between(random, 1.4, 3.2),
      };
      if (darkness(cell) < LIGHTEST) continue;
      cells.push(cell);
      grid.place(cell);
    }

  const order = new Map(cells.map((cell, index) => [cell, index]));
  const links: PhotoNetwork["links"] = [];
  for (const [cell, index] of order) {
    const far = (other: Point) =>
      Math.hypot(other.x - cell.x, other.y - cell.y);
    // Only to cells that come later, so no pair is connected twice.
    const next = [...grid.within(cell.x, cell.y, LONGEST)]
      .filter((other) => order.get(other)! > index)
      .sort((one, two) => far(one) - far(two))
      .slice(0, LINKS_PER_CELL);
    for (const other of next) links.push([cell, other]);
  }
  return { cells, links };
}
