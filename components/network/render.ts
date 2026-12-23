import { type Arbor, growArbor } from "./arbor";
import type { Cell, Depth } from "./graph";
import { seeded } from "./random";

/** Theme colors, read from the CSS variables by the engine. */
export type Palette = {
  base: string;
  signal: string;
  neuron: string;
  text: string;
};

type Context = CanvasRenderingContext2D;
export type Picture = { canvas: HTMLCanvasElement; half: number };
type Point = { x: number; y: number };
export type Curve = readonly [Point, Point, Point, Point];

/** How far the fibres reach, in pixels. */
const REACH: Record<Depth, number> = { 0: 62, 1: 112, 2: 176 };
/** Only the middle layer is in focus, as under a microscope. */
const BLUR: Record<Depth, number> = { 0: 2, 1: 0, 2: 1.1 };
const OPACITY: Record<Depth, number> = { 0: 0.6, 1: 0.85, 2: 0.66 };

export function reachOf(cell: Pick<Cell, "depth" | "seed">): number {
  return REACH[cell.depth] * (0.85 + 0.3 * seeded(cell.seed ^ 0x51)());
}

/** About one in six cells is stained blue. */
const isBlue = (seed: number) => seeded(seed ^ 0x9e)() < 0.17;

function newCanvas(width: number, height: number, scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * scale));
  canvas.height = Math.max(1, Math.ceil(height * scale));
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  return { canvas, context };
}

/**
 * Draws one cell into its own small picture. Fibres are hundreds of strokes, so
 * they are drawn once here, and every frame only copies the picture.
 */
export function drawCell(
  cell: Pick<Cell, "depth" | "seed">,
  colors: Palette,
  scale: number,
): Picture {
  const reach = reachOf(cell);
  const half = reach + 14;
  const { canvas, context } = newCanvas(half * 2, half * 2, scale);
  const color = isBlue(cell.seed) ? colors.neuron : colors.signal;
  const arbor = growArbor(cell.seed);

  context.translate(half, half);
  drawFibres(context, arbor, reach, color);
  fadeTips(context, half);
  drawBody(context, arbor, reach, color, colors);
  const blur = BLUR[cell.depth] * scale;
  return { canvas: blur ? blurred(canvas, blur) : canvas, half };
}

/**
 * Copies a finished picture through a blur. Setting the blur while drawing
 * would run it once for each of the hundreds of strokes, about 50 ms a cell.
 */
function blurred(picture: HTMLCanvasElement, radius: number) {
  const { canvas, context } = newCanvas(picture.width, picture.height, 1);
  context.filter = `blur(${radius}px)`;
  context.drawImage(picture, 0, 0);
  return canvas;
}

function drawFibres(
  context: Context,
  { segments }: Arbor,
  reach: number,
  color: string,
) {
  context.lineCap = "round";
  context.strokeStyle = color;
  for (const { x1, y1, x2, y2, width } of segments) {
    context.lineWidth = Math.max(0.55, width * reach);
    context.beginPath();
    context.moveTo(x1 * reach, y1 * reach);
    context.lineTo(x2 * reach, y2 * reach);
    context.stroke();
  }
}

/**
 * Fibres fade towards their tips, where a real one leaves the focal plane. This
 * is one mask over the finished drawing: see-through strokes would show a dot
 * at every joint, where two of them overlap.
 */
function fadeTips(context: Context, half: number) {
  const mask = context.createRadialGradient(0, 0, 0, 0, 0, half);
  mask.addColorStop(0, "rgb(0 0 0 / 0.9)");
  mask.addColorStop(0.35, "rgb(0 0 0 / 0.62)");
  mask.addColorStop(1, "rgb(0 0 0 / 0.12)");
  context.save();
  context.globalCompositeOperation = "destination-in";
  context.fillStyle = mask;
  context.fillRect(-half, -half, half * 2, half * 2);
  context.restore();
}

function drawBody(
  context: Context,
  { body }: Arbor,
  reach: number,
  color: string,
  colors: Palette,
) {
  const size = reach * 0.17;
  const middle = (index: number): Point => {
    const corner = body[index % body.length];
    const next = body[(index + 1) % body.length];
    return {
      x: ((corner.x + next.x) / 2) * reach,
      y: ((corner.y + next.y) / 2) * reach,
    };
  };
  // Curves from the middle of one edge to the next give one smooth outline.
  context.beginPath();
  context.moveTo(middle(0).x, middle(0).y);
  for (let index = 1; index <= body.length; index++) {
    const corner = body[index % body.length];
    const end = middle(index);
    context.quadraticCurveTo(corner.x * reach, corner.y * reach, end.x, end.y);
  }
  context.closePath();

  context.fillStyle = color;
  context.fill();

  // Thick in the middle, so it shines there. The nucleus takes up less stain
  // and shows as a soft shadow a little off the center.
  context.clip();
  const shine = context.createRadialGradient(0, 0, 0, 0, 0, size);
  shine.addColorStop(0, `color-mix(in srgb, ${colors.text} 70%, transparent)`);
  shine.addColorStop(0.9, `color-mix(in srgb, ${colors.text} 0%, transparent)`);
  context.fillStyle = shine;
  context.fillRect(-size, -size, size * 2, size * 2);
  const x = size * 0.12;
  const y = size * 0.08;
  const nucleus = context.createRadialGradient(x, y, 0, x, y, size * 0.42);
  nucleus.addColorStop(
    0.3,
    `color-mix(in srgb, ${colors.base} 45%, transparent)`,
  );
  nucleus.addColorStop(1, `color-mix(in srgb, ${colors.base} 0%, transparent)`);
  context.fillStyle = nucleus;
  context.fillRect(-size, -size, size * 2, size * 2);
}

function dot(
  context: Context,
  color: string,
  opacity: number,
  x: number,
  y: number,
  radius: number,
) {
  context.globalAlpha = opacity;
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

/** A soft dot of light, reused for every glow and signal. */
export function drawGlow(color: string, scale: number): Picture {
  const half = 32;
  const { canvas, context } = newCanvas(half * 2, half * 2, scale);
  const light = context.createRadialGradient(half, half, 0, half, half, half);
  // Many stops with falling opacity: with two the edge would be visible.
  for (let stop = 0; stop <= 8; stop++) {
    const far = stop / 8;
    const opacity = Math.round((1 - far) ** 2.4 * 100);
    light.addColorStop(
      far,
      `color-mix(in srgb, ${color} ${opacity}%, transparent)`,
    );
  }
  context.fillStyle = light;
  context.fillRect(0, 0, half * 2, half * 2);
  return { canvas, half };
}

/** Fine vertical ribs, as if the dish were behind fluted glass. */
export function drawRibs(color: string, scale: number): HTMLCanvasElement {
  const { canvas, context } = newCanvas(4, 4, scale);
  context.fillStyle = color;
  context.globalAlpha = 0.6;
  context.fillRect(0, 0, 1.5, 4);
  return canvas;
}

/** The way from one cell to another: a bent line that ends near its fibres. */
export function axonBetween(from: Cell, to: Cell): Curve {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const side = { x: -dy / length, y: dx / length };
  const bend = seeded(from.seed ^ to.seed);
  const first = (bend() - 0.5) * length * 0.55;
  const second = (bend() - 0.5) * length * 0.55;
  const stop = Math.max(0.5, 1 - (reachOf(to) * 0.3) / length);
  return [
    { x: from.x, y: from.y },
    {
      x: from.x + dx * 0.33 + side.x * first,
      y: from.y + dy * 0.33 + side.y * first,
    },
    {
      x: from.x + dx * 0.7 + side.x * second,
      y: from.y + dy * 0.7 + side.y * second,
    },
    { x: from.x + dx * stop, y: from.y + dy * stop },
  ];
}

export function pointOn([a, b, c, d]: Curve, t: number): Point {
  const s = 1 - t;
  const [wa, wb, wc, wd] = [s ** 3, 3 * s * s * t, 3 * s * t * t, t ** 3];
  return {
    x: wa * a.x + wb * b.x + wc * c.x + wd * d.x,
    y: wa * a.y + wb * b.y + wc * c.y + wd * d.y,
  };
}

export function strokeAxon(
  context: Context,
  [a, b, c, d]: Curve,
  color: string,
  depth: number,
  opacity: number,
) {
  context.strokeStyle = color;
  context.globalAlpha = opacity * (0.2 + depth * 0.1);
  context.lineWidth = 0.7 + depth * 0.55;
  context.beginPath();
  context.moveTo(a.x, a.y);
  context.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y);
  context.stroke();
  // The swelling at the end, where a real axon meets the next cell.
  dot(
    context,
    color,
    opacity * (0.3 + depth * 0.15),
    d.x,
    d.y,
    1.3 + depth * 0.7,
  );
}

export function stampCell(
  context: Context,
  cell: Cell,
  picture: Picture,
  /** From 0 to 1. A new cell grows out of its body. */
  size: number,
  glow: number,
  opacity: number,
) {
  const half = picture.half * size;
  const place = [cell.x - half, cell.y - half, half * 2, half * 2] as const;
  context.globalAlpha = OPACITY[cell.depth] * opacity;
  context.drawImage(picture.canvas, ...place);
  if (glow < 0.03) return;
  // Drawn a second time as light, so every fibre lights up with the body.
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = Math.min(1, glow);
  context.drawImage(picture.canvas, ...place);
  context.globalCompositeOperation = "source-over";
}

/** A signal on its way: a dot of light with a short tail. */
export function drawPulse(
  context: Context,
  glow: Picture,
  curve: Curve,
  /** How far the signal has come, from 0 to 1. */
  head: number,
  strength: number,
  opacity: number,
) {
  const tail = 7;
  const size = 5 + strength * 6;
  for (let step = 0; step < tail; step++) {
    const at = head - step * 0.028;
    if (at < 0) break;
    const fade = 1 - step / tail;
    stampGlow(
      context,
      glow,
      pointOn(curve, at),
      size * (0.5 + fade * 0.5),
      strength * fade * opacity,
    );
  }
}

export function stampGlow(
  context: Context,
  { canvas }: Picture,
  { x, y }: Point,
  radius: number,
  opacity: number,
) {
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = opacity;
  context.drawImage(canvas, x - radius, y - radius, radius * 2, radius * 2);
  context.globalCompositeOperation = "source-over";
}
