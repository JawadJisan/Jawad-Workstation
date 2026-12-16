import type { ReactNode } from "react";

import { type KeyValue, KeyValues } from "@/components/ui/key-values";
import { stickyAside } from "@/components/ui/layout";
import { Window } from "@/components/ui/window";
import type { Outline } from "@/lib/schemas/content";

type ArticleSidebarProps = {
  title: string;
  status: string;
  outline: Outline;
  rows: readonly KeyValue[];
  footer: ReactNode;
};

/** Table of contents and facts next to a post or case study. */
export function ArticleSidebar({
  title,
  status,
  outline,
  rows,
  footer,
}: ArticleSidebarProps) {
  return (
    <aside className={`${stickyAside} lg:col-span-4`}>
      <Window plain accent title={title} status={status} footer={footer}>
        <div className="flex flex-col gap-4 p-4 md:p-6">
          {outline.length > 0 ? (
            <nav
              aria-label="On this page"
              className="border-b border-line pb-4 font-mono text-label-md"
            >
              <ol className="flex flex-col gap-1">
                {outline.map(({ id, number, title: heading }) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      className="text-muted transition-colors hover:text-signal"
                    >
                      {number}. {heading}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <KeyValues rows={rows} />
        </div>
      </Window>
    </aside>
  );
}
