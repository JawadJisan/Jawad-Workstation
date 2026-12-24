"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useSyncExternalStore,
} from "react";

import { sendToNetwork } from "@/components/network/commands";
import { mapPages } from "@/content/site-map";
import { glideTo, isPlainClick } from "@/lib/utils/glide";

import { EMPTY_TRAIL, getTrail, onTrail, recordVisit, suggest } from "./trail";

const useTrail = () =>
  useSyncExternalStore(onTrail, getTrail, () => EMPTY_TRAIL);

/** Remembers every page that is opened. Draws nothing. */
export function TrailRecorder() {
  const pathname = usePathname();
  useEffect(() => recordVisit(pathname), [pathname]);
  return null;
}

/** Tells the page transition which cell to fly into. */
function aimAt({ currentTarget }: MouseEvent<HTMLAnchorElement>) {
  const cell = currentTarget.querySelector("[data-cell]")!;
  const { left, top, width, height } = cell.getBoundingClientRect();
  const map = currentTarget.closest("footer")!.getBoundingClientRect();
  const { style } = document.documentElement;
  style.setProperty("--map-top", `${map.top}px`);
  style.setProperty("--cell-x", `${left + width / 2 - map.left}px`);
  style.setProperty("--cell-y", `${top + height / 2 - map.top}px`);
}

/**
 * One link per page, placed like cells in a network. The canvas behind finds
 * them by `data-page` and draws the cells and fibres. Without it they are still
 * dots with names.
 */
export function SiteMap() {
  const trail = useTrail();
  const next = suggest(trail);

  return (
    <ul className="site-map">
      {mapPages.map(({ href, label, line, x, y, bend }) => {
        const here = trail.here === href;
        const seen = trail.seen.includes(href);
        const id = `map-${href.slice(1) || "home"}`;
        const place = {
          "--x": `${x}%`,
          "--y": `${y}%`,
          "--bend": `${bend}rem`,
        } as CSSProperties;
        return (
          <li key={href} data-travels style={place}>
            <Link
              href={href}
              data-page={href}
              data-seen={seen || undefined}
              data-next={next === href || undefined}
              aria-current={here ? "page" : undefined}
              aria-describedby={id}
              transitionTypes={["fly"]}
              onClick={aimAt}
              className="group flex items-center gap-2 rounded-md md:flex-col md:gap-3"
            >
              <span
                data-cell
                className="flex size-11 shrink-0 items-center justify-center md:size-14"
              >
                <span className="size-2 rounded-full bg-signal-dim group-hover:bg-signal group-has-[canvas[data-ready]]/map:opacity-0 group-data-seen:bg-signal" />
              </span>
              <span className="flex flex-col items-start md:items-center">
                <span className="rounded-sm bg-surface-lowest/80 px-2 text-body-lg font-medium text-muted transition-colors group-hover:text-signal group-focus-visible:text-signal group-data-seen:text-text md:text-title-lg">
                  {label}
                </span>
                <span
                  id={id}
                  aria-hidden="true"
                  className={`rounded-sm bg-surface-lowest/80 px-2 text-body-md whitespace-nowrap transition-opacity ${
                    here
                      ? "text-signal"
                      : "text-muted group-hover:opacity-100 group-focus-visible:opacity-100 md:opacity-0 md:pointer-coarse:opacity-100"
                  }`}
                >
                  {here ? "You are here" : line}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

const inText =
  "text-signal underline underline-offset-4 hover:text-signal-soft";

/** Where a visitor could go on, judged by what they have not seen yet. */
export function Suggestion() {
  const next = suggest(useTrail());
  const page = mapPages.find(({ href }) => href === next);

  if (!page) return <>That was every page. Thank you for reading.</>;
  if (page.href === "/contact")
    return (
      <>
        You have seen everything else, so{" "}
        <Link href={page.href} className={inText}>
          write to me
        </Link>
        .
      </>
    );
  return (
    <>
      Not seen yet:{" "}
      <Link href={page.href} className={inText}>
        {page.label}
      </Link>
      .
    </>
  );
}

/** Glides up, and wakes the network that waits there. */
export function BackToTop({ className }: { className: string }) {
  return (
    <a
      href="#main"
      className={className}
      onClick={(event) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        glideTo(null, () => {
          sendToNetwork("fire");
          // Tab goes on from the top as well.
          document.getElementById("main")?.focus({ preventScroll: true });
        });
      }}
    >
      Back to top
    </a>
  );
}
