/** 0 is far away (small and blurred), 2 is close to the viewer. */
export type Depth = 0 | 1 | 2;

export type Cell = {
  readonly id: number;
  /** Where the cell is now, in CSS pixels. */
  x: number;
  y: number;
  /** Where it rests. A drag moves this point, and the cell follows. */
  homeX: number;
  homeY: number;
  velocityX: number;
  velocityY: number;
  readonly depth: Depth;
  /** Decides the shape of its fibres. */
  readonly seed: number;
  /** Added by a visitor, not part of the first layout. */
  readonly grown: boolean;
};

/**
 * A directed graph stored as adjacency lists: for each cell, the cells it sends
 * to and the cells it hears from.
 *
 * Memory is O(cells + connections). Finding the neighbours of a cell is O(1),
 * and walking all of them is O(number of neighbours), which is what a spreading
 * signal does all the time. A matrix would need cells² entries, most of them empty.
 */
export class NeuronGraph {
  private readonly byId = new Map<number, Cell>();
  private readonly outgoing = new Map<number, Set<number>>();
  /** The same connections backwards, so removing a cell doesn't scan the graph. */
  private readonly incoming = new Map<number, Set<number>>();
  private nextId = 0;

  get size(): number {
    return this.byId.size;
  }

  add(
    place: Pick<Cell, "x" | "y" | "depth" | "seed"> & { grown?: boolean },
  ): Cell {
    const cell: Cell = {
      id: this.nextId++,
      x: place.x,
      y: place.y,
      homeX: place.x,
      homeY: place.y,
      velocityX: 0,
      velocityY: 0,
      depth: place.depth,
      seed: place.seed,
      grown: place.grown ?? false,
    };
    this.byId.set(cell.id, cell);
    this.outgoing.set(cell.id, new Set());
    this.incoming.set(cell.id, new Set());
    return cell;
  }

  get(id: number): Cell | undefined {
    return this.byId.get(id);
  }

  /** In the order they were added. */
  cells(): IterableIterator<Cell> {
    return this.byId.values();
  }

  /** False when the connection makes no sense or already exists. */
  connect(from: number, to: number): boolean {
    const targets = this.outgoing.get(from);
    const sources = this.incoming.get(to);
    if (from === to || !targets || !sources || targets.has(to)) return false;
    targets.add(to);
    sources.add(from);
    return true;
  }

  isConnected(from: number, to: number): boolean {
    return this.outgoing.get(from)?.has(to) ?? false;
  }

  /** The cells that receive a signal when this one fires. */
  targets(id: number): ReadonlySet<number> {
    return this.outgoing.get(id) ?? NOBODY;
  }

  /** The cells this one listens to. */
  sources(id: number): ReadonlySet<number> {
    return this.incoming.get(id) ?? NOBODY;
  }

  /** Takes the cell and its connections away: O(its own connections). */
  remove(id: number): boolean {
    if (!this.byId.delete(id)) return false;
    for (const target of this.targets(id))
      this.incoming.get(target)?.delete(id);
    for (const source of this.sources(id))
      this.outgoing.get(source)?.delete(id);
    this.outgoing.delete(id);
    this.incoming.delete(id);
    return true;
  }

  *connections(): Generator<readonly [from: Cell, to: Cell]> {
    for (const [id, targets] of this.outgoing) {
      const from = this.byId.get(id)!;
      for (const target of targets) yield [from, this.byId.get(target)!];
    }
  }
}

const NOBODY: ReadonlySet<number> = new Set();
