"use client";

import { type ReactNode, useRef } from "react";

import { MenuIcon } from "@/components/ui/icons";

/** Native <details>, so the menu also opens without JavaScript. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");

  return (
    <details
      ref={menu}
      className="lg:hidden"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menu.current?.open) return;
        close();
        menu.current.querySelector("summary")?.focus();
      }}
    >
      <summary
        aria-label="Menu"
        className="flex cursor-pointer list-none rounded-sm border border-line bg-surface p-1 text-text transition-colors hover:border-signal hover:text-signal [&::-webkit-details-marker]:hidden"
      >
        <MenuIcon />
      </summary>
      <nav
        aria-label="Mobile"
        className="absolute inset-x-0 top-full flex flex-col gap-2 border-y border-line bg-surface-lowest p-4"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) close();
        }}
      >
        {children}
      </nav>
    </details>
  );
}
