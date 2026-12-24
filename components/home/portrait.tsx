import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { looks } from "@/content/portrait";
import { site } from "@/content/site";

import { CellLetters } from "./cell-letters";
import { PortraitFigure } from "./portrait-figure";

/** Who this is: a living figure between the letters of the name. */
export function Portrait() {
  return (
    <section
      id="jawad"
      data-scene
      data-solid
      data-covers
      data-light
      className="relative isolate -mt-16 overflow-hidden bg-dish counting-grid px-4 pt-32 pb-24 text-on-signal stepped-top md:px-6 md:pt-40"
    >
      <h2 className="sr-only">{site.fullName}</h2>
      <CellLetters word={["J", "A", "W", "A", "D"]} />
      <div className="mt-10 grid grid-cols-1 items-center gap-8 lg:-mt-20 lg:grid-cols-5 lg:gap-0">
        <p className="max-w-[24ch] text-title-lg font-normal text-pretty lg:self-center lg:pr-6">
          I build full-stack web apps, teach web development and study AI and
          machine learning.
        </p>
        <PortraitFigure looks={looks}>
          <p className="max-w-[22ch] text-body-lg text-pretty">
            This site is where I keep all of it: finished projects, notes and
            training logs.
          </p>
          <Link href="/about" className={buttonStyles("ink", "md")}>
            More about me
          </Link>
        </PortraitFigure>
      </div>
      <CellLetters
        word={["J", "I", "S", "A", "N"]}
        className="mt-10 lg:-mt-48"
      />
    </section>
  );
}
