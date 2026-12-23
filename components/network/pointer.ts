import type { NeuronEngine } from "./engine";

/** Text and controls keep their own clicks. Everything else is background. */
const NOT_BACKGROUND =
  "a, button, input, textarea, select, label, summary, form, h1, h2, h3, h4, p, li, dt, dd, pre, code, table, [data-solid]";
/** How long a press takes to grow a cell, in milliseconds. */
const HOLD_TIME = 420;
/** A pointer that moved fewer pixels than this was a click. */
const CLICK_SLOP = 6;

type Press = {
  id: number;
  x: number;
  y: number;
  grabbed: boolean;
  moved: boolean;
  grew: boolean;
  timer: number;
};

/**
 * Turns mouse and touch on the empty parts of the page into actions: click to
 * fire, drag to move, hold to grow. Returns the function that stops it.
 */
export function listenToPointer(
  getEngine: () => NeuronEngine | null,
): () => void {
  const root = document.documentElement;
  let press: Press | null = null;

  const inPlay = () => root.dataset.play !== undefined;
  const onBackground = ({ target }: Event) =>
    target instanceof Element && !target.closest(NOT_BACKGROUND);

  function down(event: PointerEvent) {
    const engine = getEngine();
    if (!engine || event.button !== 0 || !event.isPrimary) return;
    if (!onBackground(event)) return;
    // A finger scrolls the page, so outside play mode it can only tap.
    const canHold = event.pointerType === "mouse" || inPlay();
    const point = { x: event.clientX, y: event.clientY };
    const grabbed = canHold && engine.grab(point);
    const grow = () => {
      if (!press || press.moved) return;
      press.grew = true;
      engine.grow(point);
    };
    press = {
      id: event.pointerId,
      ...point,
      grabbed,
      moved: false,
      grew: false,
      timer: canHold && !grabbed ? window.setTimeout(grow, HOLD_TIME) : 0,
    };
  }

  function move(event: PointerEvent) {
    const engine = getEngine();
    if (!engine) return;
    const point = { x: event.clientX, y: event.clientY };
    if (press?.id === event.pointerId) {
      if (Math.hypot(point.x - press.x, point.y - press.y) > CLICK_SLOP)
        press.moved = true;
      if (press.grabbed && press.moved) engine.drag(point);
    }
    if (event.pointerType !== "mouse") return;
    const overCell = engine.hover(point) && onBackground(event);
    root.toggleAttribute("data-grab", overCell || !!press?.grabbed);
  }

  function up(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    const { moved, grew, timer } = press;
    press = null;
    window.clearTimeout(timer);
    const engine = getEngine();
    engine?.release();
    if (event.type === "pointerup" && !moved && !grew)
      engine?.fire({ x: event.clientX, y: event.clientY });
  }

  function leave() {
    getEngine()?.hover(null);
    root.removeAttribute("data-grab");
  }

  // Otherwise dragging a cell would also select the text it passes.
  function select(event: Event) {
    if (press?.grabbed) event.preventDefault();
  }

  window.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  root.addEventListener("pointerleave", leave);
  document.addEventListener("selectstart", select);
  return () => {
    window.clearTimeout(press?.timer);
    window.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    root.removeEventListener("pointerleave", leave);
    document.removeEventListener("selectstart", select);
    leave();
  };
}
