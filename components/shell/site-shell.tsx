import type { ReactNode } from "react";

import { StaticMesh } from "@/components/network/static-mesh";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Background, header and footer around every public page. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <StaticMesh />
      <div className="relative flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-40 bg-signal px-4 py-2 font-mono text-label-md text-on-signal focus:not-sr-only focus:absolute"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
