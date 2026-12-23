"use client";

import { useEffect, useState } from "react";

import {
  type NetworkCounts,
  onNetworkCounts,
} from "@/components/network/commands";

/** A live reading of the simulation. Hidden from screen readers: it never rests. */
export function NetworkStatus() {
  const [counts, setCounts] = useState<NetworkCounts>();
  useEffect(() => onNetworkCounts(setCounts), []);

  return (
    <p
      aria-hidden="true"
      className="needs-js min-h-5 px-2 text-faint tabular-nums"
    >
      {counts ? `${counts.cells} cells, fired ${counts.fired} times` : null}
    </p>
  );
}
