type Point = { x: number; y: number };

/**
 * A uniform grid over the screen: every square keeps a list of what is inside.
 *
 * "Which cell is under the cursor?" is asked on every mouse move. Checking all
 * of them is O(n). Here only the squares around the point are opened, and with
 * cells spread evenly each holds one or two, so it is O(1) on average.
 */
export class SpatialGrid<Item extends Point> {
  private readonly squares = new Map<string, Set<Item>>();
  /** Where each item was filed, so moving it doesn't need a search. */
  private readonly filed = new Map<Item, string>();

  constructor(private readonly squareSize: number) {
    if (!(squareSize > 0)) throw new Error("A square needs a size.");
  }

  private column(value: number): number {
    return Math.floor(value / this.squareSize);
  }

  private keyOf({ x, y }: Point): string {
    return `${this.column(x)},${this.column(y)}`;
  }

  /** Files an item, or files it again after it moved. */
  place(item: Item): void {
    const key = this.keyOf(item);
    const before = this.filed.get(item);
    if (before === key) return;
    if (before !== undefined) this.takeOut(item, before);
    let square = this.squares.get(key);
    if (!square) this.squares.set(key, (square = new Set()));
    square.add(item);
    this.filed.set(item, key);
  }

  remove(item: Item): void {
    const key = this.filed.get(item);
    if (key === undefined) return;
    this.takeOut(item, key);
    this.filed.delete(item);
  }

  private takeOut(item: Item, key: string): void {
    const square = this.squares.get(key);
    square?.delete(item);
    if (square?.size === 0) this.squares.delete(key);
  }

  /** Everything within `radius` of a point, in no special order. */
  *within(x: number, y: number, radius: number): Generator<Item> {
    const limit = radius * radius;
    for (
      let row = this.column(y - radius);
      row <= this.column(y + radius);
      row++
    )
      for (
        let column = this.column(x - radius);
        column <= this.column(x + radius);
        column++
      )
        for (const item of this.squares.get(`${column},${row}`) ?? [])
          if ((item.x - x) ** 2 + (item.y - y) ** 2 <= limit) yield item;
  }

  /** The closest item, or undefined when nothing is within `radius`. */
  nearest(x: number, y: number, radius: number): Item | undefined {
    let best: Item | undefined;
    let bestDistance = Infinity;
    for (const item of this.within(x, y, radius)) {
      const distance = (item.x - x) ** 2 + (item.y - y) ** 2;
      if (distance < bestDistance) {
        best = item;
        bestDistance = distance;
      }
    }
    return best;
  }
}
