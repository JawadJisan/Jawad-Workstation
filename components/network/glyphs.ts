/** Letters as rows of a 5 by 7 grid. A "#" is a cell. */
export const glyphs = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
} as const;

export type Letter = keyof typeof glyphs;
type Spot = { x: number; y: number };

/**
 * Turns a letter into cells and connections: neighbours in the grid are
 * connected, and a diagonal only counts where there is no way around the corner.
 */
export function letterNetwork(letter: Letter) {
  const rows = glyphs[letter];
  const has = (x: number, y: number) => rows[y]?.[x] === "#";
  const cells: Spot[] = [];
  const links: [Spot, Spot][] = [];
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < rows[y].length; x++) {
      if (!has(x, y)) continue;
      cells.push({ x, y });
      if (has(x + 1, y))
        links.push([
          { x, y },
          { x: x + 1, y },
        ]);
      if (has(x, y + 1))
        links.push([
          { x, y },
          { x, y: y + 1 },
        ]);
      for (const side of [-1, 1])
        if (has(x + side, y + 1) && !has(x + side, y) && !has(x, y + 1))
          links.push([
            { x, y },
            { x: x + side, y: y + 1 },
          ]);
    }
  return { cells, links };
}
