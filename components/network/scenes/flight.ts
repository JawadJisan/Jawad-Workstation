import { FlightPath, type Traveller } from "../flight-path";
import {
  drawCell,
  drawGlow,
  type Picture,
  pointOn,
  stampGlow,
} from "../render";
import type { Point, Scene } from "../stage";
import { themeColor } from "../theme";

/** The way from the back to the viewer takes about 16 seconds. */
const SPEED = 0.058 / 1000;
const LOOKS = 7;
const turnsFor = (width: number) => (width < 700 ? 4 : 7);

/** The footer: an endless flight through colored cells on a green ground. */
class Flight implements Scene {
  private path = new FlightPath(7, LOOKS);
  private pictures: Picture[] = [];
  private readonly ink = themeColor("on-signal");
  private readonly spark = drawGlow(themeColor("text"), 1.5);
  private size = { width: 0, height: 0 };
  private goal: Point = { x: 0, y: 0 };
  private steer: Point = { x: 0, y: 0 };
  private time = 0;

  constructor(private readonly context: CanvasRenderingContext2D) {}

  resize(width: number, height: number) {
    if (turnsFor(width) !== turnsFor(this.size.width))
      this.path = new FlightPath(turnsFor(width), LOOKS);
    this.size = { width, height };
    if (this.pictures.length) return;
    // Dark versions of the dyes: light ones would vanish on the green.
    const dark = (name: string) =>
      `color-mix(in oklab, ${themeColor(name)} 55%, ${this.ink})`;
    const colors = [
      this.ink,
      dark("neuron"),
      this.ink,
      dark("stain-violet"),
      this.ink,
      dark("stain-amber"),
      this.ink,
    ];
    this.pictures = colors.map((color, index) =>
      drawCell(
        { depth: 1, seed: 5150 + index * 77 },
        {
          base: this.ink,
          signal: color,
          neuron: color,
          text: themeColor("signal"),
        },
        2,
      ),
    );
  }

  /** The flight leans a little to where the cursor is. */
  hover(point: Point | null) {
    const { width, height } = this.size;
    this.goal = point
      ? { x: point.x / width - 0.5, y: point.y / height - 0.5 }
      : { x: 0, y: 0 };
  }

  private place({ angle, radius, z }: Traveller): Point {
    const { width, height } = this.size;
    const spread = 0.3 / z;
    return {
      x:
        width *
        (0.5 + Math.cos(angle) * radius * spread - this.steer.x * 0.1 * spread),
      y:
        height *
        (0.5 + Math.sin(angle) * radius * spread - this.steer.y * 0.1 * spread),
    };
  }

  private isOnScreen(x: number, y: number, reach: number): boolean {
    const { width, height } = this.size;
    return x > -reach && x < width + reach && y > -reach && y < height + reach;
  }

  draw(elapsed: number) {
    this.time += elapsed;
    this.path.step(elapsed * SPEED);
    const follow = 1 - Math.exp(-elapsed / 500);
    this.steer.x += (this.goal.x - this.steer.x) * follow;
    this.steer.y += (this.goal.y - this.steer.y) * follow;

    const { context } = this;
    this.drawLinks();
    // From back to front, so near cells cover far ones.
    const order = [...this.path.cells].sort((a, b) => b.z - a.z);
    for (const cell of order) {
      const picture = this.pictures[cell.look];
      const half = (picture.half * 0.32) / cell.z;
      const { x, y } = this.place(cell);
      if (!this.isOnScreen(x, y, half)) continue;
      context.globalAlpha = FlightPath.opacity(cell.z) * 0.85;
      context.drawImage(picture.canvas, x - half, y - half, half * 2, half * 2);
    }
    context.globalAlpha = 1;
  }

  private drawLinks() {
    const { context } = this;
    context.strokeStyle = this.ink;
    let index = 0;
    for (const [one, other] of this.path.links()) {
      index += 1;
      const opacity = Math.min(
        FlightPath.opacity(one.z),
        FlightPath.opacity(other.z),
      );
      if (opacity <= 0) continue;
      const [a, d] = [this.place(one), this.place(other)];
      if (!this.isOnScreen(a.x, a.y, 80) && !this.isOnScreen(d.x, d.y, 80))
        continue;
      const bend = (index % 2 ? 1 : -1) * 0.16;
      const curve = [
        a,
        {
          x: a.x + (d.x - a.x) * 0.3 + (d.y - a.y) * bend,
          y: a.y + (d.y - a.y) * 0.3 - (d.x - a.x) * bend,
        },
        {
          x: a.x + (d.x - a.x) * 0.7 + (d.y - a.y) * bend,
          y: a.y + (d.y - a.y) * 0.7 - (d.x - a.x) * bend,
        },
        d,
      ] as const;
      context.globalAlpha = opacity * 0.45;
      context.lineWidth = Math.min(3, 0.35 / one.z);
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.bezierCurveTo(
        curve[1].x,
        curve[1].y,
        curve[2].x,
        curve[2].y,
        d.x,
        d.y,
      );
      context.stroke();
      const head = (this.time / 2600 + index * 0.37) % 1;
      stampGlow(
        context,
        this.spark,
        pointOn(curve, head),
        Math.min(26, 3 / one.z),
        opacity,
      );
    }
  }
}

export const flight = (context: CanvasRenderingContext2D) =>
  new Flight(context);
