import Link from "next/link";
import { Suspense } from "react";

import { TerminalIcon } from "@/components/ui/icons";
import { site } from "@/content/site";

import { Cursor } from "./cursor";
import { MobileMenu } from "./mobile-menu";
import { NavLinks, NavLinksFallback } from "./nav-links";

export function SiteHeader() {
  const links = (
    <Suspense fallback={<NavLinksFallback />}>
      <NavLinks />
    </Suspense>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface-dim/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 md:gap-6 md:px-6 md:py-4">
        <Link href="/" className="group flex items-center gap-2 rounded-xs">
          <TerminalIcon className="text-signal" />
          <span className="font-mono text-label-lg transition-colors group-hover:text-signal">
            {site.name}
          </span>
          <Cursor />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {links}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <p className="hidden items-center gap-1 rounded-xs border border-line bg-surface-high px-2 py-1 font-mono text-label-sm text-signal min-[380px]:inline-flex md:text-label-md">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-signal"
            />
            V1 {"//"} {site.launchDate}
          </p>
          <MobileMenu>{links}</MobileMenu>
        </div>
      </div>
    </header>
  );
}
