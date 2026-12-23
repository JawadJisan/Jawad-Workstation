"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { pageSections } from "@/content/site";

const NONE: (typeof pageSections)[string] = [];

/** "/blog/my-post" becomes "blog/my-post", and "/" becomes "index". */
const nameOf = (pathname: string) => pathname.slice(1) || "index";

/** The strip on top: the open page, then its sections. Plain links without JavaScript. */
export function PageTabs() {
  const pathname = usePathname();
  const sections = pageSections[pathname] ?? NONE;
  const current = useVisibleSection(sections);

  return (
    <Strip>
      <Tab href={pathname} active={!current} label={nameOf(pathname)} page />
      {sections.map(({ id, label }) => (
        <Tab key={id} href={`#${id}`} active={current === id} label={label} />
      ))}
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
  page,
}: {
  href: string;
  label: string;
  active: boolean;
  page?: boolean;
}) {
  const className = `flex shrink-0 items-center border-b px-4 font-mono text-label-sm transition-colors hover:text-signal ${
    active ? "border-signal text-signal" : "border-transparent text-faint"
  }`;
  // The page tab scrolls to the top. A Link to the same address does that.
  return page ? (
    <Link href={href} className={className} aria-current="page">
      {label}
    </Link>
  ) : (
    <a href={href} className={className}>
      {label}
    </a>
  );
}

/** The section that crosses the upper part of the screen, if any. */
function useVisibleSection(sections: (typeof pageSections)[string]) {
  const [visible, setVisible] = useState<string>();

  useEffect(() => {
    const inView = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) inView.add(target.id);
          else inView.delete(target.id);
        }
        setVisible(sections.find(({ id }) => inView.has(id))?.id);
      },
      // A thin line, a third of the way down the screen.
      { rootMargin: "-33% 0px -66% 0px" },
    );
    for (const { id } of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [sections]);

  return sections.some(({ id }) => id === visible) ? visible : undefined;
}
