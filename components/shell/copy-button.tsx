"use client";

import { type ReactNode, useEffect, useState } from "react";

type CopyButtonProps = {
  /** Text to copy. Without it, the address of the page is copied. */
  text?: string;
  className?: string;
  children: ReactNode;
};

/** Hidden when JavaScript is off, because it could not do anything. */
export function CopyButton({
  text,
  className = "",
  children,
}: CopyButtonProps) {
  const [result, setResult] = useState<"copied" | "copy failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text ?? window.location.href);
      setResult("copied");
    } catch {
      setResult("copy failed");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={`shrink-0 cursor-pointer noscript:hidden ${className}`}
    >
      <span aria-live="polite" className="contents">
        {result ?? children}
      </span>
    </button>
  );
}
