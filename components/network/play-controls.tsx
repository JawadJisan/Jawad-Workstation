"use client";

import { useEffect, useRef } from "react";

import { buttonStyles } from "@/components/ui/button";

import { sendToNetwork } from "./commands";

const actions = [
  { command: "fire", label: "Fire a cell" },
  { command: "grow", label: "Grow a cell" },
  { command: "reset", label: "Start over" },
] as const;

/** Full-screen play: the page steps aside, and every action is also a button. */
export function PlayControls({ onClose }: { onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const page = document.getElementById("page");
    const opener = document.activeElement;
    // The CSS for [data-play] fades the page, `inert` takes it out of reach.
    root.dataset.play = "";
    page?.setAttribute("inert", "");
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      delete root.dataset.play;
      page?.removeAttribute("inert");
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-label="Play with the neurons"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex w-fit max-w-full flex-col items-center gap-3 md:bottom-6"
    >
      <p className="rounded-sm bg-base/80 px-3 py-1 text-center text-body-md">
        Click to fire a cell, drag to move one, press and hold to grow one.
      </p>
      <div className="flex flex-wrap justify-center gap-1 rounded-md border border-line bg-surface-lowest p-1">
        {actions.map(({ command, label }) => (
          <button
            key={command}
            type="button"
            onClick={() => sendToNetwork(command)}
            className={buttonStyles("quiet", "md")}
          >
            {label}
          </button>
        ))}
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          className={buttonStyles("primary", "md")}
        >
          Back to the page
        </button>
      </div>
    </div>
  );
}
