import type { Point } from "../stage";

/** How far around the cursor tiles open, in pixels. */
export const REACH = 130;
/** How long a tile that was fully open takes to close, in milliseconds. */
export const CLOSING = 700;

/**
 * Remembers where the cursor was. The picture is cut into square tiles, and
 * every tile has a number from 0 (closed) to 1 (open). The cursor opens the
 * tiles around it, and time closes them again, so a moving cursor leaves a trail.
 *
 * One number per tile in a flat array: tile (column, row) is at
 * row * columns + column. Closing walks over all tiles, O(tiles), a few hundred.
 */
export class TileTrail {
  readonly columns: number;
  private readonly rows: number;
  private readonly open: Float32Array;

  constructor(
    width: number,
    height: number,
    private readonly tile: number,
  ) {
    this.columns = Math.ceil(width / tile);
    this.rows = Math.ceil(height / tile);
    this.open = new Float32Array(this.columns * this.rows);
  }

  get size(): number {
    return this.open.length;
  }

  /** How open a tile is, from 0 to 1. */
  at(index: number): number {
    return this.open[index];
  }

  /** How open the tile under a point is. Outside the picture nothing opens. */
  under({ x, y }: Point): number {
    const column = Math.floor(x / this.tile);
    const row = Math.floor(y / this.tile);
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows)
      return 0;
    return this.open[row * this.columns + column];
  }

  /**
   * Opens the tiles along the way from one point to the next. A fast cursor
   * jumps far between two frames, so the distance to the line counts, not the
   * distance to its end. Otherwise the trail would have holes.
   */
  touch(from: Point, to: Point): void {
    for (let index = 0; index < this.open.length; index++) {
      const middle = {
        x: ((index % this.columns) + 0.5) * this.tile,
        y: (Math.floor(index / this.columns) + 0.5) * this.tile,
      };
      const near = 1 - distanceToLine(middle, from, to) / REACH;
      if (near > this.open[index]) this.open[index] = near;
    }
  }

  /** Lets time pass. */
  close(elapsed: number): void {
    for (let index = 0; index < this.open.length; index++)
      this.open[index] = Math.max(0, this.open[index] - elapsed / CLOSING);
  }
}

/** From a point to the closest place on the line between two others. */
function distanceToLine(point: Point, from: Point, to: Point): number {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const length = x * x + y * y;
  // How far along the line the closest place is: 0 at the start, 1 at the end.
  const along = length
    ? ((point.x - from.x) * x + (point.y - from.y) * y) / length
    : 0;
  const part = Math.min(1, Math.max(0, along));
  return Math.hypot(from.x + x * part - point.x, from.y + y * part - point.y);
}
