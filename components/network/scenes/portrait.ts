import { seeded } from "../random";
import { drawCell } from "../render";
import type { Point, Scene } from "../stage";
import { themeColor } from "../theme";
import { growPhotoCells, type PhotoNetwork } from "./photo-cells";
import { TileTrail } from "./tile-trail";

/** Size of a tile, and of the blocks it can break into. 0 is the sharp picture. */
const TILE = 48;
const BLOCKS = [48, 24, 12, 0];
const SHARP = BLOCKS.length - 1;
/** How far the picture leans towards the cursor, in pixels. */
const LEAN = { x: 12, y: 6 };
/** How long the lean takes to come about two thirds of its way, in milliseconds. */
const LEAN_TIME = 180;
/** The cells are at full strength before their tile is fully open. */
const GLOW = 1.8;

const within = (value: number, limit: number) =>
  Math.min(limit, Math.max(-limit, value));

/**
 * A picture that comes together while it is scrolled into view: every tile goes
 * from one block to four, to sixteen, to the sharp picture.
 *
 * The cursor is a microscope over it. Around it the tiles open into blocks again
 * and show a network of cells inside, and they close behind it. The whole
 * picture leans a little towards the cursor.
 *
 * The picture is the <img> next to the canvas. Without one, it is one large
 * nerve cell.
 */
class Portrait implements Scene {
  /** A little higher than the canvas, so leaning up never shows its end. */
  private size = { width: 0, height: 0 };
  /** The picture once per block size, each one pixel per block. */
  private versions: HTMLCanvasElement[] = [];
  /** When each tile appears, from 0 to 1. */
  private order: number[] = [];
  private trail = new TileTrail(0, 0, TILE);
  private network: PhotoNetwork = { cells: [], links: [] };
  private cursor: Point | null = null;
  /** Where the cursor was in the last frame, on the picture. */
  private before: Point | null = null;
  private lean = { x: 0, y: 0 };
  private settled = false;
  private scale = 1;
  private readonly light = themeColor("signal");

  constructor(private readonly context: CanvasRenderingContext2D) {}

  private photo(): HTMLImageElement | null {
    return this.context.canvas.parentElement!.querySelector("img");
  }

  watch(repaint: () => void) {
    const photo = this.photo();
    const loaded = () => {
      this.prepare();
      repaint();
    };
    photo?.addEventListener("load", loaded);
    return () => photo?.removeEventListener("load", loaded);
  }

  resize(width: number, height: number, scale: number) {
    this.size = { width, height: height + LEAN.y };
    this.scale = scale;
    this.trail = new TileTrail(width, this.size.height, TILE);
    const random = seeded(12);
    this.order = Array.from({ length: this.trail.size }, (_, index) => {
      // From the bottom up, with some disorder.
      const { y } = this.placeOf(index);
      return (1 - y / this.size.height) * 0.55 + random() * 0.45;
    });
    this.prepare();
  }

  private placeOf(index: number): Point {
    const { columns } = this.trail;
    return {
      x: (index % columns) * TILE,
      y: Math.floor(index / columns) * TILE,
    };
  }

  private prepare() {
    const { width, height } = this.size;
    const photo = this.photo();
    if (!width || (photo && !photo.complete)) return;
    const sharp = this.sharp();
    this.versions = BLOCKS.map((block) => {
      if (!block) return sharp;
      const small = document.createElement("canvas");
      small.width = Math.ceil(width / block);
      small.height = Math.ceil(height / block);
      const context = small.getContext("2d")!;
      context.imageSmoothingQuality = "high";
      context.drawImage(sharp, 0, 0, width / block, height / block);
      return small;
    });
    // Only a photo has something to look into.
    if (photo) this.network = this.grow();
  }

  /** Reads how dark the photo is from its version in small blocks. */
  private grow(): PhotoNetwork {
    const step = SHARP - 1;
    const small = this.versions[step];
    const { data } = small
      .getContext("2d")!
      .getImageData(0, 0, small.width, small.height);
    const darkness = ({ x, y }: Point) => {
      const column = Math.floor(x / BLOCKS[step]);
      const row = Math.floor(y / BLOCKS[step]);
      const pixel = (row * small.width + column) * 4;
      // The photo is grey, so one color channel says it all. The fourth is how
      // solid the pixel is: at the edge there may be only half a block.
      return (1 - data[pixel] / 255) * (data[pixel + 3] / 255);
    };
    return growPhotoCells(this.size, darkness, 41);
  }

  private sharp(): HTMLCanvasElement {
    const { width, height } = this.size;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * this.scale);
    canvas.height = Math.round(height * this.scale);
    const context = canvas.getContext("2d")!;
    context.scale(this.scale, this.scale);
    const photo = this.photo();
    if (photo?.naturalWidth) {
      // Fills the box like `object-fit: cover`, and keeps the head in it.
      const grow = Math.max(
        width / photo.naturalWidth,
        height / photo.naturalHeight,
      );
      const w = photo.naturalWidth * grow;
      const h = photo.naturalHeight * grow;
      context.imageSmoothingQuality = "high";
      context.drawImage(photo, (width - w) / 2, (height - h) * 0.3, w, h);
      return canvas;
    }
    const ink = themeColor("on-signal");
    const cell = drawCell(
      { depth: 1, seed: 20270112 },
      { base: ink, signal: ink, neuron: ink, text: themeColor("signal") },
      (Math.max(width, height) / 230) * this.scale,
    );
    const side = Math.max(width, height) * 1.12;
    context.drawImage(
      cell.canvas,
      (width - side) / 2,
      (height - side) / 2,
      side,
      side,
    );
    return canvas;
  }

  hover(point: Point | null) {
    this.cursor = point;
  }

  settle() {
    this.settled = true;
  }

  /** From 0, when the picture enters the screen, to 1, when it is well inside. */
  private progress(): number {
    if (this.settled) return 1;
    const { top } = this.context.canvas.getBoundingClientRect();
    const way = 1 - top / window.innerHeight;
    return Math.min(1, Math.max(0, (way - 0.1) / 0.75));
  }

  /** Moves the lean and the trail on by `elapsed` milliseconds. */
  private follow(elapsed: number) {
    const { cursor, lean, size, trail } = this;
    // The cursor may be anywhere in the section, also far next to the picture.
    const goal = cursor
      ? {
          x: within((cursor.x / size.width - 0.5) * 2 * LEAN.x, LEAN.x),
          y: within((cursor.y / size.height - 0.5) * 2 * LEAN.y, LEAN.y),
        }
      : { x: 0, y: 0 };
    // The same speed at 60 and at 144 pictures a second.
    const part = 1 - Math.exp(-elapsed / LEAN_TIME);
    lean.x += (goal.x - lean.x) * part;
    lean.y += (goal.y - lean.y) * part;

    trail.close(elapsed);
    const point = cursor && { x: cursor.x - lean.x, y: cursor.y - lean.y };
    if (point) trail.touch(this.before ?? point, point);
    this.before = point;
  }

  draw(elapsed: number) {
    if (!this.versions.length) return;
    const { context, lean, order, scale, trail } = this;
    if (!this.settled) this.follow(elapsed);
    const progress = this.progress();
    context.save();
    // Whole pixels only: in between, the tiles would show seams.
    context.translate(
      Math.round(lean.x * scale) / scale,
      Math.round(lean.y * scale) / scale,
    );
    context.imageSmoothingEnabled = false;
    for (let index = 0; index < order.length; index++) {
      // Each tile has its own short time in which it gets sharper.
      const own = (progress * 1.5 - order[index]) / 0.5;
      if (own <= 0) continue;
      const arrived = Math.min(SHARP, Math.floor(own * BLOCKS.length));
      const closed = Math.floor((1 - trail.at(index)) * BLOCKS.length);
      const { x, y } = this.placeOf(index);
      this.drawTile(x, y, Math.min(arrived, closed));
    }
    context.imageSmoothingEnabled = true;
    this.drawNetwork(progress);
    context.restore();
  }

  private drawTile(x: number, y: number, step: number) {
    const picture = this.versions[step];
    const pixels = BLOCKS[step] ? 1 / BLOCKS[step] : this.scale;
    const side = TILE * pixels;
    this.context.drawImage(
      picture,
      x * pixels,
      y * pixels,
      side,
      side,
      x,
      y,
      TILE,
      TILE,
    );
  }

  /** The cells inside the tiles that are open. They fade as their tile closes. */
  private drawNetwork(progress: number) {
    // While the picture still comes together, there is nothing to look into.
    if (progress < 1) return;
    const { context, light, network, trail } = this;
    context.strokeStyle = context.fillStyle = light;
    context.lineWidth = 1.25;
    for (const [from, to] of network.links) {
      const open = Math.min(trail.under(from), trail.under(to));
      if (!open) continue;
      context.globalAlpha = Math.min(1, open * GLOW);
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
    }
    for (const cell of network.cells) {
      const open = trail.under(cell);
      if (!open) continue;
      context.globalAlpha = Math.min(1, open * GLOW);
      context.beginPath();
      context.arc(cell.x, cell.y, cell.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }
}

export const portrait = (context: CanvasRenderingContext2D) =>
  new Portrait(context);
