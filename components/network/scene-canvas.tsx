"use client";

import { useEffect, useRef } from "react";

/** Each scene is its own file, downloaded when its section comes near. */
const scenes = {
  flight: () => import("./scenes/flight").then((file) => file.flight),
  layers: () => import("./scenes/role").then((file) => file.layers),
  broadcast: () => import("./scenes/role").then((file) => file.broadcast),
  exchange: () => import("./scenes/role").then((file) => file.exchange),
  portrait: () => import("./scenes/portrait").then((file) => file.portrait),
};

/** A decorative canvas. The section around it carries `data-scene`. */
export function SceneCanvas({
  name,
  className = "",
}: {
  name: keyof typeof scenes;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    let stop: (() => void) | undefined;
    let gone = false;
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        const [{ runScene }, scene] = await Promise.all([
          import("./stage"),
          scenes[name](),
        ]);
        if (gone) return;
        stop = runScene(element, scene);
        element.dataset.ready = "";
      },
      { rootMargin: "200px" },
    );
    near.observe(element);
    return () => {
      gone = true;
      near.disconnect();
      stop?.();
    };
  }, [name]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={`pointer-events-none size-full ${className}`}
    />
  );
}
