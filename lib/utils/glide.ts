/** Longest time a jump inside a page may take, in milliseconds. */
const LONGEST = 420;
/** Must match `scroll-padding-top` in globals.css. */
const BELOW_TABS = 64;

/**
 * Where a glide starts. The browser's own smooth scroll takes longer the
 * farther it goes, so a far jump first moves close to its goal at once.
 */
export function glideStart(from: number, to: number, screen: number): number {
  const distance = to - from;
  if (Math.abs(distance) <= screen * 2) return from;
  return to - Math.sign(distance) * screen * 0.8;
}

/** Fast at first, then slowly to a stop. */
export const easeOut = (time: number) => 1 - (1 - time) ** 4;

let stop: (() => void) | undefined;

/**
 * Scrolls to a section, or to the top. Any wheel, key or touch takes over at
 * once. `onArrive` only runs when the glide was not interrupted.
 */
export function glideTo(id: string | null, onArrive?: () => void): void {
  stop?.();
  const target = id === null ? null : document.getElementById(id);
  if (id !== null && !target) return;
  // Read again in every frame: sections above may still change their height.
  const goal = () => {
    if (!target) return 0;
    const last = document.documentElement.scrollHeight - window.innerHeight;
    const top = target.getBoundingClientRect().top + window.scrollY;
    return Math.max(0, Math.min(last, top - BELOW_TABS));
  };
  const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    jump(goal());
    onArrive?.();
    return;
  }

  const start = glideStart(window.scrollY, goal(), window.innerHeight);
  const began = performance.now();
  let frame = 0;
  const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  stop = () => {
    cancelAnimationFrame(frame);
    for (const name of events) window.removeEventListener(name, stop!);
    stop = undefined;
  };
  for (const name of events)
    window.addEventListener(name, stop, { passive: true });

  const move = (now: number) => {
    const time = Math.min(1, Math.max(0, now - began) / LONGEST);
    jump(start + (goal() - start) * easeOut(time));
    if (time < 1) {
      frame = requestAnimationFrame(move);
      return;
    }
    stop?.();
    onArrive?.();
  };
  frame = requestAnimationFrame(move);
}

/** A click that should open a new tab or window is none of our business. */
export const isPlainClick = (event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
