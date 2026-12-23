export type Point = { x: number; y: number };

/** Something that draws itself into a canvas. Sizes and places are in CSS pixels. */
export type Scene = {
  resize(width: number, height: number, scale: number): void;
  /** Moves on by `elapsed` milliseconds and draws. The canvas is already empty. */
  draw(elapsed: number): void;
  /** Goes to a state worth looking at, for visitors who prefer reduced motion. */
  settle?(): void;
  hover?(point: Point | null): void;
};

/** In a stack of cards: the next one already lies on top of this one. */
function isBuried(canvas: HTMLCanvasElement): boolean {
  const next = canvas.closest("li")?.nextElementSibling;
  if (!next) return false;
  const { top } = canvas.getBoundingClientRect();
  return next.getBoundingClientRect().top <= top + 8;
}

/** Sharper than this is not visible in moving drawings. */
const MOST_PIXELS = 1.5;

/**
 * Runs a scene: size, time and cursor. It only draws while the canvas is on the
 * screen and the tab is visible. Returns the function that ends it.
 */
export function runScene(
  canvas: HTMLCanvasElement,
  create: (context: CanvasRenderingContext2D) => Scene,
): () => void {
  const context = canvas.getContext("2d")!;
  const scene = create(context);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // The canvas lets the pointer through, so its section listens instead.
  const area = canvas.closest<HTMLElement>("[data-scene]") ?? canvas;
  let scale = 1;
  let frame = 0;
  let last = 0;
  let onScreen = false;

  function paint(elapsed: number) {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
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
    if (isBuried(canvas)) {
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

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const visible = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    startOrStop();
  });
  visible.observe(canvas);
  document.addEventListener("visibilitychange", startOrStop);
  reduced.addEventListener("change", changeMotion);
  area.addEventListener("pointermove", move, { passive: true });
  area.addEventListener("pointerleave", leave);

  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    visible.disconnect();
    document.removeEventListener("visibilitychange", startOrStop);
    reduced.removeEventListener("change", changeMotion);
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerleave", leave);
  };
}
