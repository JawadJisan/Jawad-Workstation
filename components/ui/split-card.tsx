import Link from "next/link";
import type { ReactNode } from "react";

import { CardField } from "@/components/network/card-field";

type SplitCardProps = {
  title: string;
  /** Makes the whole card one link. */
  href?: string;
  /** Short facts above the title. */
  tag?: ReactNode;
  children?: ReactNode;
  /** Left side of the lower piece. */
  note?: ReactNode;
  /** Right side of the lower piece. In a link card, the words of its button. */
  action?: ReactNode;
  className?: string;
};

/**
 * A card in two solid pieces, a body and a foot, with a thin gap between them.
 * The body lights up under the cursor.
 */
export function SplitCard({
  title,
  href,
  tag,
  children,
  note,
  action,
  className = "",
}: SplitCardProps) {
  return (
    <article
      data-solid
      data-card
      className={`group/card relative isolate flex min-w-0 flex-col gap-0.5 ${className}`}
    >
      {/* The ground is a layer of its own, so the link can cover both pieces. */}
      <div className="grid flex-1">
        <div className="relative -z-10 col-start-1 row-start-1 rounded-lg bg-surface">
          <CardField />
        </div>
        <div className="col-start-1 row-start-1 flex flex-col gap-4 p-5 md:p-6">
          {tag ? <div className="text-body-md text-muted">{tag}</div> : null}
          <h3 className="font-display text-headline-lg-mobile font-light tracking-tight text-balance text-signal transition-colors duration-200 group-hover/card:text-text group-has-focus-visible/card:text-text md:text-headline-lg md:font-light">
            {href ? (
              <Link
                href={href}
                className="after:absolute after:inset-0 after:rounded-lg"
              >
                {title}
              </Link>
            ) : (
              title
            )}
          </h3>
          {children}
        </div>
      </div>
      {note || action ? (
        <div className="flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-surface p-5 text-body-md text-muted md:p-6">
          <span>{note}</span>
          {href && action ? (
            <span className="rounded-md border border-signal/60 px-3 py-0.5 text-signal transition-colors duration-200 group-hover/card:border-signal group-hover/card:bg-signal group-hover/card:text-on-signal group-has-focus-visible/card:bg-signal group-has-focus-visible/card:text-on-signal">
              {action}
            </span>
          ) : (
            action
          )}
        </div>
      ) : null}
    </article>
  );
}
