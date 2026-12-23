import { seeded } from "../random";
import { drawCell } from "../render";
import type { Point, Scene } from "../stage";
import { themeColor } from "../theme";

/** Size of a tile, and of the blocks it can break into. 0 is the sharp picture. */
const TILE = 48;
const BLOCKS = [48, 24, 12, 0];
const CURSOR_REACH = 130;

type Tile = { x: number; y: number; order: number };

/**
 * A picture that comes together while it is scrolled into view: every tile goes
 * from one block to four, to sixteen, to the sharp picture. Near the cursor the
 * tiles break up again.
 *
 * The picture is the <img> next to the canvas. As long as there is none, it is
 * one large nerve cell.
 */
class Portrait implements Scene {
  private size = { width: 0, height: 0 };
  /** The picture once per block size, each one pixel per block. */
  private versions: HTMLCanvasElement[] = [];
  private tiles: Tile[] = [];
  private cursor: Point | null = null;
  private settled = false;
  private scale = 1;

  constructor(private readonly context: CanvasRenderingContext2D) {
    const photo = this.photo();
    if (photo && !photo.complete)
      photo.addEventListener("load", () => this.prepare(), { once: true });
  }

  private photo(): HTMLImageElement | null {
    return this.context.canvas.parentElement!.querySelector("img");
  }

  resize(width: number, height: number, scale: number) {
    this.size = { width, height };
    this.scale = scale;
    const random = seeded(12);
    this.tiles = [];
    for (let y = 0; y < height; y += TILE)
      for (let x = 0; x < width; x += TILE) {
        // From the bottom up, with some disorder.
        const order = (1 - y / height) * 0.55 + random() * 0.45;
        this.tiles.push({ x, y, order });
      }
    this.prepare();
  }

  private prepare() {
    const { width, height } = this.size;
    if (!width) return;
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
  }

  private sharp(): HTMLCanvasElement {
    const { width, height } = this.size;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * this.scale);
    canvas.height = Math.round(height * this.scale);
    const context = canvas.getContext("2d")!;
    context.scale(this.scale, this.scale);
    const photo = this.photo();
    if (photo?.complete && photo.naturalWidth) {
      // Fills the box like `object-fit: cover`, and keeps the head in it.
      const grow = Math.max(
        width / photo.naturalWidth,
        height / photo.naturalHeight,
      );
      const w = photo.naturalWidth * grow;
      const h = photo.naturalHeight * grow;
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

  draw() {
    if (!this.versions.length) return;
    const { context, cursor } = this;
    const progress = this.progress();
    context.imageSmoothingEnabled = false;
    for (const { x, y, order } of this.tiles) {
      // Each tile has its own short time in which it gets sharper.
      const own = (progress * 1.5 - order) / 0.5;
      if (own <= 0) continue;
      let step = Math.min(BLOCKS.length - 1, Math.floor(own * BLOCKS.length));
      if (cursor && !this.settled) {
        const middle = TILE / 2;
        const far = Math.hypot(x + middle - cursor.x, y + middle - cursor.y);
        const near = Math.floor((far / CURSOR_REACH) * BLOCKS.length);
        step = Math.min(step, near);
      }
      this.drawTile(x, y, step);
    }
    context.imageSmoothingEnabled = true;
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
}

export const portrait = (context: CanvasRenderingContext2D) =>
  new Portrait(context);
