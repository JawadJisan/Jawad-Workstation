import Link from "next/link";

import { site } from "@/content/site";

const links = [
  { label: "cv", href: "/cv" },
  { label: "blog", href: "/blog" },
  { label: "contact", href: "/contact" },
  { label: "privacy", href: "/privacy" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface-lowest/95 font-mono text-label-md text-muted">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-6">
        <p className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2 rounded-full bg-signal" />
          {site.prompt} {"//"} {site.version}
        </p>
        <nav aria-label="Footer" className="flex items-center gap-6">
          {links.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className="transition-colors hover:text-signal"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
