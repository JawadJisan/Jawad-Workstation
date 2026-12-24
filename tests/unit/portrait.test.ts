import { describe, expect, it } from "vitest";

import { growPhotoCells } from "@/components/network/scenes/photo-cells";
import {
  CLOSING,
  REACH,
  TileTrail,
} from "@/components/network/scenes/tile-trail";

const TILE = 48;

describe("TileTrail", () => {
  const trail = () => new TileTrail(480, 480, TILE);
  const all = (tiles: TileTrail) =>
    Array.from({ length: tiles.size }, (_, index) => tiles.at(index));

  it("opens the tiles around the cursor, most in the middle", () => {
    const tiles = trail();
    const cursor = { x: 216, y: 216 };
    tiles.touch(cursor, cursor);
    expect(tiles.under(cursor)).toBe(1);
    const next = tiles.under({ x: 216 + TILE, y: 216 });
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(1);
    expect(tiles.under({ x: 216 + REACH + TILE, y: 216 })).toBe(0);
  });

  it("leaves no holes when the cursor jumps", () => {
    const tiles = trail();
    tiles.touch({ x: 24, y: 216 }, { x: 456, y: 216 });
    for (let x = 24; x < 480; x += TILE)
      expect(tiles.under({ x, y: 216 })).toBe(1);
  });

  it("closes again, and never below zero", () => {
    const tiles = trail();
    const cursor = { x: 216, y: 216 };
    tiles.touch(cursor, cursor);
    tiles.close(CLOSING / 2);
    expect(tiles.under(cursor)).toBeCloseTo(0.5);
    tiles.close(CLOSING);
    expect(all(tiles).every((open) => open === 0)).toBe(true);
  });

  it("stays open under a cursor that rests", () => {
    const tiles = trail();
    const cursor = { x: 216, y: 216 };
    for (let frame = 0; frame < 100; frame++) {
      tiles.close(16);
      tiles.touch(cursor, cursor);
    }
    expect(tiles.under(cursor)).toBe(1);
  });

  it("covers a picture that doesn't end at a full tile", () => {
    const tiles = new TileTrail(100, 50, TILE);
    expect(tiles.size).toBe(3 * 2);
    const corner = { x: 99, y: 49 };
    tiles.touch(corner, corner);
    expect(tiles.under(corner)).toBeGreaterThan(0);
    expect(tiles.under({ x: -1, y: 10 })).toBe(0);
    expect(tiles.under({ x: 10, y: 500 })).toBe(0);
  });
});

describe("growPhotoCells", () => {
  const size = { width: 400, height: 500 };
  /** Black on the left half, white on the right. */
  const half = ({ x }: { x: number }) => (x < 200 ? 1 : 0);

  it("is the same for the same seed", () => {
    expect(growPhotoCells(size, half, 7)).toEqual(
      growPhotoCells(size, half, 7),
    );
  });

  it("only grows where the picture is dark, and inside it", () => {
    const { cells } = growPhotoCells(size, half, 7);
    expect(cells.length).toBeGreaterThan(100);
    for (const { x, y } of cells) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(200);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(size.height);
    }
    expect(growPhotoCells(size, () => 0, 7)).toEqual({ cells: [], links: [] });
  });

  it("connects neighbours, and no pair twice", () => {
    const { cells, links } = growPhotoCells(size, half, 7);
    const index = new Map(cells.map((cell, at) => [cell, at]));
    const pairs = links.map(([one, two]) => {
      expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeLessThan(40);
      return [index.get(one)!, index.get(two)!].sort().join(" ");
    });
    expect(new Set(pairs).size).toBe(pairs.length);
    expect(pairs.length).toBeGreaterThan(cells.length / 2);
  });
});
