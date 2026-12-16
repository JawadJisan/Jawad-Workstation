import type { MDXContent } from "mdx/types";
import { z } from "zod";

export type MdxModule = { default: MDXContent; frontmatter: unknown };

/** Checks the frontmatter of every MDX file and adds its slug (the file name). */
export function loadContent<Data extends object>(
  modules: Record<string, MdxModule>,
  schema: z.ZodType<Data>,
) {
  return Object.entries(modules).map(([path, module]) => {
    const result = schema.safeParse(module.frontmatter);
    if (!result.success) {
      throw new Error(
        `Bad frontmatter in ${path}:\n${z.prettifyError(result.error)}`,
      );
    }
    const slug = path.replace(/^.*\/|\.mdx$/g, "");
    return { slug, Content: module.default, ...result.data };
  });
}
