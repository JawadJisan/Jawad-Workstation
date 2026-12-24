"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import type { Look } from "@/content/portrait";

/**
 * The figure and the buttons for its looks. Without WebGL 2, with reduced motion
 * and until the figure is ready, it is a normal picture that the buttons change.
 */
export function PortraitFigure({
  looks,
  children,
}: {
  looks: readonly Look[];
  /** Stands above the buttons. */
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const chosen = useRef(looks[0].id);
  const look = looks[index];

  useEffect(() => {
    chosen.current = look.id;
  }, [look]);

  useEffect(() => {
    const element = canvas.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const showPicture = () => {
      delete element.dataset.ready;
    };
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        try {
          const { runFigure } =
            await import("@/components/network/portrait/renderer");
          if (gone) return;
          stop = await runFigure(element, looks, () => chosen.current);
        } catch (error) {
          // The picture stays, so the visitor misses nothing important.
          console.warn("The 3D figure can't be shown.", error);
        }
        if (gone) stop?.();
        else if (stop) element.dataset.ready = "";
      },
      { rootMargin: "200px" },
    );
    near.observe(element);
    element.addEventListener("webglcontextlost", showPicture);
    return () => {
      gone = true;
      near.disconnect();
      element.removeEventListener("webglcontextlost", showPicture);
      showPicture();
      stop?.();
    };
  }, [looks]);

  return (
    <>
      {/* A click is only a shortcut: the buttons do the same. */}
      <div
        onClick={() => setIndex((index + 1) % looks.length)}
        className="relative -z-10 -mx-4 aspect-square cursor-pointer mix-blend-multiply stepped-bottom sm:mx-auto sm:w-full sm:max-w-2xl lg:col-span-3 lg:-mx-[14%] lg:w-auto lg:max-w-none"
      >
        {/* next/image would add 5 KB of JavaScript to every visit, for pictures
            that are already WebP in the right size. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={look.photo}
          alt={look.alt}
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-opacity duration-300 has-[+canvas[data-ready]]:opacity-0"
        />
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
        />
      </div>
      <div className="flex flex-col items-start gap-4 lg:self-start lg:pt-40 lg:pl-6">
        {children}
        <div
          role="group"
          aria-label="Change the portrait"
          className="mt-2 flex flex-wrap gap-2"
        >
          {looks.map(({ id, label }, at) => (
            <button
              key={id}
              type="button"
              aria-pressed={at === index}
              onClick={() => setIndex(at)}
              className="cursor-pointer rounded-md border border-on-signal/50 px-3 py-1 text-body-md transition-colors hover:border-on-signal aria-pressed:border-on-signal aria-pressed:bg-on-signal aria-pressed:text-signal"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
