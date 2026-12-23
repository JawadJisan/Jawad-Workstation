"use client";

import { useEffect, useRef } from "react";

/**
 * Light inside a card that follows the cursor. Goes into an element inside a
 * `group/card`. The canvas exists only while there is light to show, and its
 * code is downloaded with the first hover.
 */
export function CardField() {
  const place = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const holder = place.current!;
    const card = holder.closest<HTMLElement>("[data-card]");
    if (!card) return;
    let light: import("./card-light").CardLight | undefined;
    let wanted = false;

    async function show(x?: number, y?: number) {
      wanted = true;
      const { CardLight } = await import("./card-light");
      // The pointer may have left while the file was on its way.
      if (!wanted) return;
      light ??= new CardLight(holder, () => (light = undefined));
      light.move(x, y);
    }
    function hide() {
      wanted = false;
      light?.leave();
    }

    const enter = (event: PointerEvent) => show(event.clientX, event.clientY);
    const move = (event: PointerEvent) =>
      light?.move(event.clientX, event.clientY);
    const focus = (event: FocusEvent) => {
      if ((event.target as Element).matches(":focus-visible")) show();
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointermove", move, { passive: true });
    card.addEventListener("pointerleave", hide);
    card.addEventListener("focusin", focus);
    card.addEventListener("focusout", hide);
    return () => {
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", hide);
      card.removeEventListener("focusin", focus);
      card.removeEventListener("focusout", hide);
      wanted = false;
      light?.end();
    };
  }, []);

  return (
    <span
      ref={place}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
    />
  );
}
