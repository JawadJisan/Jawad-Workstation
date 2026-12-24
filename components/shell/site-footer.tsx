import Link from "next/link";
import { Suspense } from "react";

import { SceneCanvas } from "@/components/network/scene-canvas";
import { buttonStyles } from "@/components/ui/button";
import { site } from "@/content/site";

import { BackToTop, SiteMap, Suggestion, TrailRecorder } from "./site-map";

/**
 * The end of every page: the site as a small nervous system that learns from
 * the visitor. Pages they opened stay lit, ways they took grow stronger.
 */
export function SiteFooter() {
  return (
    <footer
      data-scene
      data-solid
      data-covers
      className="group/map relative isolate flex min-h-svh flex-col gap-8 overflow-hidden bg-surface-lowest px-4 pt-24 pb-28 stepped-top md:px-6"
    >
      <SceneCanvas name="atlas" className="absolute inset-0 -z-10" />
      <Suspense>
        <TrailRecorder />
      </Suspense>
      <div data-travels className="flex flex-col gap-4 md:max-w-xl">
        <h2 className="font-display text-display text-signal">
          Where to next?
        </h2>
        <p className="needs-js max-w-[44ch] text-body-lg text-muted">
          This map learns from you: pages you open stay lit, and the ways you
          take grow stronger. <Suggestion />
        </p>
      </div>
      <nav aria-label="Footer" className="flex flex-1 flex-col gap-10">
        <SiteMap />
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="flex flex-wrap gap-2">
            <Link href="/contact" className={buttonStyles("primary", "md")}>
              Write to me
            </Link>
            <Link href="/cv" className={buttonStyles("secondary", "md")}>
              Read the CV
            </Link>
            <BackToTop className={buttonStyles("secondary", "md")} />
          </div>
          <p className="flex flex-wrap gap-x-5 text-body-md text-muted">
            <span>
              {site.fullName}, {site.name}
            </span>
            <Link
              href="/privacy"
              className="underline-offset-4 hover:text-signal hover:underline"
            >
              Privacy
            </Link>
          </p>
        </div>
      </nav>
    </footer>
  );
}
