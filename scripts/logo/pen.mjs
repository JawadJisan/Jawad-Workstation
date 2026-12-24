/**
 * A pen for scripts/logo.mjs. It draws a smooth line through a few points and
 * turns it into an outline that is thick where the pen comes down and thin where
 * it goes up. In the points, x goes right and y goes up; 1 is the height of an "a".
 *
 * A point is [x, y] or [x, y, turn]. `turn` is a direction in degrees, or
 * { in, out } for a corner, with the directions before and after it.
 */

/** Distance between the places where the width of the line is measured. */
const STEP = 0.045;
/** Of the finished drawing: how many units one "a" is high. */
const SCALE = 200;
/** How far the finished outline may be from the exact one, in units. */
const TOLERANCE = 1;

const turned = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
const away = ([ax, ay], [bx, by]) => Math.hypot(bx - ax, by - ay);

/**
 * Curves through the points with John Hobby's method, the one METAFONT draws
 * letters with. It chooses the direction at every point so that the bend changes
 * as little as possible, which is one system of equations with three diagonals.
 * O(points).
 */
function curves(points) {
  const last = points.length - 1;
  const length = [];
  const heading = [];
  for (let i = 0; i < last; i++) {
    const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
    length.push(Math.hypot(bx - ax, by - ay));
    heading.push(Math.atan2(by - ay, bx - ax));
  }
  const bend = (i) =>
    i > 0 && i < last ? turned(heading[i] - heading[i - 1]) : 0;
  const given = (i, to) => turned((points[i][2] * Math.PI) / 180 - to);

  // Row i says: before · angle[i-1] + here · angle[i] + after · angle[i+1] = sum.
  const rows = [
    points[0][2] === undefined
      ? { before: 0, here: 1, after: 1, sum: -bend(1) }
      : { before: 0, here: 1, after: 0, sum: given(0, heading[0]) },
  ];
  for (let i = 1; i < last; i++)
    rows.push({
      before: 1 / length[i - 1],
      here: 2 / length[i - 1] + 2 / length[i],
      after: 1 / length[i],
      sum: -((2 * bend(i)) / length[i - 1] + bend(i + 1) / length[i]),
    });
  rows.push(
    points[last][2] === undefined
      ? { before: 1, here: 1, after: 0, sum: 0 }
      : { before: 0, here: 1, after: 0, sum: given(last, heading[last - 1]) },
  );
  for (let i = 1; i <= last; i++) {
    const times = rows[i].before / rows[i - 1].here;
    rows[i].here -= times * rows[i - 1].after;
    rows[i].sum -= times * rows[i - 1].sum;
  }
  const angle = [];
  for (let i = last; i >= 0; i--)
    angle[i] =
      (rows[i].sum - rows[i].after * (angle[i + 1] ?? 0)) / rows[i].here;

  return length.map((far, i) => {
    const leave = angle[i];
    const arrive = -bend(i + 1) - angle[i + 1];
    const [from, to] = [points[i], points[i + 1]];
    const [reach, pull] = [
      far * handle(leave, arrive),
      far * handle(arrive, leave),
    ];
    return [
      [from[0], from[1]],
      [
        from[0] + reach * Math.cos(heading[i] + leave),
        from[1] + reach * Math.sin(heading[i] + leave),
      ],
      [
        to[0] - pull * Math.cos(heading[i] - arrive),
        to[1] - pull * Math.sin(heading[i] - arrive),
      ],
      [to[0], to[1]],
    ];
  });
}

/** Hobby's formula for the length of a handle, kept away from extremes. */
function handle(one, other) {
  const [sin, cos] = [Math.sin, Math.cos];
  const top =
    2 +
    Math.SQRT2 *
      (sin(one) - sin(other) / 16) *
      (sin(other) - sin(one) / 16) *
      (cos(one) - cos(other));
  const below =
    3 *
    (1 +
      ((Math.sqrt(5) - 1) / 2) * cos(one) +
      ((3 - Math.sqrt(5)) / 2) * cos(other));
  return Math.min(1.6, Math.max(0.1, top / below));
}

const onCurve = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [0, 1].map(
    (i) =>
      u * u * u * a[i] +
      3 * u * u * t * b[i] +
      3 * u * t * t * c[i] +
      t * t * t * d[i],
  );
};

/** Places along the curves, all at the same distance. */
function walk(pieces) {
  const fine = pieces.flatMap((piece) =>
    Array.from({ length: 60 }, (_, i) => onCurve(piece, i / 60)),
  );
  fine.push(pieces.at(-1)[3]);
  const places = [fine[0]];
  let left = STEP;
  for (let i = 1; i < fine.length; i++) {
    let from = fine[i - 1];
    let far = away(from, fine[i]);
    while (far >= left) {
      const part = left / far;
      from = [0, 1].map((k) => from[k] + (fine[i][k] - from[k]) * part);
      places.push(from);
      far -= left;
      left = STEP;
    }
    left -= far;
  }
  // The rest is shorter than a step. Two places too close have no clear direction.
  if (left > STEP / 2) places.pop();
  return [...places, fine.at(-1)];
}

/** Cuts a stroke at its corners. Every part is smooth. */
function smoothParts(points) {
  const cuts = points.flatMap(([, , turn], i) =>
    i === 0 || i === points.length - 1 || typeof turn === "object" ? [i] : [],
  );
  const side = ([x, y, turn], which) => {
    const direction = typeof turn === "object" ? turn[which] : turn;
    return direction === undefined ? [x, y] : [x, y, direction];
  };
  return cuts.slice(1).map((end, i) => {
    const part = points.slice(cuts[i], end + 1);
    part[0] = side(part[0], "out");
    part.push(side(part.pop(), "in"));
    return part;
  });
}

/**
 * The outline of one stroke as the data of an SVG path. `pen` has the width going
 * up (`thin`) and coming down (`thick`), the `slant`, and over which length the
 * line grows at the `start` and fades at the `end`.
 */
export function strokePath(points, pen) {
  const parts = smoothParts(points).map((part) =>
    walk(curves(part)).map(([x, y]) => [x + y * pen.slant, y]),
  );
  const total = parts.reduce((sum, places) => sum + places.length, 0);
  let before = 0;
  return parts
    .map((places) => {
      const widths = pressure(places, pen).map(
        (width, i) =>
          width *
          grow((before + i) * STEP, pen.start, pen.startWidth ?? 0.4) *
          grow((total - 1 - before - i) * STEP, pen.end, pen.endWidth ?? 0.25),
      );
      before += places.length;
      return around(places, widths);
    })
    .join("");
}

const grow = (far, length, least) =>
  length
    ? least + (1 - least) * Math.sin((Math.min(1, far / length) * Math.PI) / 2)
    : 1;

/** The width at every place, from the direction in which the pen moves there. */
function pressure(places, pen) {
  let widths = places.map((_, i) => {
    const [ax, ay] = places[Math.max(0, i - 1)];
    const [bx, by] = places[Math.min(places.length - 1, i + 1)];
    const down = Math.max(0, (ay - by) / Math.hypot(bx - ax, by - ay));
    return pen.thin + (pen.thick - pen.thin) * down ** 1.35;
  });
  // A hand changes its pressure slowly.
  for (let round = 0; round < 10; round++)
    widths = widths.map(
      (width, i) =>
        ((widths[i - 1] ?? width) + 2 * width + (widths[i + 1] ?? width)) / 4,
    );
  return widths;
}

/** Goes along the left side, around the end, and back along the right side. */
function around(places, widths) {
  const left = [];
  const right = [];
  places.forEach(([x, y], i) => {
    const [ax, ay] = places[Math.max(0, i - 1)];
    const [bx, by] = places[Math.min(places.length - 1, i + 1)];
    const half = widths[i] / 2 / Math.hypot(bx - ax, by - ay);
    left.push(finished([x - (by - ay) * half, y + (bx - ax) * half]));
    right.unshift(finished([x + (by - ay) * half, y - (bx - ax) * half]));
  });
  const pencil = new Pencil(left[0]);
  for (const curve of fit(left)) pencil.curve(curve);
  pencil.cap((widths.at(-1) / 2) * SCALE, right[0]);
  for (const curve of fit(right)) pencil.curve(curve);
  pencil.cap((widths[0] / 2) * SCALE, left[0]);
  return `${pencil.data}z`;
}

/** In a drawing, y goes down. */
const finished = ([x, y]) => [x * SCALE, -y * SCALE];

/**
 * As few curves as possible that stay within the tolerance (Philip Schneider's
 * method): try one curve, and cut the line in two where it is wrong the most.
 */
function fit(places) {
  return fitPart(places, headings(places));
}

const unit = ([x, y]) => {
  const far = Math.hypot(x, y) || 1;
  return [x / far, y / far];
};
const between = (from, to) => unit([to[0] - from[0], to[1] - from[1]]);

/**
 * The direction at every place. Measured once for the whole line, so that two
 * curves which meet always have the same direction and no corner shows.
 */
function headings(places) {
  const all = places.map((_, i) =>
    between(
      places[Math.max(0, i - 1)],
      places[Math.min(places.length - 1, i + 1)],
    ),
  );
  // At an end there is only one neighbour: go on as the line bends.
  const end = (first, next) => unit([0, 1].map((k) => 2 * first[k] - next[k]));
  all[0] = end(all[0], all[1]);
  all.push(end(all.pop(), all.at(-1)));
  return all;
}

function fitPart(places, directions) {
  const [first, last] = [places[0], places.at(-1)];
  const leave = directions[0];
  const arrive = directions.at(-1).map((value) => -value);
  if (places.length < 4) {
    const third = away(first, last) / 3;
    return [
      [first, move(first, leave, third), move(last, arrive, third), last],
    ];
  }
  const share = [0];
  for (let i = 1; i < places.length; i++)
    share.push(share[i - 1] + away(places[i - 1], places[i]));
  let times = share.map((far) => far / share.at(-1));
  let worst;
  for (let round = 0; round < 12; round++) {
    const curve = bestCurve(places, times, leave, arrive);
    worst = furthest(places, times, curve);
    if (worst.far < TOLERANCE) return [curve];
    times = times.map((t, i) => closer(curve, places[i], t));
  }
  // Not too close to an end, or a curve would be only a few units long.
  const least = Math.min(4, Math.floor(places.length / 2));
  const cut = Math.min(places.length - 1 - least, Math.max(least, worst.index));
  return [
    ...fitPart(places.slice(0, cut + 1), directions.slice(0, cut + 1)),
    ...fitPart(places.slice(cut), directions.slice(cut)),
  ];
}

const move = ([x, y], [dx, dy], far) => [x + dx * far, y + dy * far];

/** The two handle lengths with the smallest error, by least squares. */
function bestCurve(places, times, leave, arrive) {
  const [first, last] = [places[0], places.at(-1)];
  let [aa, ab, bb, ax, bx] = [0, 0, 0, 0, 0];
  places.forEach((place, i) => {
    const t = times[i];
    const u = 1 - t;
    const [one, two] = [3 * u * u * t, 3 * u * t * t];
    for (const k of [0, 1]) {
      const [a, b] = [leave[k] * one, arrive[k] * two];
      const rest =
        place[k] - first[k] * (u * u * u + one) - last[k] * (t * t * t + two);
      aa += a * a;
      ab += a * b;
      bb += b * b;
      ax += a * rest;
      bx += b * rest;
    }
  });
  const size = aa * bb - ab * ab;
  const least = away(first, last) * 1e-3;
  let from = size ? (ax * bb - bx * ab) / size : 0;
  let to = size ? (aa * bx - ab * ax) / size : 0;
  if (from < least || to < least) from = to = away(first, last) / 3;
  return [first, move(first, leave, from), move(last, arrive, to), last];
}

function furthest(places, times, curve) {
  const worst = { far: 0, index: 0 };
  places.forEach((place, index) => {
    const far = away(place, onCurve(curve, times[index]));
    if (far > worst.far) Object.assign(worst, { far, index });
  });
  return worst;
}

/** One step of Newton's method towards the time at which the curve is nearest. */
function closer(curve, place, t) {
  const h = 1e-3;
  const [before, here, after] = [t - h, t, t + h].map((at) =>
    onCurve(curve, at),
  );
  let [slope, change] = [0, 0];
  for (const k of [0, 1]) {
    const speed = (after[k] - before[k]) / (2 * h);
    const bend = (after[k] - 2 * here[k] + before[k]) / (h * h);
    slope += (here[k] - place[k]) * speed;
    change += speed * speed + (here[k] - place[k]) * bend;
  }
  return change > 0 ? Math.min(1, Math.max(0, t - slope / change)) : t;
}

/** Writes short path data: whole units, measured from the last place. */
class Pencil {
  constructor(start) {
    this.at = start.map(Math.round);
    this.data = `M${this.at.join(" ")}`;
  }

  curve([, one, two, end]) {
    this.data += `c${[one, two, end]
      .flatMap((to) => this.from(to))
      .join(" ")
      .replaceAll(" -", "-")}`;
    this.at = end.map(Math.round);
  }

  cap(radius, end) {
    const size = Math.max(1, Math.round(radius));
    this.data += `a${size} ${size} 0 0 1 ${this.from(end).join(" ")}`;
    this.at = end.map(Math.round);
  }

  from(to) {
    return to.map((value, k) => Math.round(value) - this.at[k]);
  }
}

/** A cell: a circle as path data. It turns the way strokes do, so an overlap stays filled. */
export function cellPath([x, y, radius], slant) {
  const [cx, cy] = finished([x + y * slant, y]).map(Math.round);
  const r = Math.round(radius * SCALE);
  return `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
}
