/**
 * The signature "Jawad Jisan" and the J that stands for it, as points for the pen
 * in pen.mjs. The letters are drawn for this logo; no font is used.
 */
import { cellPath, strokePath } from "./pen.mjs";

const TOP = { in: 62, out: -93 };

/**
 * Letters of the running hand. `lifts` starts a new stroke, and the letter before
 * reaches to `touch`, unless it `stops` by itself.
 */
const a = {
  width: 1.3,
  lifts: true,
  touch: [0.05, 0.3],
  points: [
    [0.94, 0.82, 122],
    [0.58, 1.02],
    [0.1, 0.42],
    [0.36, 0],
    [0.76, 0.36],
    [1, 0.99, { in: 74, out: -97 }],
    [0.97, 0.3],
    [1.19, 0],
  ],
};
const d = {
  ...a,
  width: 1.4,
  points: [
    ...a.points.slice(0, 4),
    [0.78, 0.4],
    [1.08, 2.35, { in: 87, out: -93 }],
    [1, 0.36],
    [1.24, 0],
  ],
};
const w = {
  width: 1.72,
  stops: true,
  points: [
    [0.12, 0.94, TOP],
    [0.13, 0.28],
    [0.38, 0],
    [0.7, 0.4],
    [0.85, 0.9, { in: 80, out: -94 }],
    [0.86, 0.28],
    [1.1, 0],
    [1.42, 0.42],
    [1.42, 1.02, { in: 106, out: -70 }],
    [1.6, 0.82],
    [1.88, 0.86],
  ],
};
const i = {
  width: 0.74,
  points: [
    [0.12, 0.96, TOP],
    [0.12, 0.28],
    [0.36, 0],
  ],
};
const s = {
  width: 1,
  lifts: true,
  stops: true,
  touch: [0.2, 0.02],
  points: [
    [0.82, 0.88],
    [0.56, 1.05],
    [0.27, 0.8],
    [0.48, 0.52],
    [0.7, 0.25],
    [0.4, 0],
    [0.12, 0.06],
  ],
};
const n = {
  width: 1.3,
  points: [
    [0.12, 0.96, { in: 62, out: -93 }],
    [0.08, 0.02, { in: -93, out: 82 }],
    [0.32, 0.72],
    [0.64, 1],
    [0.86, 0.64],
    [0.84, 0.24],
    [1.08, 0],
  ],
};

/** Puts letters behind each other. `end` is where the last stroke runs out. */
function write(letters, x, end) {
  const strokes = [];
  let reaches = false;
  for (const { points, width, lifts, touch, stops } of letters) {
    if (lifts || strokes.length === 0) {
      if (reaches) strokes.at(-1).push([x + touch[0], touch[1]]);
      strokes.push([]);
    }
    for (const [px, py, ...turn] of points)
      strokes.at(-1).push([px + x, py, ...turn]);
    x += width;
    reaches = !stops;
  }
  strokes.at(-1).push(...end.map(([ex, ey]) => [x + ex, ey]));
  return strokes;
}

/** As in real writing, letters get smaller and the line rises towards the end. */
const settle = ([x, y, ...turn]) => [
  x * (1 - 0.0022 * x),
  y * (1 - 0.011 * Math.max(0, x)) + 0.032 * x,
  ...turn,
];

const PEN = {
  thin: 0.055,
  thick: 0.21,
  slant: 0.34,
  start: 0.2,
  end: 0.8,
};
/** Where the second word starts. */
const SECOND = 7.8;

/**
 * One nerve fibre: from its cell down the J, through the loop, under the whole
 * name, to the cell at its end.
 */
const fibre = [
  [1.14, 2.6],
  [0.86, 0.8],
  [0.26, -1],
  [-0.55, -1.42],
  [-0.92, -0.98],
  [0.4, -0.72],
  [4.6, -1.08],
  [9.6, -1.2],
  [13.6, -0.72],
  [15.3, 0.42],
];
const secondJ = [
  [1.02, 2.3],
  [0.84, 0.9],
  [0.42, -0.42],
  [-0.12, -0.72],
  [-0.3, -0.42],
  [0.5, 0.02],
  [1.32, 0.42],
].map(([x, y]) => [x + SECOND, y]);
const secondBar = [
  [0.26, 2.08],
  [0.78, 2.32],
  [1.73, 2.4],
].map(([x, y]) => [x + SECOND, y]);

const draw = (strokes) =>
  strokes
    .map(([points, pen]) => strokePath(points.map(settle), { ...PEN, ...pen }))
    .join("");
const cell = ([x, y, radius]) =>
  cellPath([...settle([x, y]), radius], PEN.slant);

/** The parts are separate, because the footer writes them one after another. */
export const signature = {
  fibre: draw([[fibre, { start: 0, end: 2.2, endWidth: 0.45 }]]),
  letters: draw([
    ...write([a, w, a, d], 1.42, [[0.38, 0.34]]).map((stroke) => [stroke]),
    [secondJ, { start: 0 }],
    [secondBar, { thin: 0.07, start: 0.3, end: 0.6 }],
    ...write([i, s, { ...a, width: 1.44 }, n], SECOND + 1.5, [
      [0.34, 0.16],
      [0.56, 0.44],
    ]).map((stroke, index) => [stroke, index === 0 ? { start: 0 } : {}]),
  ]),
  cells: cell([1.22, 3.25, 0.26]) + cell([SECOND + 1.62, 1.5, 0.125]),
  end: cell([15.38, 0.5, 0.2]),
};

const mark = (pen, points, cells) =>
  strokePath(points, pen) +
  cells.map((one) => cellPath(one, pen.slant)).join("");

/** The first J alone, for 48 pixels and more. */
export const largeMark = mark(
  { thin: 0.15, thick: 0.46, slant: 0.3, start: 0, end: 0.9, endWidth: 0.7 },
  [
    [1.02, 1.85],
    [0.84, 0.6],
    [0.3, -0.72],
    [-0.42, -0.92],
    [-0.62, -0.5],
    [0.4, -0.16],
    [1.74, 0.42],
  ],
  [
    [1.1, 2.62, 0.36],
    [1.86, 0.5, 0.2],
  ],
);

/** Without the loop and the thin lines, which would blur in a browser tab. */
export const smallMark = mark(
  { thin: 0.5, thick: 0.6, slant: 0.24, start: 0, end: 0 },
  [
    [0.98, 1.5],
    [0.84, 0.3],
    [0.4, -0.62],
    [-0.28, -0.72],
    [-0.62, -0.28],
  ],
  [[1.08, 2.42, 0.43]],
);
