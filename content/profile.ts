import { TODO } from "./site";

export type Milestone = {
  kind: "work" | "study";
  period: string;
  org: string;
  title: string;
  body: string;
  current?: boolean;
};

/** Journey milestones named in the PRD. Dates and details are Jawad's to fill in. */
export const milestones: readonly Milestone[] = [
  {
    kind: "study",
    period: `${TODO}: dates`,
    org: "Phitron",
    title: "AI/ML Learning",
    body: `${TODO}: what the course covers and what you have built in it.`,
    current: true,
  },
  {
    kind: "work",
    period: `${TODO}: dates`,
    org: `${TODO}: organization`,
    title: "Web Instructor",
    body: `${TODO}: what you teach and to whom.`,
  },
  {
    kind: "work",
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

/** Only tools the PRD says Jawad already works with, and no made-up percentages. */
export const skillGroups = [
  { title: "Web", tone: "signal", items: ["Next.js", "React", "TypeScript"] },
  {
    title: "Backend",
    tone: "neuron",
    items: ["Prisma", "Better Auth", "Resend"],
  },
  { title: "Testing & AI", tone: "text", items: ["Playwright", "Gemini API"] },
] as const;
