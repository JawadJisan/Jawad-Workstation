"use client";

import { useEffect } from "react";

/** What travels to its new place. Everything else fades from old to new. */
const TRAVELS =
  "#main :is(h1, h2, form, [data-card], [data-tool], [data-travels]), footer [data-travels]";

/** The travelling things that can be seen right now. */
function visibleTravellers(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(TRAVELS)].filter((item) => {
    const { top, bottom, height } = item.getBoundingClientRect();
    return height > 0 && bottom > 0 && top < window.innerHeight;
  });
}

/**
 * A wider page is a shorter page, so what you are reading would jump. This
 * remembers one thing near the top of the screen and puts it back.
 */
function holdPlace(travellers: HTMLElement[]): () => void {
  const anchor =
    travellers.find((item) => item.getBoundingClientRect().top >= 36) ??
    travellers[0];
  if (!anchor || window.scrollY === 0) return () => {};
  const before = anchor.getBoundingClientRect().top;
  return () => {
    const moved = anchor.getBoundingClientRect().top - before;
    window.scrollBy({ top: moved, behavior: "instant" });
  };
}

/**
 * Lets the console slide open and shut. The browser takes a picture before and
 * after, and moves between them. So the page is laid out once and not in every
 * frame, and the canvases in it are resized once.
 *
 * Without view transitions, or with reduced motion, it switches at once.
 */
export function ConsoleMotion() {
  useEffect(() => {
    const details = document.querySelector<HTMLDetailsElement>("#console")!;
    const summary = details.querySelector("summary")!;
    const root = document.documentElement;
    let running: ViewTransition | undefined;

    // The keyboard also ends up here: Enter and Space click the summary.
    function toggle(event: MouseEvent) {
      event.preventDefault();
      const travellers = visibleTravellers();
      const change = () => {
        const putBack = holdPlace(travellers);
        details.open = !details.open;
        putBack();
      };
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduced) return change();
      // A second click finishes the first one at once.
      running?.skipTransition();
      root.dataset.console = details.open ? "closing" : "opening";
      travellers.forEach((item, index) => {
        item.style.viewTransitionName = `travel-${index}`;
      });
      const transition = document.startViewTransition(change);
      running = transition;
      // `ready` fails when the transition was skipped, which is fine.
      transition.ready.catch(() => {});
      transition.finished.finally(() => {
        if (running !== transition) return;
        for (const item of document.querySelectorAll<HTMLElement>(TRAVELS))
          item.style.viewTransitionName = "";
        running = undefined;
        delete root.dataset.console;
      });
    }

    summary.addEventListener("click", toggle);
    return () => summary.removeEventListener("click", toggle);
  }, []);

  return null;
}
