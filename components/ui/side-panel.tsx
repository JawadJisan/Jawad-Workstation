import type { ReactNode } from "react";

import { pad } from "@/lib/utils/format";

import { SectionLabel } from "./section-label";

type SidePanelProps = {
  label: string;
  title: string;
  total: number;
  /** What the counter counts, for screen readers: "3 published". */
  unit?: string;
  text?: string;
  children?: ReactNode;
};

/** Section heading with a counter: above the cards on mobile, to the right on desktop. */
export function SidePanel({
  label,
  title,
  total,
  unit = "published",
  text,
  children,
}: SidePanelProps) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-4 lg:sticky lg:top-24 lg:order-last lg:col-span-3 lg:gap-6">
      <div className="flex w-full items-end justify-between gap-1 lg:flex-col lg:items-start">
        <div className="flex flex-col gap-1">
          <SectionLabel name={label} />
          <h2 className="font-display text-display-lg-mobile text-signal lg:text-display-lg">
            {title}
          </h2>
        </div>
        <p className="font-mono text-headline-lg-mobile text-signal/80 lg:text-headline-lg">
          <span aria-hidden="true">/{pad(total, 3)}</span>
          <span className="sr-only">
            {total} {unit}
          </span>
        </p>
      </div>
      {text ? (
        <p className="text-body-md text-pretty text-muted">{text}</p>
      ) : null}
      {children}
    </div>
  );
}
