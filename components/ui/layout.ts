/** Page width and padding used by every section. */
export const container = "mx-auto w-full max-w-7xl px-4 py-8 md:px-6 md:py-16";

/** The same box as a 12-column grid, one column on small screens. */
export const columns = `${container} grid grid-cols-1 items-start gap-8 lg:grid-cols-12`;

/** A sidebar that stays in view next to long content. */
export const stickyAside = "min-w-0 lg:sticky lg:top-24";

export const toneText = {
  signal: "text-signal",
  neuron: "text-neuron",
  text: "text-text",
} as const;

export type Tone = keyof typeof toneText;
