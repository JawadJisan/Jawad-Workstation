import { z } from "zod";

/** Filled in by lib/mdx/remark-outline.mjs, not by hand. */
const generated = {
  readingMinutes: z.number().int().positive(),
  outline: z.array(
    z.object({ id: z.string(), number: z.string(), title: z.string() }),
  ),
};

const slug = z.string().regex(/^[a-z0-9-]+$/, "use a-z, 0-9 and - only");

// Strict, so a typo such as `darft: true` stops the build instead of
// publishing a draft.
export const postFrontmatter = z.strictObject({
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.iso.date(),
  lang: z.enum(["en", "bn"]),
  tags: z.array(slug).min(1),
  draft: z.boolean().default(false),
  ...generated,
});

export const projectFrontmatter = z.strictObject({
  name: z.string().min(1),
  tag: z.string().min(1),
  status: z.string().min(1),
  summary: z.string().min(1),
  updated: z.string().min(1),
  role: z.string().min(1),
  stack: z.array(z.string().min(1)).min(1),
  repo: z.url().optional(),
  live: z.url().optional(),
  draft: z.boolean().default(false),
  ...generated,
});

export type Outline = z.infer<typeof postFrontmatter>["outline"];
