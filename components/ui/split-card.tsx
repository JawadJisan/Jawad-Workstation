import Link from "next/link";
import type { ReactNode } from "react";

type SplitCardProps = {
  title: string;
  /** Makes the whole card one link. */
  href?: string;
  /** Short facts above the title. */
  tag?: ReactNode;
  children?: ReactNode;
  /** Left side of the lower piece. */
  note?: ReactNode;
  /** Right side of the lower piece: what happens on a click. */
  action?: ReactNode;
  className?: string;
};

const piece = "rounded-lg bg-surface p-5 transition-colors md:p-6";

/** A card in two solid pieces, a body and a foot, with a thin gap between them. */
export function SplitCard({
  title,
  href,
  tag,
  children,
  note,
  action,
  className = "",
}: SplitCardProps) {
  const lit = href ? "group-hover/card:bg-surface-high" : "";
  return (
    <article
      data-solid
      className={`group/card relative flex min-w-0 flex-col gap-0.5 ${className}`}
    >
      <div className={`flex flex-1 flex-col gap-4 ${piece} ${lit}`}>
        {tag ? <div className="text-body-md text-muted">{tag}</div> : null}
        <h3 className="font-display text-headline-lg-mobile font-light tracking-tight text-balance text-signal md:text-headline-lg md:font-light">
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
      {note || action ? (
        <div
          className={`flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-body-md text-muted ${piece} ${lit}`}
        >
          <span>{note}</span>
          {action}
        </div>
      ) : null}
    </article>
  );
}
