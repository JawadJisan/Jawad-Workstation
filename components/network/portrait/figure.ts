import { SpatialGrid } from "../grid";
import { between, type Random, seeded } from "../random";

/** Small cells along one side. Together they draw the picture. */
export const CELLS = 300;
/** Large cells along one side. They are connected by fibres. */
const NODES = 44;
/** Large cells along one side, far behind the figure. */
const FAR_NODES = 9;
const LINKS_PER_NODE = 2;

type Node = { x: number; y: number; chance: number };

/**
 * Where everything is before the photo gives it size and depth. Three numbers
 * per point, ready for the graphics card: across, down (both 0 to 1) and a
 * random number from 0 to 1. Links are pairs of points.
 */
export type Figure = {
  cells: Float32Array;
  nodes: Float32Array;
  links: Float32Array;
  farNodes: Float32Array;
  farLinks: Float32Array;
};

/** The same seed always gives the same figure. O(cells). */
export function growFigure(seed: number): Figure {
  const random = seeded(seed);
  const near = growNet(NODES, random);
  const far = growNet(FAR_NODES, random);
  return {
    cells: evenCells(random),
    nodes: numbers(near.nodes),
    links: numbers(near.links.flat()),
    farNodes: numbers(far.nodes),
    farLinks: numbers(far.links.flat()),
  };
}

/** An even grid, so that the cells can close up into the sharp photo. */
function evenCells(random: Random): Float32Array {
  const cells = new Float32Array(CELLS * CELLS * 3);
  for (let index = 0; index < CELLS * CELLS; index++) {
    cells[index * 3] = ((index % CELLS) + 0.5) / CELLS;
    cells[index * 3 + 1] = (Math.floor(index / CELLS) + 0.5) / CELLS;
    cells[index * 3 + 2] = random();
  }
  return cells;
}

/**
 * One node somewhere in every square of a grid, connected to its nearest
 * neighbours. Each node only looks into the squares around it (SpatialGrid),
 * so this is O(nodes) and not O(nodes²).
 */
export function growNet(
  side: number,
  random: Random,
): { nodes: Node[]; links: [Node, Node][] } {
  const reach = 1.7 / side;
  const grid = new SpatialGrid<Node>(reach);
  const order = new Map<Node, number>();
  for (let index = 0; index < side * side; index++) {
    const node = {
      x: ((index % side) + between(random, 0.1, 0.9)) / side,
      y: (Math.floor(index / side) + between(random, 0.1, 0.9)) / side,
      chance: random(),
    };
    order.set(node, index);
    grid.place(node);
  }
  const links: [Node, Node][] = [];
  for (const [node, index] of order) {
    const far = (other: Node) => Math.hypot(other.x - node.x, other.y - node.y);
    // Only to nodes that come later, so no pair is connected twice.
    const next = [...grid.within(node.x, node.y, reach)]
      .filter((other) => order.get(other)! > index)
      .sort((one, two) => far(one) - far(two))
      .slice(0, LINKS_PER_NODE);
    for (const other of next) links.push([node, other]);
  }
  return { nodes: [...order.keys()], links };
}

const numbers = (nodes: readonly Node[]) =>
  new Float32Array(nodes.flatMap(({ x, y, chance }) => [x, y, chance]));
