import Link from "next/link";

import { SceneCanvas } from "@/components/network/scene-canvas";
import { buttonStyles } from "@/components/ui/button";
import { portrait, site } from "@/content/site";

import { CellLetters } from "./cell-letters";

/** Who this is: a picture that comes together, between the letters of the name. */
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
        <div className="relative -z-10 aspect-4/5 w-full max-w-xl justify-self-center mix-blend-multiply lg:col-span-3 lg:max-w-none">
          {portrait ? (
            // next/image would add 5 KB of JavaScript to every visit, for one
            // picture that is already a WebP in the right size.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={portrait.src}
              alt={portrait.alt}
              loading="lazy"
              className="absolute inset-0 size-full object-cover object-[50%_30%] grayscale transition-opacity duration-300 has-[+canvas[data-ready]]:opacity-0"
            />
          ) : null}
          <SceneCanvas
            name="portrait"
            className={`absolute inset-0 ${portrait ? "grayscale" : ""}`}
          />
        </div>
        <div className="flex flex-col items-start gap-4 lg:self-start lg:pt-40 lg:pl-6">
          <p className="max-w-[22ch] text-body-lg text-pretty">
            This site is where I keep all of it: finished projects, notes and
            training logs.
          </p>
          <Link href="/about" className={buttonStyles("ink", "md")}>
            More about me
          </Link>
        </div>
      </div>
      <CellLetters
        word={["J", "I", "S", "A", "N"]}
        className="mt-10 lg:-mt-48"
      />
    </section>
  );
}
