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

/** The facts of a project live in the database, see server/db/projects.ts. */
export const caseStudyFrontmatter = z.strictObject({
  draft: z.boolean(),
  ...generated,
});

export type Outline = z.infer<typeof postFrontmatter>["outline"];
