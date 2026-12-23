/** A page on the map in the footer. Places are percentages of the map. */
export type MapPage = {
  readonly href: string;
  readonly label: string;
  /** What is there, in one short line. */
  readonly line: string;
  readonly x: number;
  readonly y: number;
  /** How far it is pushed to the right on the winding path of a phone, in rem. */
  readonly bend: number;
  /** The dye of its cell: a color token. */
  readonly stain: "signal" | "neuron" | "stain-violet" | "stain-amber";
};

/** In reading order, from left to right. Phones connect them in this order. */
export const mapPages: readonly MapPage[] = [
  {
    href: "/",
    label: "Home",
    line: "The living network",
    x: 8,
    y: 52,
    bend: 0,
    stain: "signal",
  },
  {
    href: "/about",
    label: "About",
    line: "Who I am and how I got here",
    x: 24,
    y: 80,
    bend: 3,
    stain: "neuron",
  },
  {
    href: "/projects",
    label: "Projects",
    line: "Case studies of what I built",
    x: 38,
    y: 34,
    bend: 5.5,
    stain: "signal",
  },
  {
    href: "/training-log",
    label: "Training log",
    line: "Models I train while I learn",
    x: 56,
    y: 66,
    bend: 4,
    stain: "stain-violet",
  },
  {
    href: "/blog",
    label: "Blog",
    line: "Notes for students and developers",
    x: 68,
    y: 8,
    bend: 1,
    stain: "stain-amber",
  },
  {
    href: "/cv",
    label: "CV",
    line: "Experience, education and skills",
    x: 78,
    y: 80,
    bend: 2.5,
    stain: "neuron",
  },
  {
    href: "/contact",
    label: "Contact",
    line: "Work, research or a question",
    x: 90,
    y: 38,
    bend: 5,
    stain: "signal",
  },
];

/** The fibres that are there from the start. New ways grow new ones. */
export const mapFibres: readonly (readonly [string, string])[] = [
  ["/", "/about"],
  ["/", "/projects"],
  ["/about", "/projects"],
  ["/about", "/training-log"],
  ["/projects", "/training-log"],
  ["/projects", "/blog"],
  ["/training-log", "/blog"],
  ["/training-log", "/cv"],
  ["/blog", "/contact"],
  ["/cv", "/contact"],
];

/** What a visitor should see first. Contact is always the last suggestion. */
export const mapOrder: readonly string[] = [
  "/projects",
  "/about",
  "/cv",
  "/blog",
  "/training-log",
  "/",
  "/contact",
];
