import { between, type Random, seeded } from "./random";

/** A short piece of fibre. Lengths are fractions of the cell's full reach. */
export type Segment = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  /** Distance from the body along the fibre, from 0 to about 1. */
  along: number;
};

export type Arbor = {
  segments: Segment[];
  /** Corners of the cell body, drawn as one smooth closed curve. */
  body: { x: number; y: number }[];
};

/** Size of the cell body as a fraction of the full reach. */
const BODY = 0.13;
const STEP = 0.045;

/**
 * Grows the branching fibres (dendrites) of one cell. Each fibre walks away from
 * the body in small steps, wanders a little, gets thinner, and now and then
 * splits in two. The seed decides every turn, so a cell always looks the same.
 */
export function growArbor(seed: number): Arbor {
  const random = seeded(seed);
  const segments: Segment[] = [];
  const count = Math.round(between(random, 5, 8));
  const turn = random() * Math.PI * 2;
  const roots: number[] = [];

  for (let index = 0; index < count; index++) {
    const angle =
      turn + (index / count) * Math.PI * 2 + between(random, -0.35, 0.35);
    roots.push(angle);
    grow(random, segments, {
      x: Math.cos(angle) * BODY * 0.7,
      y: Math.sin(angle) * BODY * 0.7,
      angle,
      width: between(random, 0.034, 0.052),
      along: BODY,
      reach: between(random, 0.6, 1),
      splits: 3,
    });
  }
  return { segments, body: bodyAround(random, roots) };
}

type Tip = {
  x: number;
  y: number;
  angle: number;
  width: number;
  along: number;
  /** Where this fibre ends. */
  reach: number;
  /** How often it may still split. */
  splits: number;
};

function grow(random: Random, segments: Segment[], start: Tip): void {
  let { x, y, angle, width, along } = start;
  const bend = between(random, -0.07, 0.07);
  let sinceSplit = 0;

  while (along < start.reach) {
    angle += bend + between(random, -0.2, 0.2);
    const x2 = x + Math.cos(angle) * STEP;
    const y2 = y + Math.sin(angle) * STEP;
    // Never leaves the circle, so the drawing always fits its picture.
    if (Math.hypot(x2, y2) > 0.98) return;
    segments.push({ x1: x, y1: y, x2, y2, width, along });
    x = x2;
    y = y2;
    along += STEP;
    width *= 0.915;
    sinceSplit += 1;

    if (start.splits > 0 && sinceSplit > 3 && random() < 0.24) {
      const spread = between(random, 0.35, 0.75);
      for (const side of [-1, 1]) {
        grow(random, segments, {
          x,
          y,
          angle: angle + side * spread * between(random, 0.6, 1.1),
          width: width * 0.8,
          along,
          reach: start.reach * between(random, 0.85, 1.1),
          splits: start.splits - 1,
        });
      }
      return;
    }
  }
}

/** The body bulges out where a fibre leaves it, which gives the uneven outline. */
function bodyAround(random: Random, roots: number[]): Arbor["body"] {
  const corners = 18;
  return Array.from({ length: corners }, (_, index) => {
    const angle = (index / corners) * Math.PI * 2;
    const nearest = Math.min(
      ...roots.map((root) => Math.abs(Math.sin((angle - root) / 2)) * 2),
    );
    const bulge = Math.max(0, 1 - nearest / 0.5) * 0.45;
    const radius = BODY * (0.62 + bulge + between(random, -0.04, 0.04));
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}
