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
    <footer className="border-t border-line/50 bg-surface-lowest text-body-md text-muted">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-6 pb-28 md:px-6">
        <p>
          {site.owner}, {site.name}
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
