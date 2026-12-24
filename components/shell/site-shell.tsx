import { type ReactNode, ViewTransition } from "react";

import { Neurons } from "@/components/network/neurons";

import { ConsoleRail } from "./console-rail";
import { Dock } from "./dock";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** The living background and the frame around every public page. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Neurons />
      {/* Playing with the neurons fades and disables everything in here. */}
      <div id="page" className="relative flex min-h-dvh flex-col">
        <a
          href="#main"
          className="absolute top-0 left-0 z-40 -translate-y-full rounded-br-md bg-signal px-4 py-2 text-body-md text-on-signal focus:translate-y-0"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="flex flex-1 flex-col outline-none"
        >
          {children}
        </main>
        {/* A click on the map flies into the chosen cell. */}
        <ViewTransition update={{ fly: "into-cell", default: "none" }}>
          <SiteFooter />
        </ViewTransition>
        <Dock />
        <ConsoleRail />
      </div>
    </>
  );
}
