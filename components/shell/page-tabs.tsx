"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { pageSections } from "@/content/site";
import { glideTo, isPlainClick } from "@/lib/utils/glide";

import { useSections } from "./use-sections";

const NONE: (typeof pageSections)[string] = [];

/** "/blog/my-post" becomes "blog/my-post", and "/" becomes "index". */
const nameOf = (pathname: string) => pathname.slice(1) || "index";

/** The strip on top: the open page, then its sections. Plain links without JavaScript. */
export function PageTabs() {
  const pathname = usePathname();
  const sections = pageSections[pathname] ?? NONE;
  const { visible, visited } = useSections(sections);

  return (
    <Strip>
      <Tab href={pathname} active={!visible} label={nameOf(pathname)} page />
      {sections.map(({ id, label }) => (
        <Tab
          key={id}
          href={`#${id}`}
          active={visible === id}
          visited={visited.includes(id)}
          label={label}
        />
      ))}
      {sections.length ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-px origin-left reading-progress bg-signal"
        />
      ) : null}
    </Strip>
  );
}

/** Keeps the height until the address of the page is known. */
export function PageTabsFallback() {
  return <Strip />;
}

function Strip({ children }: { children?: React.ReactNode }) {
  return (
    <nav
      aria-label="On this page"
      className="flex h-9 min-w-0 [scrollbar-width:none] items-stretch overflow-x-auto"
    >
      {children}
    </nav>
  );
}

function Tab({
  href,
  label,
  active,
  visited,
  page,
}: {
  href: string;
  label: string;
  active: boolean;
  /** Stays lit after the section was reached. */
  visited?: boolean;
  page?: boolean;
}) {
  const className = `flex shrink-0 items-center border-b px-4 font-mono text-label-sm transition-colors hover:text-signal ${
    active
      ? "border-signal text-signal"
      : `border-transparent ${visited ? "text-signal-soft" : "text-faint"}`
  }`;
  // The page tab scrolls to the top. A Link to the same address does that.
  return page ? (
    <Link
      href={href}
      className={className}
      aria-current="page"
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        glideTo(null);
      }}
    >
      {label}
    </Link>
  ) : (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        // The browser does the rest on arrival: the address, and where Tab
        // goes on from.
        glideTo(href.slice(1), () => (location.hash = href));
      }}
    >
      {label}
    </a>
  );
}
