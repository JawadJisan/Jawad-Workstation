/**
 * Facts about Jawad and the site. Only confirmed facts belong here.
 * Anything still unknown is written as TODO, so `grep -rn TODO content`
 * lists everything to fill in before launch.
 */
export const TODO = "TODO(jawad)";

/** Visitors never see a TODO: an unknown fact is left out instead. */
export const known = (value: string): string | undefined =>
  value.includes(TODO) ? undefined : value;

/** Stands in for a slug or tag while there are no published posts. */
export const NO_ENTRIES = "__none__";

export const site = {
  name: "neural_shell",
  owner: "Jawad",
  fullName: "Jawad Jisan",
  prompt: "jawad@neural_shell",
  version: "v1",
  launchDate: "2027-01-12",
  description:
    "Jawad's portfolio and blog: full-stack web projects, AI/ML learning notes and how they were built.",
} as const;

/**
 * The photo on the home page, made by scripts/portrait-photo.py.
 * With null, a living cell takes its place.
 */
export const portrait: { src: string; alt: string } | null = {
  src: "/jawad.webp",
  alt: "Jawad Jisan in a dark suit and tie, looking to the side",
};

/** The main navigation, the same on every page. */
export const navItems = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Training log", href: "/training-log" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
] as const;

/** The tabs above a page, one for each section that has this id. */
export const pageSections: Readonly<
  Record<string, readonly { id: string; label: string; log: string }[]>
> = {
  "/": [
    { id: "jawad", label: "jawad", log: "focus portrait" },
    { id: "work", label: "work", log: "open projects" },
    { id: "experience", label: "experience", log: "stain 3 samples" },
    { id: "tools", label: "tools", log: "trace connections" },
    { id: "contact", label: "contact", log: "listen for messages" },
  ],
};

/** Terminal commands that open a page, from the routes table in the PRD. */
export const commandLinks = [
  { command: "whoami", href: "/about" },
  { command: "ls projects", href: "/projects" },
  { command: "cat uniconnect", href: "/projects/uniconnect" },
  { command: "train", href: "/training-log" },
  { command: "ls blog", href: "/blog" },
  { command: "cv", href: "/cv" },
  { command: "ssh jawad", href: "/contact" },
] as const;

export const contactDetails = [
  { label: "EMAIL", value: TODO },
  { label: "GITHUB", value: TODO },
  { label: "AVAILABILITY", value: TODO },
] as const;

export const roadmap = [
  {
    title: "Phase 01 // Public Portfolio & Blog",
    status: "TARGET: 2027-01-12 • IN PROGRESS",
    body: "The public site: projects, blog, training log, CV and contact, in a terminal and neural-network theme.",
    active: true,
  },
  {
    title: "Phase 02 // Private Dashboard",
    status: "TARGET: 2027-01-12 • IN PROGRESS",
    body: "A private control room that links every project, deployment, deadline and note in one place.",
    active: false,
  },
] as const;
