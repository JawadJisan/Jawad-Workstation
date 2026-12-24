import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  CELLS,
  growFigure,
  growNet,
} from "@/components/network/portrait/figure";
import {
  DWELL,
  LINGER,
  MOST_PITCH,
  MOST_YAW,
  Pose,
  REST,
} from "@/components/network/portrait/pose";
import { seeded } from "@/components/network/random";
import { looks } from "@/content/portrait";

const FRAME = 16;
const EYES = { x: 0.45, y: 0.36 };
const MOUTH = { x: 0.5, y: 0.47 };
const LEFT = { x: 0.05, y: 0.4 };

/** Lets time pass with a hand that is never quite still. */
function hold(pose: Pose, at: { x: number; y: number }, time: number) {
  for (let passed = 0; passed < time; passed += FRAME)
    pose.update(FRAME, { x: at.x + (passed % (2 * FRAME)) * 1e-5, y: at.y });
}

/** Lets time pass with a cursor that rests, or without one. */
function wait(pose: Pose, at: { x: number; y: number } | null, time: number) {
  for (let passed = 0; passed < time; passed += FRAME) pose.update(FRAME, at);
}

describe("Pose", () => {
  it("starts as the photo and opens when the cursor comes", () => {
    const pose = new Pose();
    wait(pose, null, 500);
    expect(pose.solid).toBe(1);
    hold(pose, LEFT, 1000);
    expect(pose.solid).toBe(0);
  });

  it("turns towards the cursor, but never too far", () => {
    const pose = new Pose();
    hold(pose, { x: -5, y: -5 }, 3000);
    expect(pose.yaw).toBeCloseTo(-MOST_YAW, 2);
    expect(pose.pitch).toBeCloseTo(MOST_PITCH, 2);
    expect(pose.gaze.x).toBeCloseTo(-1, 2);
    hold(pose, { x: 5, y: 5 }, 3000);
    expect(pose.yaw).toBeCloseTo(MOST_YAW, 2);
    expect(pose.pitch).toBeCloseTo(-MOST_PITCH, 2);
  });

  it("looks with the eyes before the head follows", () => {
    const pose = new Pose();
    hold(pose, { x: 5, y: 0.4 }, 100);
    expect(pose.gaze.x).toBeGreaterThan(pose.yaw / MOST_YAW);
  });

  it("is never the photo while the head is turned", () => {
    const pose = new Pose();
    hold(pose, LEFT, 2000);
    for (let passed = 0; passed < REST + 4000; passed += FRAME) {
      pose.update(FRAME, LEFT);
      if (Math.abs(pose.yaw) > 0.04) expect(pose.solid).toBeLessThan(0.05);
    }
    expect(pose.solid).toBe(1);
    expect(pose.yaw).toBeCloseTo(0, 2);
  });

  it("goes the same way at 60 and at 144 pictures a second", () => {
    const [slow, fast] = [new Pose(), new Pose()];
    for (let step = 0; step < 12; step++) slow.update(1000 / 60, LEFT);
    for (let step = 0; step < 29; step++) fast.update(1000 / 145, LEFT);
    expect(slow.yaw).toBeCloseTo(fast.yaw, 2);
  });

  it("changes the look on the eyes and the mouth, and goes back", () => {
    const pose = new Pose();
    hold(pose, EYES, DWELL * 2);
    expect(pose.look("straight")).toBe("sunglasses");
    hold(pose, MOUTH, DWELL * 2);
    expect(pose.look("straight")).toBe("smile");
    hold(pose, LEFT, LINGER / 2);
    expect(pose.look("straight")).toBe("smile");
    hold(pose, LEFT, LINGER);
    expect(pose.look("relaxed")).toBe("relaxed");
  });

  it("doesn't flicker when the cursor only crosses the face", () => {
    const pose = new Pose();
    for (let round = 0; round < 10; round++) {
      hold(pose, EYES, DWELL / 2);
      expect(pose.look("straight")).toBe("straight");
      hold(pose, MOUTH, DWELL / 2);
      expect(pose.look("straight")).toBe("straight");
    }
  });
});

describe("growFigure", () => {
  it("is the same for the same seed", () => {
    expect(growFigure(3)).toEqual(growFigure(3));
  });

  it("covers the picture evenly, and stays inside it", () => {
    const { cells, nodes, links } = growFigure(3);
    expect(cells.length).toBe(CELLS * CELLS * 3);
    expect([cells[0], cells[1]]).toEqual([
      Math.fround(0.5 / CELLS),
      Math.fround(0.5 / CELLS),
    ]);
    for (const points of [cells, nodes, links])
      expect(points.every((value) => value >= 0 && value <= 1)).toBe(true);
  });
});

describe("growNet", () => {
  it("connects neighbours, and no pair twice", () => {
    const { nodes, links } = growNet(20, seeded(5));
    expect(nodes).toHaveLength(400);
    const index = new Map(nodes.map((node, at) => [node, at]));
    const pairs = links.map(([one, two]) => {
      expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeLessThan(0.1);
      return [index.get(one)!, index.get(two)!].sort().join(" ");
    });
    expect(new Set(pairs).size).toBe(pairs.length);
    expect(pairs.length).toBeGreaterThan(nodes.length);
  });
});

describe("looks", () => {
  it("has the pictures of every look, and those the cursor asks for", () => {
    for (const { photo, relief } of looks) {
      expect(existsSync(`public${photo}`)).toBe(true);
      expect(existsSync(`public${relief}`)).toBe(true);
    }
    const ids = looks.map(({ id }) => id);
    expect(ids).toEqual(expect.arrayContaining(["smile", "sunglasses"]));
  });
});
