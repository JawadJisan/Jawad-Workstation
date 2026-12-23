import { BlockField, type Light } from "../field";
import { type Cell, NeuronGraph } from "../graph";
import { between, seeded } from "../random";
import {
  axonBetween,
  drawCell,
  drawGlow,
  drawPulse,
  drawRibs,
  type Picture,
  stampCell,
  stampGlow,
  strokeAxon,
} from "../render";
import { Simulation } from "../simulate";
import type { Point, Scene } from "../stage";
import { themeColor } from "../theme";

type Context = CanvasRenderingContext2D;

/** Places are fractions of the canvas, so every card size works. */
export type Plan = {
  color: string;
  places: { x: number; y: number; size: number }[];
  links: [from: number, to: number][];
  /** The cells that start a signal, taken in turn. */
  starters: number[];
  /** Milliseconds between two signals. */
  pace: number;
  /** Used connections get thicker and unused ones thinner, as in training. */
  learns?: boolean;
};

/** Learning: layers of cells, each connected to the whole next layer. */
export function layersPlan(): Plan {
  const sizes = [3, 5, 5, 2];
  const places: Plan["places"] = [];
  const links: Plan["links"] = [];
  let before: number[] = [];
  sizes.forEach((count, layer) => {
    const ids = Array.from({ length: count }, (_, index) => {
      places.push({
        x: 0.1 + (layer / (sizes.length - 1)) * 0.78,
        y: (index + 0.5) / count,
        size: 0.42,
      });
      return places.length - 1;
    });
    for (const from of before) for (const to of ids) links.push([from, to]);
    before = ids;
  });
  return {
    color: "stain-violet",
    places,
    links,
    starters: [0, 1, 2],
    pace: 1700,
    learns: true,
  };
}

/** Teaching: one cell passes its signal to many, and some pass it on. */
export function broadcastPlan(): Plan {
  const places: Plan["places"] = [{ x: 0.2, y: 0.52, size: 1.05 }];
  const links: Plan["links"] = [];
  const inner = 7;
  for (let index = 0; index < inner; index++) {
    const angle = -1.15 + (index / (inner - 1)) * 2.3;
    places.push({
      x: 0.2 + Math.cos(angle) * 0.38,
      y: 0.52 + Math.sin(angle) * 0.44,
      size: 0.46,
    });
    links.push([0, index + 1]);
  }
  for (let index = 0; index < inner; index++) {
    const angle = -0.85 + (index / (inner - 1)) * 1.7;
    places.push({
      x: 0.2 + Math.cos(angle) * 0.72,
      y: 0.52 + Math.sin(angle) * 0.6,
      size: 0.34,
    });
    links.push([index + 1, places.length - 1]);
  }
  return { color: "stain-amber", places, links, starters: [0], pace: 2300 };
}

/** Building web apps: what the browser asks, the server answers. */
export function exchangePlan(): Plan {
  const places: Plan["places"] = [];
  const links: Plan["links"] = [];
  const rows = 4;
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) / rows;
    const shift = row % 2 ? 0.07 : 0;
    places.push({ x: 0.2 + shift, y, size: 0.55 });
    places.push({ x: 0.88 - shift, y, size: 0.55 });
    links.push([row * 2, row * 2 + 1], [row * 2 + 1, row * 2]);
  }
  // The server's cells also talk to each other, as an API and a database do.
  for (let row = 0; row < rows - 1; row++)
    links.push([row * 2 + 1, row * 2 + 3]);
  return {
    color: "neuron",
    places,
    links,
    starters: [0, 4, 2, 6],
    pace: 1500,
  };
}

const CURSOR_REACH = 120;
/** Cells of a card share this many drawings, which take a while to make. */
const LOOKS = 5;
/** The card, in pixels, from which text and cells stand side by side. */
const WIDE = 900;

/** Plays a plan with the same graph, simulation and drawing as the background. */
class RoleScene implements Scene {
  private readonly graph = new NeuronGraph();
  private readonly simulation = new Simulation(this.graph);
  private readonly cells: Cell[];
  private readonly field: BlockField;
  private readonly color: string;
  private readonly glow: Picture;
  private pictures: Picture[] = [];
  private ribs: CanvasPattern | null = null;
  /** How strong each connection is, from 0 to 1. The key is "from>to". */
  private readonly weights = new Map<string, number>();
  private readonly random = seeded(41);
  private size = { width: 0, height: 0 };
  private scale = 1;
  private readonly wires = document.createElement("canvas");
  private cursor: Point | null = null;
  private time = 0;
  private lastField = -Infinity;
  private nextFire = 300;
  private turn = 0;

  constructor(
    private readonly context: Context,
    private readonly plan: Plan,
  ) {
    this.color = themeColor(plan.color);
    this.glow = drawGlow(this.color, 1.5);
    this.field = new BlockField({
      block: { width: 40, height: 40 },
      opacity: 0.34,
      ambient: -0.04,
    });
    this.cells = plan.places.map((_, index) =>
      this.graph.add({ x: 0, y: 0, depth: 1, seed: 977 + index * 131 }),
    );
    for (const [from, to] of plan.links) {
      this.graph.connect(from, to);
      this.weights.set(`${from}>${to}`, between(this.random, 0.1, 0.4));
    }
  }

  resize(width: number, height: number, scale: number) {
    this.size = { width, height };
    // On wide cards the text has the left side for itself.
    const left = width > WIDE ? width * 0.4 : 0;
    this.plan.places.forEach(({ x, y }, index) => {
      const place = left + x * (width - left);
      this.cells[index].x = this.cells[index].homeX = place;
      this.cells[index].y = this.cells[index].homeY = y * height;
    });
    const colors = {
      base: themeColor("base"),
      signal: this.color,
      neuron: this.color,
      text: themeColor("text"),
    };
    // The drawings don't depend on the size of the card.
    if (!this.pictures.length || scale !== this.scale)
      this.pictures = this.cells
        .slice(0, LOOKS)
        .map((cell) => drawCell(cell, colors, scale));
    this.ribs = this.context.createPattern(
      drawRibs(themeColor("surface-lowest"), scale),
      "repeat",
    );
    this.field.resize(width, height);
    this.lastField = -Infinity;
    this.scale = scale;
    this.drawWires();
  }

  /** Connections only change when it learns, so frames copy them as a picture. */
  private drawWires() {
    const { width, height } = this.size;
    this.wires.width = Math.round(width * this.scale);
    this.wires.height = Math.round(height * this.scale);
    const context = this.wires.getContext("2d")!;
    context.scale(this.scale, this.scale);
    context.lineCap = "round";
    for (const [from, to] of this.graph.connections()) {
      const weight = this.weights.get(`${from.id}>${to.id}`)!;
      const depth = this.plan.learns ? weight * 3 : 1;
      const opacity = this.plan.learns ? 0.35 + weight : 1;
      strokeAxon(context, axonBetween(from, to), this.color, depth, opacity);
    }
  }

  hover(point: Point | null) {
    this.cursor = point;
  }

  settle() {
    for (const id of this.plan.starters) this.simulation.fire(id);
    for (let step = 0; step < 14; step++) this.simulation.step(50);
  }

  draw(elapsed: number) {
    this.time += elapsed;
    this.step(elapsed);

    const { context, size } = this;
    if (this.time - this.lastField > 66) {
      this.lastField = this.time;
      this.field.paint(this.time * 2, this.color, this.lights());
    }
    this.field.draw(context, 1);
    if (this.ribs) {
      context.globalAlpha = 0.7;
      context.fillStyle = this.ribs;
      context.fillRect(0, 0, size.width, size.height);
    }

    context.globalAlpha = 1;
    context.drawImage(this.wires, 0, 0, size.width, size.height);
    this.cells.forEach((cell, index) => {
      const glow = this.simulation.glowOf(cell.id);
      const cellSize = this.plan.places[index].size;
      const picture = this.pictures[index % this.pictures.length];
      stampCell(context, cell, picture, cellSize, glow, 1);
      if (glow > 0.05)
        stampGlow(context, this.glow, cell, 90 * cellSize, glow * 0.8);
    });
    for (const pulse of this.simulation.pulses)
      drawPulse(
        context,
        this.glow,
        axonBetween(this.cells[pulse.from], this.cells[pulse.to]),
        this.simulation.progress(pulse),
        pulse.strength,
        1,
      );
    context.globalAlpha = 1;
  }

  private step(elapsed: number) {
    if (this.time > this.nextFire) {
      const { starters, pace } = this.plan;
      this.simulation.fire(starters[this.turn++ % starters.length]);
      this.nextFire = this.time + pace;
      if (this.plan.learns) this.learn();
    }
    if (this.cursor)
      for (const cell of this.cells) {
        const { x, y } = this.cursor;
        if (Math.hypot(cell.x - x, cell.y - y) < CURSOR_REACH)
          this.simulation.excite(cell.id, elapsed * 0.003);
      }
    this.simulation.step(elapsed);
  }

  /** One round: a few connections prove useful and grow, the others fade. */
  private learn() {
    let trained = 0;
    for (const [key, weight] of this.weights) {
      const useful = seeded(hash(key))() < 0.3;
      const next = weight + (useful ? 0.11 : -0.05);
      this.weights.set(key, Math.min(1, Math.max(0.05, next)));
      if (useful && next >= 1) trained += 1;
    }
    // When it knows everything it forgets, and the lesson starts again.
    if (trained > this.weights.size * 0.25)
      for (const key of this.weights.keys())
        this.weights.set(key, between(this.random, 0.1, 0.4));
    this.drawWires();
  }

  private lights(): Light[] {
    const lights: Light[] = [];
    if (this.cursor)
      lights.push({ ...this.cursor, radius: 200, strength: 0.7 });
    for (const cell of this.cells) {
      const glow = this.simulation.glowOf(cell.id);
      if (glow > 0.3)
        lights.push({ x: cell.x, y: cell.y, radius: 150, strength: glow });
    }
    return lights;
  }
}

/** A number for a text, always the same one. */
function hash(text: string): number {
  let result = 7;
  for (const letter of text) result = result * 31 + letter.charCodeAt(0);
  return result;
}

export const layers = (context: Context) =>
  new RoleScene(context, layersPlan());
export const broadcast = (context: Context) =>
  new RoleScene(context, broadcastPlan());
export const exchange = (context: Context) =>
  new RoleScene(context, exchangePlan());
