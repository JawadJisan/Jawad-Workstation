import type { ReactNode } from "react";

type CardProps = {
  /** Keep the green border and glow on, not only on hover. */
  active?: boolean;
  as?: "article" | "div" | "li";
  className?: string;
  children: ReactNode;
};

/**
 * Card with scanlines and a green glow. A link inside can use
 * `after:absolute after:inset-0` to make the whole card clickable.
 */
export function Card({
  active = false,
  as: Element = "article",
  className = "",
  children,
}: CardProps) {
  return (
    <Element
      className={`group/card relative isolate flex flex-col overflow-hidden rounded-md border bg-surface-low transition-[translate,border-color] duration-[220ms] ease-spring hover:-translate-y-0.5 ${
        active ? "border-signal/60" : "border-line/50 hover:border-signal/60"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 scanlines"
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -z-10 transition-opacity duration-[180ms] glow ${
          active ? "" : "opacity-0 group-hover/card:opacity-100"
        }`}
      />
      {children}
    </Element>
  );
}
