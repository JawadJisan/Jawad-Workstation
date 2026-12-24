import { between, seeded } from "./random";

export type Traveller = {
  /** Direction from the middle of the screen, and how far out. */
  readonly angle: number;
  readonly radius: number;
  /** Distance to the viewer: 1 is the back, NEAR is right in front. */
  z: number;
  readonly look: number;
};

export const NEAR = 0.07;
/** Cells in one turn of the spiral. */
export const TURN = 7;
/** Connections longer than this would run through the whole tunnel. */
const LONGEST = 0.3;

/**
 * An endless flight through a tunnel with a fixed number of cells. They sit on a
 * spiral and all move towards the viewer. A cell that passes the viewer starts
 * again at the back, as in a circular buffer, so nothing is ever created or
 * thrown away while flying.
 */
export class FlightPath {
  readonly cells: Traveller[];

  constructor(turns: number, looks: number) {
    const random = seeded(90210);
    const count = turns * TURN;
    this.cells = Array.from({ length: count }, (_, index) => ({
      angle: ((index + between(random, -0.3, 0.3)) / TURN) * Math.PI * 2,
      // The middle stays free, because the headline is there.
      radius: between(random, 0.5, 1),
      z: NEAR + ((index + 0.5) / count) * (1 - NEAR),
      look: Math.floor(random() * looks),
    }));
  }

  step(distance: number) {
    for (const cell of this.cells) {
      cell.z -= distance;
      if (cell.z <= NEAR) cell.z += 1 - NEAR;
    }
  }

  /** Invisible at both ends, so nobody sees a cell appear or jump back. */
  static opacity(z: number): number {
    const fromBack = Math.min(1, (1 - z) / 0.35);
    const toFront = Math.min(1, (z - NEAR) / 0.13);
    return Math.max(0, Math.min(fromBack, toFront));
  }

  /** The wall of the tunnel: along the spiral, and to the same place one turn on. */
  *links(): Generator<readonly [Traveller, Traveller]> {
    const { cells } = this;
    for (let index = 0; index < cells.length; index++)
      for (const step of [1, TURN]) {
        const other = cells[(index + step) % cells.length];
        if (Math.abs(cells[index].z - other.z) < LONGEST)
          yield [cells[index], other];
      }
  }
}
