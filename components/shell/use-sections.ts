"use client";

import { useEffect, useState } from "react";

import type { pageSections } from "@/content/site";

type Sections = (typeof pageSections)[string];

/**
 * The section that crosses the upper part of the screen, if any, and all
 * sections that have done so since the page was opened, in that order.
 */
export function useSections(sections: Sections) {
  const [visible, setVisible] = useState<string>();
  const [visited, setVisited] = useState<readonly string[]>([]);

  useEffect(() => {
    const inView = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) inView.add(target.id);
          else inView.delete(target.id);
        }
        const id = sections.find((section) => inView.has(section.id))?.id;
        // Past the last section, for example in the footer, that one stays.
        const above = document.getElementById(sections[0]?.id);
        const started = !!above && above.getBoundingClientRect().top < 0;
        setVisible((before) => id ?? (started ? before : undefined));
        if (id)
          setVisited((before) =>
            before.includes(id) ? before : [...before, id],
          );
      },
      // A thin line, a third of the way down the screen.
      { rootMargin: "-33% 0px -66% 0px" },
    );
    for (const { id } of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => {
      observer.disconnect();
      setVisible(undefined);
      setVisited([]);
    };
  }, [sections]);

  return { visible, visited };
}
