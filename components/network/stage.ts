export type Point = { x: number; y: number };

/** Something that draws itself into a canvas. Sizes and places are in CSS pixels. */
export type Scene = {
  resize(width: number, height: number, scale: number): void;
  /** Moves on by `elapsed` milliseconds and draws. A 2D canvas is already empty. */
  draw(elapsed: number): void;
  /** Goes to a state worth looking at, for visitors who prefer reduced motion. */
  settle?(): void;
  hover?(point: Point | null): void;
  /**
   * For scenes that show something from outside. `repaint` only does something
   * while the picture stands still. Returns the function that stops watching.
   */
  watch?(repaint: () => void): () => void;
};

/** In a stack of cards: the next one lies over a good part of this one. */
function isBuried(canvas: HTMLCanvasElement): boolean {
  const next = canvas.closest("li")?.nextElementSibling;
  if (!next) return false;
  const { top, height } = canvas.getBoundingClientRect();
  return next.getBoundingClientRect().top <= top + height * 0.65;
}

/**
 * The console slides open or shut right now, see `console-motion.tsx`. Drawings
 * stand still for that moment, so the browser has all its time for the motion.
 */
export const isPageMoving = () =>
  document.documentElement.dataset.console !== undefined;

/** Sharper than this is not visible in moving drawings. */
const MOST_PIXELS = 1.5;

/** Runs a scene that draws with Canvas 2D. */
export function runScene(
  canvas: HTMLCanvasElement,
  create: (context: CanvasRenderingContext2D) => Scene,
): () => void {
  const context = canvas.getContext("2d")!;
  return runStage(canvas, create(context), (scale) => {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  });
}

/**
 * Runs any scene: size, time and cursor. It only draws while the canvas is on
 * the screen and the tab is visible. `clear` empties the canvas before every
 * picture, unless the scene does that itself. Returns the function that ends it.
 */
export function runStage(
  canvas: HTMLCanvasElement,
  scene: Scene,
  clear?: (scale: number) => void,
): () => void {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // The canvas lets the pointer through, so its section listens instead.
  const area = canvas.closest<HTMLElement>("[data-scene]") ?? canvas;
  let scale = 1;
  let frame = 0;
  let last = 0;
  let onScreen = false;

  function paint(elapsed: number) {
    clear?.(scale);
    scene.draw(elapsed);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    scale = Math.min(MOST_PIXELS, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    scene.resize(width, height, scale);
    if (reduced.matches) scene.settle?.();
    paint(0);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (isPageMoving() || isBuried(canvas)) {
      last = now;
      return;
    }
    paint(Math.min(50, Math.max(0, now - last)));
    last = now;
  }

  function startOrStop() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!onScreen || document.hidden || reduced.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    const { left, top } = canvas.getBoundingClientRect();
    scene.hover?.({ x: event.clientX - left, y: event.clientY - top });
  }
  const leave = () => scene.hover?.(null);
  const changeMotion = () => {
    resize();
    startOrStop();
  };

  const unwatch = scene.watch?.(() => {
    if (!reduced.matches) return;
    scene.settle?.();
    paint(0);
  });
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const visible = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      startOrStop();
    },
    // A thin strip at the edge of the screen can stand still.
    { rootMargin: "-10% 0px" },
  );
  visible.observe(canvas);
  document.addEventListener("visibilitychange", startOrStop);
  reduced.addEventListener("change", changeMotion);
  area.addEventListener("pointermove", move, { passive: true });
  area.addEventListener("pointerleave", leave);

  return () => {
    cancelAnimationFrame(frame);
    unwatch?.();
    sizes.disconnect();
    visible.disconnect();
    document.removeEventListener("visibilitychange", startOrStop);
    reduced.removeEventListener("change", changeMotion);
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerleave", leave);
  };
}
