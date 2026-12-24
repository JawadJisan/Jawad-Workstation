"use client";

import { type ReactNode, useCallback, useRef, useState } from "react";

const find = (event: { target: EventTarget }) =>
  (event.target as Element).closest<HTMLElement>("[data-tool]");

/**
 * Lights a tool and the tools it works with, and grows fibres between them.
 * Hover and keyboard focus show it for a moment, a click or tap keeps it.
 */
export function ToolNetwork({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const kept = useRef<HTMLElement>(null);
  const [fibres, setFibres] = useState<{ id: string; path: string }[]>([]);

  const show = useCallback((tool: HTMLElement | null) => {
    const root = area.current!;
    const box = root.getBoundingClientRect();
    const partners = tool?.dataset.partners!.split("|") ?? [];
    const portOf = (element: Element) => {
      const port = element.querySelector("[data-port]")!;
      const { left, top, width } = port.getBoundingClientRect();
      return {
        x: left - box.left + width / 2,
        y: top - box.top + width / 2,
      };
    };
    root.toggleAttribute("data-active", !!tool);
    const next: typeof fibres = [];
    for (const other of root.querySelectorAll<HTMLElement>("[data-tool]")) {
      const name = other.dataset.tool!;
      const partner = partners.includes(name);
      other.toggleAttribute("data-lit", other === tool || partner);
      other.toggleAttribute("data-chosen", other === tool);
      if (tool && partner)
        next.push({
          id: `${tool.dataset.tool}>${name}`,
          path: fibre(portOf(tool), portOf(other)),
        });
    }
    setFibres(next);
  }, []);

  return (
    <div
      ref={area}
      className="relative isolate"
      onPointerOver={(event) => {
        if (event.pointerType === "mouse") show(find(event) ?? kept.current);
      }}
      onPointerLeave={() => show(kept.current)}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) show(find(event));
      }}
      onBlur={() => show(kept.current)}
      onClick={(event) => {
        const tool = find(event);
        if (!tool) return;
        kept.current?.setAttribute("aria-pressed", "false");
        kept.current = tool === kept.current ? null : tool;
        kept.current?.setAttribute("aria-pressed", "true");
        show(kept.current);
      }}
    >
      {children}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible"
      >
        {fibres.map(({ id, path }) => (
          <path key={id} d={path} pathLength={1} className="fibre" />
        ))}
      </svg>
    </div>
  );
}

type Point = { x: number; y: number };

/** A bent line, like the axons in the background. */
function fibre(from: Point, to: Point): string {
  const bend = 0.18 * Math.sign(to.x - from.x || 1);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const at = (way: number) =>
    `${(from.x + dx * way + dy * bend).toFixed(1)} ${(from.y + dy * way - dx * bend).toFixed(1)}`;
  return `M${from.x} ${from.y}C${at(0.3)} ${at(0.7)} ${to.x} ${to.y}`;
}
