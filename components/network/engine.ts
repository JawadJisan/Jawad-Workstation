import type { NetworkCounts } from "./commands";
import { BlockField, type Light } from "./field";
import type { Cell, NeuronGraph } from "./graph";
import { SpatialGrid } from "./grid";
import { connectNearby, type Page, seedNetwork, type Size } from "./layout";
import { between, seeded } from "./random";
import {
  axonBetween,
  drawCell,
  drawGlow,
  drawPulse,
  drawRibs,
  type Palette,
  reachOf,
  stampCell,
  stampGlow,
  strokeAxon,
} from "./render";
import { Simulation } from "./simulate";
import { isPageMoving } from "./stage";
import { themeColor } from "./theme";
import { wakeOrder } from "./wake";

const SEED = 20270112;
/** Cells at the start, and the most there can be after visitors grow some. */
const WIDE = { start: 44, most: 60 };
const NARROW = { start: 17, most: 25 };
const NARROW_BELOW = 700;
/** Sharper than this is not visible in moving, partly blurred drawings. */
const MOST_PIXELS = 1.5;

const CURSOR_REACH = 170;
const GRAB_REACH = 34;
const CLICK_REACH = 260;
const GROW_TIME = 1100;
/** How long the first signal needs to reach the last cell. */
const WAKE_TIME = 1500;
/** How long a cell shows its number when the signal reaches it. */
const LABEL_TIME = 900;

/** How strongly a cell returns to its place, and pulls its neighbours along. */
const SPRING = 34;
const TUG = 16;
const DAMPING = 7;

type Point = { x: number; y: number };

type Options = {
  /** Dimmer and slower, for pages where people work. */
  quiet: boolean;
  /** One picture and no movement, for visitors who prefer reduced motion. */
  still: boolean;
  /** Called when the number of cells or of fired cells changed. */
  onChange?: (counts: NetworkCounts) => void;
};

type Look = { picture: ReturnType<typeof drawCell>; shownAt: number };

/** Runs the network on one canvas: time, movement, input and drawing. */
export class NeuronEngine {
  private readonly context: CanvasRenderingContext2D;
  private readonly field = new BlockField();
  private readonly random = seeded(SEED ^ 7);
  private readonly colors: Palette;
  private readonly glow: ReturnType<typeof drawGlow>;
  private ribs: CanvasPattern | null = null;

  private size: Size = { width: 0, height: 0 };
  private scale = 1;
  private limit = WIDE;
  private graph!: NeuronGraph;
  private grid!: SpatialGrid<Cell>;
  private simulation!: Simulation;
  private readonly looks = new Map<number, Look>();

  private time = 0;
  private lastFrame = 0;
  private lastField = -Infinity;
  private nextSpark = 1200;
  private frame = 0;
  private cursor: Point | null = null;
  private held: Cell | null = null;
  private flashes: (Point & { at: number })[] = [];
  private reported = "";
  /** Mostly covered by a section, so 20 pictures a second are enough. */
  dimmed = false;
  /** When each cell lights up. Empty when everything is awake. */
  private wakesAt = new Map<number, number>();
  private wokenAt = new Map<number, number>();
  private readonly labelFont: string;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: Options,
  ) {
    this.context = canvas.getContext("2d")!;
    this.colors = {
      base: themeColor("base"),
      signal: themeColor("signal"),
      neuron: themeColor("neuron"),
      text: themeColor("text"),
    };
    const mono = getComputedStyle(document.documentElement).getPropertyValue(
      "--font-space-mono",
    );
    this.labelFont = `11px ${mono || "monospace"}`;
    this.glow = drawGlow(this.colors.signal, MOST_PIXELS);
    this.resize();
  }

  // --- Size ------------------------------------------------------------------

  resize() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const before = this.size;
    // The observer also reports the size it starts with.
    if (width === before.width && height === before.height) return;
    this.size = { width, height };
    this.scale = Math.min(MOST_PIXELS, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.scale);
    this.canvas.height = Math.round(height * this.scale);
    this.ribs = this.context.createPattern(
      drawRibs(this.colors.base, this.scale),
      "repeat",
    );
    this.field.resize(width, height);
    this.lastField = -Infinity;

    const limit = width < NARROW_BELOW ? NARROW : WIDE;
    if (!this.graph || limit !== this.limit) {
      this.limit = limit;
      this.reset();
    } else {
      // Keeps what the visitor built, and spreads it over the new size.
      for (const cell of this.graph.cells()) {
        cell.homeX *= width / before.width;
        cell.homeY *= height / before.height;
        cell.x = cell.homeX;
        cell.y = cell.homeY;
        this.grid.place(cell);
      }
      if (this.options.still) this.drawStill();
    }
  }

  // --- Time ------------------------------------------------------------------

  /** With reduced motion it only moves when the visitor asks for it by playing. */
  start({ asked = false } = {}) {
    if ((this.options.still && !asked) || this.frame) return;
    this.lastFrame = performance.now();
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick);
      const elapsed = now - this.lastFrame;
      // Quiet pages get by with 30 pictures a second.
      if (elapsed < (this.dimmed ? 48 : this.options.quiet ? 30 : 0)) return;
      this.lastFrame = now;
      if (isPageMoving()) return;
      this.step(Math.min(50, elapsed));
      this.draw();
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private step(elapsed: number) {
    this.time += elapsed;
    this.move(elapsed / 1000);
    this.wakeNext();
    if (this.cursor) {
      const { x, y } = this.cursor;
      for (const cell of this.grid.within(x, y, CURSOR_REACH))
        this.simulation.excite(cell.id, elapsed * 0.0021);
    }
    this.simulation.step(elapsed);

    // Now and then a cell fires by itself, as they do in a real dish.
    if (this.time > this.nextSpark) {
      const cell = this.anyCell();
      if (cell) this.simulation.fire(cell.id, this.options.quiet ? 0.35 : 0.6);
      const pause = this.options.quiet ? 4200 : 1500;
      this.nextSpark = this.time + pause * between(this.random, 0.6, 1.5);
    }
    this.report();
  }

  /**
   * The dish starts dark. One signal runs through the network, and every cell
   * it reaches lights up and grows its fibres.
   */
  wake() {
    if (this.options.still) return;
    const order = wakeOrder(this.graph);
    const last = Math.max(1, ...order.values());
    this.wakesAt = new Map(
      [...order].map(([id, hop]) => [
        id,
        this.time + 120 + (hop / last) * WAKE_TIME,
      ]),
    );
  }

  /** Lights everything that is still dark at once. */
  finishWaking() {
    for (const id of this.wakesAt.keys()) this.wakesAt.set(id, this.time);
  }

  private wakeNext() {
    for (const [id, at] of this.wakesAt) {
      if (this.time < at) continue;
      this.wakesAt.delete(id);
      this.wokenAt.set(id, this.time);
      this.simulation.light(id);
    }
  }

  private anyCell(): Cell | undefined {
    const cells = [...this.graph.cells()];
    return cells[Math.floor(this.random() * cells.length)];
  }

  /**
   * Every cell hangs on a spring at its resting place and drifts a little.
   * Connected cells share part of their displacement, so dragging one moves
   * its neighbours too. O(cells + connections).
   */
  private move(seconds: number) {
    const pull = new Map<number, Point>();
    const add = (cell: Cell, x: number, y: number) => {
      const sum = pull.get(cell.id) ?? { x: 0, y: 0 };
      sum.x += x * TUG;
      sum.y += y * TUG;
      pull.set(cell.id, sum);
    };
    for (const [from, to] of this.graph.connections()) {
      const x = to.x - to.homeX - (from.x - from.homeX);
      const y = to.y - to.homeY - (from.y - from.homeY);
      add(from, x, y);
      add(to, -x, -y);
    }
    const kept = Math.exp(-DAMPING * seconds);
    for (const cell of this.graph.cells()) {
      if (cell === this.held) continue;
      const phase = cell.seed % 628;
      const sway = 3 + cell.depth * 2;
      const restX = cell.homeX + Math.sin(this.time / 2900 + phase) * sway;
      const restY = cell.homeY + Math.cos(this.time / 3700 + phase) * sway;
      const tug = pull.get(cell.id);
      cell.velocityX += ((restX - cell.x) * SPRING + (tug?.x ?? 0)) * seconds;
      cell.velocityY += ((restY - cell.y) * SPRING + (tug?.y ?? 0)) * seconds;
      cell.velocityX *= kept;
      cell.velocityY *= kept;
      cell.x += cell.velocityX * seconds;
      cell.y += cell.velocityY * seconds;
      this.grid.place(cell);
    }
  }

  // --- What a visitor can do ---------------------------------------------------

  /** Where the cursor is, or null when it left. True above a cell that can be dragged. */
  hover(point: Point | null): boolean {
    this.cursor = point;
    return !!point && !!this.grid.nearest(point.x, point.y, GRAB_REACH);
  }

  /** Fires the cell closest to a point, or a random one. */
  fire(point?: Point) {
    const cell = point
      ? this.grid.nearest(point.x, point.y, CLICK_REACH)
      : this.anyCell();
    const place = point ?? cell;
    if (place) this.flash(place);
    if (cell) this.simulation.fire(cell.id);
    this.report();
  }

  /** Picks up the cell at a point. False when there is none. */
  grab({ x, y }: Point): boolean {
    this.held = this.grid.nearest(x, y, GRAB_REACH) ?? null;
    return !!this.held;
  }

  drag({ x, y }: Point) {
    if (!this.held) return;
    this.held.x = x;
    this.held.y = y;
    this.grid.place(this.held);
  }

  /** Lets go. The cell stays where it was dropped. */
  release() {
    if (!this.held) return;
    this.held.homeX = this.held.x;
    this.held.homeY = this.held.y;
    this.held.velocityX = 0;
    this.held.velocityY = 0;
    this.held = null;
  }

  /** Grows a cell at a point, or at a random place. The oldest grown one makes room. */
  grow(point?: Point) {
    if (this.graph.size >= this.limit.most) {
      for (const cell of this.graph.cells()) {
        if (!cell.grown) continue;
        this.graph.remove(cell.id);
        this.grid.remove(cell);
        this.looks.delete(cell.id);
        break;
      }
    }
    const { width, height } = this.size;
    const cell = this.graph.add({
      x: point?.x ?? between(this.random, 0.15, 0.85) * width,
      y: point?.y ?? between(this.random, 0.15, 0.85) * height,
      depth: 1,
      seed: Math.floor(this.random() * 2 ** 31),
      grown: true,
    });
    connectNearby(this.graph, cell);
    this.grid.place(cell);
    this.flash(cell);
    this.report();
  }

  /** Stops every signal, and stays silent for a while. */
  calm() {
    this.simulation.calm();
    this.flashes = [];
    this.nextSpark = this.time + 12_000;
  }

  /** Back to the first layout. */
  reset() {
    this.held = null;
    this.flashes = [];
    this.looks.clear();
    this.wakesAt.clear();
    this.wokenAt.clear();
    this.graph = seedNetwork(
      this.size,
      this.limit.start,
      SEED,
      this.readPage(),
    );
    this.grid = new SpatialGrid<Cell>(120);
    for (const cell of this.graph.cells()) this.grid.place(cell);
    this.simulation = new Simulation(this.graph);
    if (this.options.still) this.drawStill();
    this.report();
  }

  /** Asks the page where its large text is, so the first cells stay clear of it. */
  private readPage(): Page {
    const main = document.getElementById("main")?.getBoundingClientRect();
    const text = document.querySelectorAll("[data-keep-clear]");
    return {
      width: main?.right || this.size.width,
      text: [...text].map((element) => element.getBoundingClientRect()),
    };
  }

  private flash({ x, y }: Point) {
    this.flashes.push({ x, y, at: this.time });
  }

  private report() {
    const cells = this.graph.size;
    const { fired } = this.simulation;
    const text = `${cells} ${fired}`;
    if (text === this.reported) return;
    this.reported = text;
    const connections = [...this.graph.connections()].length;
    this.options.onChange?.({ cells, connections, fired });
  }

  // --- Drawing -----------------------------------------------------------------

  /** Everything at once and in place, with a few cells lit. */
  private drawStill() {
    let index = 0;
    for (const cell of this.graph.cells()) {
      const picture =
        this.looks.get(cell.id)?.picture ??
        drawCell(cell, this.colors, this.scale);
      this.looks.set(cell.id, { picture, shownAt: -GROW_TIME });
      if (index++ % 7 === 0) this.simulation.fire(cell.id, 0.6);
    }
    this.simulation.step(160);
    this.draw();
  }

  /** Draws the picture of a cell if there is time left for it in this frame. */
  private lookOf(cell: Cell, budget: { left: number }): Look | undefined {
    let look = this.looks.get(cell.id);
    if (!look && budget.left > 0) {
      budget.left -= 1;
      const picture = drawCell(cell, this.colors, this.scale);
      look = { picture, shownAt: this.time };
      this.looks.set(cell.id, look);
    }
    return look;
  }

  private draw() {
    const { context, size, colors } = this;
    const opacity = this.options.quiet ? 0.42 : 1;
    context.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, size.width, size.height);

    if (this.time - this.lastField > (this.options.quiet ? 200 : 66)) {
      this.lastField = this.time;
      this.field.paint(this.time, colors.signal, this.lights());
    }
    this.field.draw(context, opacity);
    if (this.ribs) {
      context.globalAlpha = 0.75;
      context.fillStyle = this.ribs;
      context.fillRect(0, 0, size.width, size.height);
    }

    // At most two new pictures per frame, so the page never stutters.
    const budget = { left: 2 };
    const layers: Cell[][] = [[], [], []];
    const grownTo = new Map<number, number>();
    for (const cell of this.graph.cells()) {
      layers[cell.depth].push(cell);
      const look = this.lookOf(cell, budget);
      const since = Math.max(
        look?.shownAt ?? this.time,
        this.wakesAt.get(cell.id) ?? this.wokenAt.get(cell.id) ?? -Infinity,
      );
      const age = Math.max(0, (this.time - since) / GROW_TIME);
      grownTo.set(cell.id, 1 - (1 - Math.min(1, age)) ** 4);
    }

    context.lineCap = "round";
    for (const [from, to] of this.graph.connections()) {
      const grown = Math.min(grownTo.get(from.id)!, grownTo.get(to.id)!);
      if (grown <= 0) continue;
      const depth = (from.depth + to.depth) / 2;
      const curve = axonBetween(from, to);
      strokeAxon(context, curve, colors.signal, depth, grown * opacity);
    }
    for (const layer of layers)
      for (const cell of layer)
        this.drawOne(cell, grownTo.get(cell.id)!, opacity);
    this.drawPulses(opacity);
    this.drawLabels();
    context.globalAlpha = 1;
  }

  /** The number of a cell, for a moment after the first signal reached it. */
  private drawLabels() {
    const { context, colors } = this;
    context.font = this.labelFont;
    context.fillStyle = colors.signal;
    for (const [id, at] of this.wokenAt) {
      const left = 1 - (this.time - at) / LABEL_TIME;
      const cell = this.graph.get(id);
      if (left <= 0 || !cell) continue;
      if (cell.depth === 0) continue;
      context.globalAlpha = Math.min(1, left * 2);
      const name = `cell ${String(id).padStart(2, "0")}`;
      context.fillText(name, cell.x + 20, cell.y - 16);
    }
  }

  private drawOne(cell: Cell, grown: number, opacity: number) {
    const look = this.looks.get(cell.id);
    if (!look) return;
    const glow = this.simulation.glowOf(cell.id) * opacity;
    if (grown <= 0) return;
    const size = 0.25 + 0.75 * grown;
    stampCell(this.context, cell, look.picture, size, glow, grown * opacity);
    if (glow > 0.05)
      stampGlow(
        this.context,
        this.glow,
        cell,
        reachOf(cell) * 0.75,
        glow * 0.7,
      );
  }

  private drawPulses(opacity: number) {
    for (const pulse of this.simulation.pulses) {
      const from = this.graph.get(pulse.from);
      const to = this.graph.get(pulse.to);
      if (!from || !to) continue;
      drawPulse(
        this.context,
        this.glow,
        axonBetween(from, to),
        this.simulation.progress(pulse),
        pulse.strength,
        opacity,
      );
    }
  }

  /** What brightens the field: the cursor, recent clicks and firing cells. */
  private lights(): Light[] {
    const lights: Light[] = [];
    if (this.cursor)
      lights.push({ ...this.cursor, radius: 260, strength: 0.42 });
    this.flashes = this.flashes.filter(({ at }) => this.time - at < 1400);
    for (const { x, y, at } of this.flashes) {
      const age = (this.time - at) / 1400;
      const radius = 120 + 420 * (1 - (1 - age) ** 3);
      lights.push({ x, y, radius, strength: 1.1 * (1 - age) });
    }
    for (const cell of this.graph.cells()) {
      const glow = this.simulation.glowOf(cell.id);
      if (glow > 0.35 && cell.depth > 0)
        lights.push({
          x: cell.x,
          y: cell.y,
          radius: 170,
          strength: glow * 0.4,
        });
    }
    return lights;
  }
}
