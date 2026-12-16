import { describe, expect, it } from "vitest";

import { axisTicks } from "@/lib/utils/chart";

describe("axisTicks", () => {
  it("rounds up to a readable top value", () => {
    expect(axisTicks(1.51)).toEqual([0, 0.5, 1, 1.5, 2]);
    expect(axisTicks(0.042)).toEqual([0, 0.02, 0.04, 0.06, 0.08]);
    expect(axisTicks(90)).toEqual([0, 25, 50, 75, 100]);
  });

  it("keeps an exact top value", () => {
    expect(axisTicks(2)).toEqual([0, 0.5, 1, 1.5, 2]);
  });

  it("still returns an axis when there is no data", () => {
    expect(axisTicks(0)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });
});
