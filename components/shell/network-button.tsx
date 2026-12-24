"use client";

import type { ReactNode } from "react";

import {
  type NetworkCommand,
  sendToNetwork,
} from "@/components/network/commands";

/** A button that asks the background to do something. Hidden without JavaScript. */
export function NetworkButton({
  command,
  className = "",
  children,
}: {
  command: NetworkCommand;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => sendToNetwork(command)}
      className={`needs-js ${className}`}
    >
      {children}
    </button>
  );
}
