import { TODO } from "./site";

export type Milestone = {
  kind: "work" | "study";
  period: string;
  org: string;
  title: string;
  body: string;
  current?: boolean;
};

/** Something Jawad does or did, drawn as one card on the home page. */
export type Role = Milestone & {
  /** Decides the color and the cells of the card. */
  role: "learn" | "teach" | "build";
  /** The role in a few plain words. */
  line: string;
};

/** Journey milestones named in the PRD. Dates and details are Jawad's to fill in. */
export const milestones: readonly Role[] = [
  {
    kind: "study",
    role: "learn",
    line: "Learning how machines learn",
    period: `${TODO}: dates`,
    org: "Phitron",
    title: "AI/ML Learning",
    body: `${TODO}: what the course covers and what you have built in it.`,
    current: true,
  },
  {
    kind: "work",
    role: "teach",
    line: "Teaching people to build for the web",
    period: `${TODO}: dates`,
    org: `${TODO}: organization`,
    title: "Web Instructor",
    body: `${TODO}: what you teach and to whom.`,
  },
  {
    kind: "work",
    role: "build",
    line: "Building web apps from browser to database",
    period: `${TODO}: dates`,
    org: `${TODO}: company`,
    title: "Full-Stack Developer",
    body: `${TODO}: what you were responsible for and one result you can back up.`,
  },
];

/** Shown on the CV only. */
export const degree: Milestone = {
  kind: "study",
  period: `${TODO}: dates`,
  org: `${TODO}: university`,
  title: `${TODO}: degree`,
  body: `${TODO}: focus, thesis or result, if you want it on the CV.`,
};
