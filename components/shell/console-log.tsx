"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  type NetworkCounts,
  onNetworkCounts,
} from "@/components/network/commands";
import { pageSections } from "@/content/site";

import { useSections } from "./use-sections";

const NONE: (typeof pageSections)[string] = [];

/**
 * What the page is doing right now: how it started, the sections that were
 * reached, and a live reading of the simulation. Everything in it is measured.
 * Hidden from screen readers, because it never rests.
 */
export function ConsoleLog() {
  const sections = pageSections[usePathname()] ?? NONE;
  const { visited } = useSections(sections);
  const [counts, setCounts] = useState<NetworkCounts>();
  const [boot, setBoot] = useState<string[]>([]);

  useEffect(
    () =>
      onNetworkCounts((next) => {
        setCounts(next);
        setBoot((before) => (before.length ? before : bootLines(next)));
      }),
    [],
  );

  const reached = visited.flatMap(
    (id) => sections.find((section) => section.id === id)?.log ?? [],
  );

  return (
    <div
      aria-hidden="true"
      className="flex needs-js min-h-0 flex-1 flex-col justify-end gap-1 overflow-hidden px-2 text-faint"
    >
      {boot.map((text, index) => (
        <Line key={text} text={text} delay={index * 380} />
      ))}
      {reached.map((text) => (
        <Line key={text} text={`> ${text}`} lit />
      ))}
      <p className="min-h-5 text-muted tabular-nums">
        {counts ? `${counts.cells} cells, fired ${counts.fired} times` : null}
      </p>
    </div>
  );
}

function bootLines({ cells, connections }: NetworkCounts): string[] {
  const [page] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  const ready = Math.round(page?.domContentLoadedEventEnd ?? 0);
  return [
    ...(ready ? [`page ready in ${ready} ms`] : []),
    `grown ${cells} cells`,
    `wired ${connections} connections`,
    "first signal sent",
  ];
}

function Line({
  text,
  delay = 0,
  lit,
}: {
  text: string;
  delay?: number;
  lit?: boolean;
}) {
  return (
    <p
      className={`typed ${lit ? "text-signal" : ""}`}
      style={
        {
          "--letters": text.length,
          animationDelay: `${delay}ms`,
        } as React.CSSProperties
      }
    >
      {text}
    </p>
  );
}
