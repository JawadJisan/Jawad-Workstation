"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { navItems } from "@/content/site";

function isCurrent(href: string, pathname: string | null) {
  if (pathname === null) return false;
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

function LinkList({ pathname }: { pathname: string | null }) {
  return navItems.map(({ label, href }) => {
    const current = isCurrent(href, pathname);
    return (
      <Link
        key={href}
        href={href}
        aria-current={current ? "page" : undefined}
        className={`py-1 font-mono text-label-md transition-colors hover:text-signal ${
          current ? "text-signal" : "text-muted"
        }`}
      >
        {label}
      </Link>
    );
  });
}

export function NavLinks() {
  return <LinkList pathname={usePathname()} />;
}

/** The same links with no current page marked, shown until the path is known. */
export function NavLinksFallback() {
  return <LinkList pathname={null} />;
}
