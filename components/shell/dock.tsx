import Link from "next/link";
import { Suspense } from "react";

import { Mark } from "@/components/ui/logo";
import { site } from "@/content/site";

import { MobileMenu } from "./mobile-menu";
import { NavLinks, NavLinksFallback } from "./nav-links";
import { NetworkButton } from "./network-button";

/** The main navigation, floating at the bottom where a thumb reaches it. */
export function Dock() {
  const links = (
    <Suspense fallback={<NavLinksFallback />}>
      <NavLinks />
    </Suspense>
  );

  return (
    // Lies over the end of the footer, which keeps that space free. The wrapper
    // lets clicks through, so the cells beside the dock still react.
    <div className="pointer-events-none sticky bottom-0 z-30 -mt-24 flex h-24 items-end justify-center p-3 md:p-5">
      <nav
        id="dock"
        aria-label="Primary"
        data-solid
        className="pointer-events-auto relative flex w-full max-w-md items-stretch gap-1 rounded-lg border border-signal/40 bg-surface-lowest p-1 lg:w-auto lg:max-w-none"
      >
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md px-3 text-signal hover:bg-surface"
        >
          <Mark className="h-6" />
          <span className="font-mono text-label-md font-bold">{site.name}</span>
        </Link>
        <div className="hidden items-stretch lg:flex">{links}</div>
        <div className="ml-auto flex items-stretch gap-1">
          <Link
            href="/cv"
            className="flex items-center rounded-md px-3 text-body-md text-signal hover:bg-surface"
          >
            CV
          </Link>
          <NetworkButton
            command="play"
            className="flex min-h-10 cursor-pointer items-center rounded-md bg-signal px-4 text-body-md font-medium text-on-signal transition-colors hover:bg-signal-soft"
          >
            Play
          </NetworkButton>
          <MobileMenu>{links}</MobileMenu>
        </div>
      </nav>
    </div>
  );
}
