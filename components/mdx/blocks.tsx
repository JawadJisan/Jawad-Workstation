import type { ReactNode } from "react";

/** Highlighted box for the main point of a section. */
export function Callout({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate flex flex-col gap-1 overflow-hidden rounded-md border border-signal/50 bg-surface-lowest p-4 md:p-6 [&_p]:text-body-lg [&_p]:text-text">
      <Glow />
      <p className="font-mono text-label-sm! text-signal!">{label}</p>
      {children}
    </div>
  );
}

/** Steps of a process, side by side. The last one is highlighted. */
export function Stages({
  label,
  steps,
}: {
  label: string;
  steps: readonly string[];
}) {
  return (
    <div className="relative isolate flex flex-col gap-2 overflow-hidden rounded-md border border-signal/50 bg-surface-lowest p-4 md:p-6">
      <Glow />
      <p className="font-mono text-label-sm text-neuron">{label}</p>
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li
            key={index}
            className={`flex flex-col gap-1 rounded-xs border bg-surface p-2 font-mono text-label-sm ${
              index === steps.length - 1 ? "border-signal/60" : "border-line"
            }`}
          >
            <span className="text-muted">STAGE_0{index + 1}</span>
            <span className="text-signal">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Notes({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
  );
}

export function Note({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-line/60 bg-surface-low p-4 md:p-6">
      <p className="font-mono text-label-sm text-signal">{label}</p>
      <h3 className="font-display text-title-lg">{title}</h3>
      <div className="text-body-md text-pretty text-muted">{children}</div>
    </div>
  );
}

/** A picture from `public/`, with its caption as the content. */
export function Figure({
  src,
  alt,
  width,
  height,
  children,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  children: ReactNode;
}) {
  return (
    <figure className="flex flex-col gap-2">
      {/* The files are WebP in the right size, see portrait-figure.tsx. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        className="h-auto w-full rounded-md border border-line"
      />
      <figcaption className="font-mono text-label-sm text-muted [&_p]:text-label-sm">
        {children}
      </figcaption>
    </figure>
  );
}

function Glow() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 scanlines"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 glow"
      />
    </>
  );
}
