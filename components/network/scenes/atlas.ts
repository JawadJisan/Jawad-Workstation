import {
  getTrail,
  onTrail,
  STRONGEST,
  suggest,
  wayBetween,
  wayTo,
} from "@/components/shell/trail";
import { mapFibres, mapPages } from "@/content/site-map";

import { between, seeded } from "../random";
import {
  type Curve,
  drawCell,
  drawGlow,
  drawPulse,
  type Picture,
  stampGlow,
} from "../render";
import type { Point, Scene } from "../stage";
import { themeColor } from "../theme";
import { Flight } from "./flight";

/** Below this width the map is a winding path from top to bottom. */
const NARROW = 768;
/** Milliseconds a signal needs from one cell to the next. */
const HOP = 420;
/** Pause between two signals that go out by themselves. */
const PAUSE = 2200;

type MapCell = {
  readonly href: string;
  readonly link: HTMLElement;
  readonly picture: Picture;
  readonly halo: Picture;
  readonly seed: number;
  x: number;
  y: number;
  /** From 0, never opened, to 1. Moves slowly, so you see it light up. */
  lit: number;
  /** Light left by a signal. */
  glow: number;
};

type Fibre = { curve: Curve; from: string; strength: number };
type Signal = { way: readonly string[]; age: number };

/** Goes a part of the way to `goal` that depends on the time, not on the frames. */
const approach = (value: number, goal: number, elapsed: number, time: number) =>
  goal + (value - goal) * Math.exp(-elapsed / time);

/** A gently bent way from the middle of one cell to the middle of the other. */
function fibreBetween(from: MapCell, to: MapCell): Curve {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const random = seeded(from.seed ^ to.seed);
  const side = random() < 0.5 ? -1 : 1;
  const [first, second] = [
    between(random, 0.08, 0.2) * side,
    between(random, -0.06, 0.14) * side,
  ];
  return [
    { x: from.x, y: from.y },
    { x: from.x + dx * 0.33 - dy * first, y: from.y + dy * 0.33 + dx * first },
    {
      x: from.x + dx * 0.67 - dy * second,
      y: from.y + dy * 0.67 + dx * second,
    },
    { x: to.x, y: to.y },
  ];
}

/**
 * The footer. In front is one cell for each page, exactly where its link is on
 * the page, and fibres between them that show the visitor's trail. Behind it is
 * the endless flight.
 */
class Atlas implements Scene {
  private readonly flight: Flight;
  private readonly footer: HTMLElement;
  private readonly cells: ReadonlyMap<string, MapCell>;
  /** By the name of the way, see `wayBetween`. */
  private fibres = new Map<string, Fibre>();
  private signals: Signal[] = [];
  private readonly spark = drawGlow(themeColor("text"), 1.5);
  private readonly quiet = themeColor("signal-dim");
  private readonly strong = themeColor("signal");
  private narrow = false;
  private aim: string | null = null;
  private rest = PAUSE / 2;
  private time = 0;

  constructor(private readonly context: CanvasRenderingContext2D) {
    this.flight = new Flight(context);
    this.footer = context.canvas.closest<HTMLElement>("[data-scene]")!;
    const cells = mapPages.map(({ href, stain }, index): MapCell => {
      const color = themeColor(stain);
      const seed = 4100 + index * 31;
      return {
        href,
        link: this.footer.querySelector<HTMLElement>(`[data-page="${href}"]`)!,
        picture: drawCell(
          { depth: 1, seed },
          {
            base: themeColor("base"),
            signal: color,
            neuron: color,
            text: themeColor("text"),
          },
          1.5,
        ),
        halo: drawGlow(color, 1.5),
        seed,
        x: 0,
        y: 0,
        lit: 0,
        glow: 0,
      };
    });
    this.cells = new Map(cells.map((cell) => [cell.href, cell]));
  }

  watch(repaint: () => void) {
    return onTrail(() => {
      this.connect();
      repaint();
    });
  }

  resize(width: number, height: number) {
    this.flight.resize(width, height);
    this.narrow = width < NARROW;
    const { left, top } = this.context.canvas.getBoundingClientRect();
    for (const cell of this.cells.values()) {
      const box = cell.link
        .querySelector("[data-cell]")!
        .getBoundingClientRect();
      cell.x = box.left + box.width / 2 - left;
      cell.y = box.top + box.height / 2 - top;
    }
    this.connect();
  }

  /** The fibres that are there from the start, and those the visitor has grown. */
  private connect() {
    const pages = [...this.cells.keys()];
    const chain = pages
      .slice(1)
      .map((page, index) => [pages[index], page] as const);
    const ways = new Set([
      ...(this.narrow ? chain : mapFibres).map(([a, b]) => wayBetween(a, b)),
      ...Object.keys(getTrail().ways),
    ]);
    const before = this.fibres;
    this.fibres = new Map(
      [...ways].map((way) => {
        const [from, to] = way.split("|").map((page) => this.cells.get(page)!);
        const curve = fibreBetween(from, to);
        const strength = before.get(way)?.strength ?? 0;
        return [way, { curve, from: from.href, strength }];
      }),
    );
  }

  hover(point: Point | null) {
    this.flight.hover(point);
  }

  settle() {
    const { seen, ways } = getTrail();
    this.flight.settle();
    for (const cell of this.cells.values())
      cell.lit = seen.includes(cell.href) ? 1 : 0;
    for (const [way, fibre] of this.fibres) fibre.strength = ways[way] ?? 0;
  }

  private send(goal: string) {
    const { here, last } = getTrail();
    const ways = [...this.fibres.keys()].map(
      (way) => way.split("|") as [string, string],
    );
    const way = wayTo(ways, here ?? last ?? "/", goal);
    if (way.length > 1) this.signals.push({ way, age: 0 });
    else this.cells.get(goal)!.glow = 1;
  }

  draw(elapsed: number) {
    this.time += elapsed;
    this.flight.draw(elapsed);
    this.listen(elapsed);
    this.learn(elapsed);
    this.drawFibres();
    this.drawSignals(elapsed);
    this.drawCells();
    this.context.globalAlpha = 1;
  }

  /** A signal goes to the link under the cursor or in focus, else to the suggestion. */
  private listen(elapsed: number) {
    const aimed = this.footer.querySelector<HTMLElement>(
      "[data-page]:is(:hover, :focus-visible)",
    );
    const aim = aimed?.dataset.page ?? null;
    if (aim && aim !== this.aim) {
      this.signals = [];
      this.send(aim);
      this.rest = PAUSE;
    }
    this.aim = aim;
    if (this.signals.length || aim) return;
    this.rest -= elapsed;
    if (this.rest > 0) return;
    this.rest = PAUSE;
    this.send(suggest(getTrail()) ?? "/contact");
  }

  /** Light and strength move towards what the trail says. */
  private learn(elapsed: number) {
    const { seen, ways } = getTrail();
    for (const cell of this.cells.values()) {
      const lit = seen.includes(cell.href) ? 1 : 0;
      const glow = cell.href === this.aim ? 0.55 : 0;
      cell.lit = approach(cell.lit, lit, elapsed, 600);
      cell.glow = approach(cell.glow, glow, elapsed, 420);
    }
    for (const [way, fibre] of this.fibres)
      fibre.strength = approach(fibre.strength, ways[way] ?? 0, elapsed, 900);
  }

  private drawFibres() {
    const { context } = this;
    context.lineCap = "round";
    for (const { curve, strength } of this.fibres.values()) {
      const [a, b, c, d] = curve;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.bezierCurveTo(b.x, b.y, c.x, c.y, d.x, d.y);
      context.strokeStyle = this.quiet;
      context.globalAlpha = 0.55;
      context.lineWidth = 1.25;
      context.stroke();
      if (strength < 0.02) continue;
      // A wide soft line below a thin bright one looks like light in a fibre.
      const taken = Math.min(1, strength);
      context.strokeStyle = this.strong;
      context.globalAlpha = 0.16 * taken;
      context.lineWidth = 6 + (strength / STRONGEST) * 14;
      context.stroke();
      context.globalAlpha = 0.85 * taken;
      context.lineWidth = 1.5 + (strength / STRONGEST) * 4.5;
      context.stroke();
    }
  }

  private drawSignals(elapsed: number) {
    this.signals = this.signals.filter((signal) => {
      const before = Math.floor(signal.age / HOP);
      signal.age += elapsed;
      const now = Math.floor(signal.age / HOP);
      if (now > before) this.cells.get(signal.way[now])!.glow = 1;
      if (now >= signal.way.length - 1) return false;
      const [from, to] = [signal.way[now], signal.way[now + 1]];
      const fibre = this.fibres.get(wayBetween(from, to));
      if (!fibre) return false;
      const [a, b, c, d] = fibre.curve;
      const curve = fibre.from === from ? fibre.curve : ([d, c, b, a] as const);
      const head = (signal.age % HOP) / HOP;
      drawPulse(this.context, this.spark, curve, head, 1, 1);
      return true;
    });
  }

  private drawCells() {
    const { context } = this;
    const trail = getTrail();
    const next = suggest(trail);
    const size = this.narrow ? 40 : 84;
    // One slow breath, for the open page and for the suggestion.
    const breath = 0.5 + 0.5 * Math.sin(this.time / 700);
    for (const {
      href,
      picture,
      halo,
      x,
      y,
      lit,
      glow,
    } of this.cells.values()) {
      const calls = href === next ? 0.3 * breath : 0;
      const light = Math.min(1, lit * 0.3 + glow * 0.6 + calls);
      if (light > 0.02) stampGlow(context, halo, { x, y }, size * 1.3, light);
      const half = size * (1 + glow * 0.08);
      context.globalAlpha = Math.min(1, 0.4 + lit * 0.6 + glow * 0.5 + calls);
      context.drawImage(picture.canvas, x - half, y - half, half * 2, half * 2);
      if (href !== trail.here) continue;
      context.strokeStyle = this.strong;
      context.globalAlpha = 0.9 - breath * 0.5;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x, y, size * (0.36 + breath * 0.06), 0, Math.PI * 2);
      context.stroke();
    }
  }
}

export const atlas = (context: CanvasRenderingContext2D) => new Atlas(context);
