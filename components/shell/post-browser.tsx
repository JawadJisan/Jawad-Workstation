"use client";

import { type ReactNode, useState } from "react";

import { SearchIcon } from "@/components/ui/icons";
import { SidePanel } from "@/components/ui/side-panel";

type PostBrowserProps = {
  /** Cards rendered on the server, with the text each one is searched by. */
  items: readonly { key: string; searchText: string; card: ReactNode }[];
  /** Extra sidebar content below the search field. */
  children?: ReactNode;
};

/** Post list with a search field in the sidebar. Without JavaScript the full list shows. */
export function PostBrowser({ items, children }: PostBrowserProps) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = items.filter(({ searchText }) =>
    words.every((word) => searchText.toLowerCase().includes(word)),
  );

  return (
    <>
      <SidePanel label="Logs.index" title="Posts" total={items.length}>
        <div className="flex w-full flex-col gap-1 noscript:hidden">
          <label className="flex items-center gap-2 rounded-sm border border-line bg-surface-lowest px-4 py-1 font-mono text-label-md focus-within:border-signal">
            <SearchIcon width="15" height="15" className="text-signal" />
            <span className="sr-only">Search posts</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="grep posts..."
              className="min-w-0 flex-1 bg-transparent text-text outline-none placeholder:text-faint"
            />
          </label>
          <p role="status" className="font-mono text-label-sm text-muted">
            {words.length > 0
              ? `${matches.length} of ${items.length} match`
              : null}
          </p>
        </div>
        {children}
      </SidePanel>
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-9">
        {matches.map(({ key, card }) => (
          <div key={key}>{card}</div>
        ))}
      </div>
    </>
  );
}
