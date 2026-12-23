import { Suspense } from "react";

import { PageTabs, PageTabsFallback } from "./page-tabs";

/** The tab strip. The main navigation is the dock at the bottom of the screen. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/50 bg-surface-lowest">
      <Suspense fallback={<PageTabsFallback />}>
        <PageTabs />
      </Suspense>
    </header>
  );
}
