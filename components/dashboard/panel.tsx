import type { ReactNode } from "react";

/** A framed part of a dashboard page. */
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface-lowest/95 p-4 md:p-6">
      <h2 className="font-mono text-label-md text-signal">{title}</h2>
      {children}
    </section>
  );
}

/** Shown instead of an empty list. */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-body-md text-muted">{children}</p>;
}
