import { type Cell, type Depth, NeuronGraph } from "./graph";
import { between, type Random, seeded } from "./random";

export type Size = { width: number; height: number };

/** Connections longer than this look like string, not like nerve fibres. */
const LONGEST = 420;
const TARGETS_PER_CELL = 2;

/** Where text sits, and how much of the width the page uses. */
export type Page = {
  /** Usable width. The console covers the rest, except while playing. */
  width: number;
  /** Boxes that should stay readable, for example the headline. */
  text: readonly { left: number; top: number; right: number; bottom: number }[];
};

/** Fibres reach this far into a box from a cell outside it. */
const MARGIN = 70;

/**
 * How welcome a cell is at a place, from 0 to 1. Never on the headline, seldom
 * behind the console, and otherwise more to the right and towards the bottom.
 */
function welcome(x: number, y: number, size: Size, page: Page): number {
  const onText = page.text.some(
    ({ left, top, right, bottom }) =>
      x > left - MARGIN &&
      x < right + MARGIN &&
      y > top - MARGIN &&
      y < bottom + MARGIN,
  );
  if (onText) return 0;
  if (x > page.width) return 0.3;
  const across = x / page.width;
  const down = y / size.height;
  return Math.min(1, 0.3 + across * 0.55 + down * down * 0.4);
}

/** Fills the screen with cells and connects them. The same seed gives the same network. */
export function seedNetwork(
  size: Size,
  count: number,
  seed: number,
  page: Page = { width: size.width, text: [] },
): NeuronGraph {
  const graph = new NeuronGraph();
  const random = seeded(seed);
  for (let index = 0; index < count; index++) {
    const { x, y } = freePlace(graph, size, page, random);
    // Most are in the middle or far away, a few are close.
    const roll = random();
    const depth: Depth = roll < 0.42 ? 0 : roll < 0.86 ? 1 : 2;
    graph.add({ x, y, depth, seed: Math.floor(random() * 2 ** 31) });
  }
  for (const cell of graph.cells()) connectNearby(graph, cell);
  return graph;
}

/**
 * Best of 14 random places: the one farthest from all other cells, weighed by
 * how welcome a cell is there. Spreads them evenly without looking like a grid.
 */
function freePlace(graph: NeuronGraph, size: Size, page: Page, random: Random) {
  let best = { x: 0, y: 0 };
  let bestScore = -1;
  for (let attempt = 0; attempt < 14; attempt++) {
    const x = between(random, -0.03, 1.03) * size.width;
    const y = between(random, -0.03, 1.03) * size.height;
    let gap = Math.hypot(size.width, size.height);
    for (const cell of graph.cells())
      gap = Math.min(gap, Math.hypot(cell.x - x, cell.y - y));
    const score = gap * welcome(x, y, size, page);
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }
  return best;
}

/**
 * Connects a cell to its nearest neighbours. Those further right count as
 * closer, so signals mostly travel in one direction, as in a layered network.
 */
export function connectNearby(graph: NeuronGraph, cell: Cell): void {
  const near = [...graph.cells()]
    .filter((other) => other !== cell && !graph.isConnected(other.id, cell.id))
    .map((other) => {
      const distance = Math.hypot(other.x - cell.x, other.y - cell.y);
      const forward = other.x > cell.x ? 0.75 : 1;
      return { other, distance, cost: distance * forward };
    })
    .filter(({ distance }) => distance < LONGEST)
    .sort((a, b) => a.cost - b.cost);
  for (const { other } of near.slice(0, TARGETS_PER_CELL))
    graph.connect(cell.id, other.id);

  // A new cell also has to hear something, or it only ever talks.
  if (cell.grown) {
    const speaker = near[TARGETS_PER_CELL] ?? near[0];
    if (speaker && !graph.isConnected(cell.id, speaker.other.id))
      graph.connect(speaker.other.id, cell.id);
  }
}
