import Link from "next/link";
import type { ReactNode } from "react";

import { StaticMesh } from "@/components/network/static-mesh";
import { TerminalIcon } from "@/components/ui/icons";
import { site } from "@/content/site";

/** Plain frame for login and the dashboard, until their designs are built. */
export function PrivateShell({
  nav,
  children,
}: {
  nav?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <StaticMesh />
      <div className="relative flex min-h-dvh flex-col">
        <header className="border-b border-line bg-surface-dim/95">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-2 md:px-6 md:py-4">
            <Link href="/" className="flex items-center gap-2 rounded-xs">
              <TerminalIcon className="text-signal" />
              <span className="font-mono text-label-lg">{site.name}</span>
            </Link>
            {nav}
          </div>
        </header>
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
      </div>
    </>
  );
}
