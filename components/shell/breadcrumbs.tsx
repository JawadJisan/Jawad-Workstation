import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowLeftIcon } from "@/components/ui/icons";

type BreadcrumbsProps = {
  parent: { label: string; href: string };
  /** The steps after the parent. The last one is the current page. */
  trail: readonly string[];
  /** Button or badge on the right. */
  children?: ReactNode;
};

/** The "cd ~/projects / uniconnect / README.md" bar under the header. */
export function Breadcrumbs({ parent, trail, children }: BreadcrumbsProps) {
  return (
    <div className="border-b border-line bg-surface-lowest/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6">
        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-2 font-mono text-label-md">
            <li className="flex">
              <Link
                href={parent.href}
                className="inline-flex items-center gap-1 text-neuron transition-colors hover:text-signal"
              >
                <ArrowLeftIcon width="15" height="15" />
                cd {parent.label}
              </Link>
            </li>
            {trail.map((step, index) => {
              const current = index === trail.length - 1;
              return (
                <li key={step} className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className="text-faint">
                    /
                  </span>
                  <span
                    aria-current={current ? "page" : undefined}
                    className={`break-all ${current ? "text-signal" : "text-muted"}`}
                  >
                    {step}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>
        {children}
      </div>
    </div>
  );
}
