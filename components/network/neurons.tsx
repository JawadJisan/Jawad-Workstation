"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { onNetworkCommand, reportCounts } from "./commands";
import type { NeuronEngine } from "./engine";
import { PlayControls } from "./play-controls";

const WOKEN = "neural-shell:woken";

/** True once per tab. Without storage (some private windows) it is never true. */
function firstVisit(): boolean {
  try {
    if (sessionStorage.getItem(WOKEN)) return false;
    sessionStorage.setItem(WOKEN, "1");
    return true;
  } catch {
    return false;
  }
}

/** Plays the wake-up. Whoever clicks, types or scrolls doesn't want to wait for it. */
function wakeUp(engine: NeuronEngine): () => void {
  const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
  const finish = () => {
    engine.finishWaking();
    for (const name of events) window.removeEventListener(name, finish);
  };
  for (const name of events)
    window.addEventListener(name, finish, { passive: true });
  engine.wake();
  return finish;
}

/** A solid section fills the screen, so nobody can see the background. */
function isCovered(): boolean {
  if (document.documentElement.dataset.play !== undefined) return false;
  return [...document.querySelectorAll("[data-covers]")].some((section) => {
    const { top, bottom } = section.getBoundingClientRect();
    return top <= 36 && bottom >= window.innerHeight;
  });
}

/**
 * The living background. The engine is loaded after the page is painted, runs
 * only while the tab is visible, and stands still under reduced motion.
 */
export function Neurons({ quiet = false }: { quiet?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef<NeuronEngine>(null);
  const [playing, setPlaying] = useState(false);
  const close = useCallback(() => setPlaying(false), []);

  // Apart from the engine, so the button also works while that is loading.
  useEffect(
    () =>
      onNetworkCommand((command) => {
        if (command === "play") setPlaying(true);
        else running.current?.[command]();
      }),
    [],
  );

  // With reduced motion the cells stand still, until someone wants to play.
  useEffect(() => {
    if (!playing) return;
    running.current?.start({ asked: true });
    return () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches)
        running.current?.stop();
    };
  }, [playing]);

  useEffect(() => {
    const element = canvas.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const cleanups: (() => void)[] = [];
    let cancelled = false;

    async function begin() {
      const [{ NeuronEngine }, { listenToPointer }] = await Promise.all([
        import("./engine"),
        import("./pointer"),
      ]);
      if (cancelled) return;

      const startOrStop = () => {
        const engine = running.current;
        if (!engine) return;
        // Below the first screen, sections cover the cells to 85%.
        engine.dimmed = !quiet && window.scrollY > window.innerHeight;
        if (document.hidden || isCovered()) engine.stop();
        else engine.start();
      };
      const create = () => {
        running.current?.stop();
        running.current = new NeuronEngine(element, {
          quiet,
          still: reduced.matches,
          onChange: (counts) => {
            element.dataset.cells = String(counts.cells);
            element.dataset.fired = String(counts.fired);
            reportCounts(counts);
          },
        });
        startOrStop();
      };
      create();
      if (!quiet && !reduced.matches && firstVisit())
        cleanups.push(wakeUp(running.current!));
      element.dataset.ready = "";

      const observer = new ResizeObserver(() => running.current?.resize());
      observer.observe(element);
      document.addEventListener("visibilitychange", startOrStop);
      window.addEventListener("scroll", startOrStop, { passive: true });
      reduced.addEventListener("change", create);
      cleanups.push(
        () => observer.disconnect(),
        () => document.removeEventListener("visibilitychange", startOrStop),
        () => window.removeEventListener("scroll", startOrStop),
        () => reduced.removeEventListener("change", create),
      );
      if (!quiet) cleanups.push(listenToPointer(() => running.current));
    }

    // After the first paint, when the browser has nothing better to do. Safari
    // has no requestIdleCallback.
    const hasIdle = "requestIdleCallback" in window;
    const waiting = hasIdle
      ? window.requestIdleCallback(begin, { timeout: 1500 })
      : setTimeout(begin, 300);
    return () => {
      cancelled = true;
      if (hasIdle) window.cancelIdleCallback(waiting as number);
      else clearTimeout(waiting);
      running.current?.stop();
      running.current = null;
      for (const clean of cleanups) clean();
    };
  }, [quiet]);

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 size-full still-without-js opacity-0 transition-opacity duration-1000 data-ready:opacity-100"
      />
      {playing ? <PlayControls onClose={close} /> : null}
    </>
  );
}
