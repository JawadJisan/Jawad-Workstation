"use client";

import { type ReactNode, useRef } from "react";

import { MenuIcon } from "@/components/ui/icons";

/** Native <details>, so the menu also opens without JavaScript. Opens upwards from the dock. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");

  return (
    <details
      ref={menu}
      className="flex lg:hidden"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menu.current?.open) return;
        close();
        menu.current.querySelector("summary")?.focus();
      }}
    >
      <summary
        aria-label="Menu"
        className="flex min-h-10 min-w-10 cursor-pointer list-none items-center justify-center rounded-md text-signal hover:bg-surface [&::-webkit-details-marker]:hidden"
      >
        <MenuIcon />
      </summary>
      <div
        className="absolute inset-x-0 bottom-full mb-2 flex flex-col rounded-lg border border-signal/40 bg-surface-lowest p-1"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) close();
        }}
      >
        {children}
      </div>
    </details>
  );
}
