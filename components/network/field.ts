/** A place that lights up the field, for example a click or a firing cell. */
export type Light = { x: number; y: number; radius: number; strength: number };

const LEVELS = 4;

type Options = {
  block: { width: number; height: number };
  /** Opacity of the brightest blocks. */
  opacity: number;
  /** How bright the field is by itself, without any light. */
  ambient: number;
};

const BACKGROUND: Options = {
  block: { width: 36, height: 30 },
  opacity: 0.136,
  ambient: 0.12,
};

/**
 * The slow, blocky light behind the cells and inside the cards. It is painted
 * into a tiny picture, one pixel per block, and stretched without smoothing. So
 * 1,300 blocks cost one copy per frame, and are only repainted a few times a second.
 */
export class BlockField {
  private readonly canvas = document.createElement("canvas");
  private readonly context = this.canvas.getContext("2d")!;

  constructor(private readonly options: Options = BACKGROUND) {}

  resize(width: number, height: number) {
    const { block } = this.options;
    this.canvas.width = Math.ceil(width / block.width);
    this.canvas.height = Math.ceil(height / block.height);
  }

  paint(time: number, color: string, lights: readonly Light[]) {
    const { block, opacity, ambient } = this.options;
    const { width, height } = this.canvas;
    this.context.clearRect(0, 0, width, height);
    this.context.fillStyle = color;
    for (let row = 0; row < height; row++)
      for (let column = 0; column < width; column++) {
        let value = drift(column / 9, row / 7, time) + ambient;
        const x = (column + 0.5) * block.width;
        const y = (row + 0.5) * block.height;
        for (const light of lights) {
          const near = 1 - Math.hypot(light.x - x, light.y - y) / light.radius;
          if (near > 0) value += near * light.strength;
        }
        // Rounded to a few levels, which gives the stepped edges.
        const level = Math.min(LEVELS, Math.floor(value * LEVELS));
        if (level <= 0) continue;
        this.context.globalAlpha = (level / LEVELS) * opacity;
        this.context.fillRect(column, row, 1, 1);
      }
  }

  draw(context: CanvasRenderingContext2D, opacity: number) {
    const { block } = this.options;
    context.imageSmoothingEnabled = false;
    context.globalAlpha = opacity;
    context.drawImage(
      this.canvas,
      0,
      0,
      this.canvas.width * block.width,
      this.canvas.height * block.height,
    );
    context.imageSmoothingEnabled = true;
  }
}

/** Slow waves that never line up, so the pattern doesn't visibly repeat. */
function drift(x: number, y: number, time: number): number {
  const t = time / 9000;
  const sum =
    Math.sin(x * 1.3 + t * 1.1 + Math.sin(y * 0.9 - t)) +
    Math.sin(y * 1.7 - t * 0.8 + Math.sin(x * 0.6 + t * 0.5)) +
    Math.sin((x + y) * 0.8 + t * 0.6);
  return sum / 5;
}
