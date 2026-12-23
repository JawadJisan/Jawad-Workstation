import Link from "next/link";

import { SceneCanvas } from "@/components/network/scene-canvas";
import { buttonStyles } from "@/components/ui/button";
import { site } from "@/content/site";

const links = [
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Blog", href: "/blog" },
  { label: "Training log", href: "/training-log" },
  { label: "Privacy", href: "/privacy" },
] as const;

/** The end of every page: a full screen of green, flying through cells forever. */
export function SiteFooter() {
  return (
    <footer
      data-scene
      data-solid
      data-covers
      data-light
      className="relative isolate flex min-h-svh flex-col justify-between gap-16 overflow-hidden bg-signal px-4 pt-32 pb-28 text-on-signal stepped-top md:px-6"
    >
      <SceneCanvas name="flight" className="absolute inset-0 -z-10" />
      <div className="my-auto flex flex-col items-center gap-8 text-center">
        <p className="max-w-[9ch] font-display text-hero text-balance">
          Let’s build something.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/contact" className={buttonStyles("ink")}>
            Write to me
          </Link>
          <Link href="/cv" className={buttonStyles("ink-outline")}>
            Read the CV
          </Link>
        </div>
      </div>
      <div className="-mx-2 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-body-lg">
        {/* Cells fly past behind these words, so they bring their own ground. */}
        <p className="rounded-sm bg-signal px-2">
          {site.fullName}, {site.name}
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-2 gap-y-2">
          {links.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className="rounded-sm bg-signal px-2 underline-offset-4 hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
