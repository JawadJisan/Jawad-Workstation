import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

/** Links that switch between the views of one list. */
export function ViewLinks({
  label,
  views,
  current,
}: {
  label: string;
  views: readonly { value: string; label: string; href: string }[];
  current: string;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1">
      {views.map((view) => (
        <Link
          key={view.value}
          href={view.href}
          aria-current={view.value === current ? "page" : undefined}
          className={buttonStyles(
            view.value === current ? "primary" : "quiet",
            "xs",
          )}
        >
          {view.label}
        </Link>
      ))}
    </nav>
  );
}
