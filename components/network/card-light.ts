import { BlockField } from "./field";
import { drawRibs } from "./render";
import { themeColor } from "./theme";

const FADE_IN = 260;
const FADE_OUT = 900;
/** How long the first flash takes to run through the card. */
const FLASH = 700;

/**
 * The light in one card. It fires where the cursor comes in, like a cell, then
 * follows the cursor a little late. After the cursor left it fades out in the
 * steps of the field, and removes its canvas.
 */
export class CardLight {
  private readonly canvas = document.createElement("canvas");
  private readonly context = this.canvas.getContext("2d")!;
  private readonly field = new BlockField({
    block: { width: 34, height: 34 },
    opacity: 0.32,
    ambient: -0.12,
  });
  private readonly color = themeColor("signal");
  private readonly ribs: CanvasPattern | null;
  private readonly width: number;
  private readonly height: number;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  private goal: { x: number; y: number };
  private at: { x: number; y: number } | null = null;
  private power = 0;
  private inside = true;
  private age = 0;
  private last = performance.now();
  private frame = 0;

  constructor(
    private readonly holder: HTMLElement,
    private readonly onEnd: () => void,
  ) {
    this.width = holder.clientWidth;
    this.height = holder.clientHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.className = "size-full";
    this.goal = { x: this.width / 2, y: this.height / 2 };
    this.ribs = this.context.createPattern(
      drawRibs(themeColor("surface"), 1),
      "repeat",
    );
    this.field.resize(this.width, this.height);
    holder.append(this.canvas);
    if (this.still) this.power = 1;
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Without a place, for example for the keyboard, it shines in the middle. */
  move(clientX?: number, clientY?: number) {
    this.inside = true;
    if (clientX === undefined || clientY === undefined) return;
    const { left, top } = this.holder.getBoundingClientRect();
    this.goal = { x: clientX - left, y: clientY - top };
    this.at ??= { ...this.goal };
  }

  leave() {
    this.inside = false;
  }

  end() {
    cancelAnimationFrame(this.frame);
    this.canvas.remove();
    this.onEnd();
  }

  private readonly tick = (now: number) => {
    // The first frame can carry a time from just before the light was made.
    const elapsed = Math.min(50, Math.max(0, now - this.last));
    this.last = now;
    this.age += elapsed;
    this.power += this.inside ? elapsed / FADE_IN : -elapsed / FADE_OUT;
    if (this.still) this.power = this.inside ? 1 : 0;
    this.power = Math.min(1, this.power);
    if (!this.inside && this.power <= 0) return this.end();

    const at = (this.at ??= { ...this.goal });
    const catchUp = 1 - Math.exp(-elapsed / 110);
    at.x += (this.goal.x - at.x) * catchUp;
    at.y += (this.goal.y - at.y) * catchUp;
    this.draw(at);
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw(at: { x: number; y: number }) {
    const { context, width, height } = this;
    const lights = [{ ...at, radius: 230, strength: 1.15 * this.power }];
    const flash = this.age / FLASH;
    if (flash < 1 && !this.still)
      lights.push({
        ...at,
        radius: 80 + 620 * flash,
        strength: 0.8 * (1 - flash),
      });
    this.field.paint(this.still ? 0 : this.age * 5, this.color, lights);
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    this.field.draw(context, 1);
    if (!this.ribs) return;
    context.globalAlpha = 0.6;
    context.fillStyle = this.ribs;
    context.fillRect(0, 0, width, height);
  }
}
