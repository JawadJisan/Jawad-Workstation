import type { ReactNode } from "react";

import { CardField } from "@/components/network/card-field";

type CardProps = {
  /** Keep the green border and glow on, not only on hover. */
  active?: boolean;
  as?: "article" | "div" | "li";
  className?: string;
  children: ReactNode;
};

/**
 * Card that lights up under the cursor. A link inside can use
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
      data-card
      className={`group/card relative isolate flex flex-col overflow-hidden rounded-md border bg-surface-low transition-colors duration-200 ${
        active ? "border-signal/60" : "border-line/50 hover:border-signal/60"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 scanlines"
      />
      {active ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 glow"
        />
      ) : null}
      <CardField />
      {children}
    </Element>
  );
}
