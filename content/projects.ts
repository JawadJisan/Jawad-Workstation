import { type MdxModule, loadContent } from "@/lib/mdx/load";
import { projectFrontmatter } from "@/lib/schemas/content";
import { withoutDrafts } from "@/lib/utils/drafts";

const files = import.meta.glob<MdxModule>("./projects/*.mdx", { eager: true });

/** Every case study in content/projects. The file name is the slug. */
export const projects = withoutDrafts(loadContent(files, projectFrontmatter));

/** Empty "coming soon" cards shown after the real projects. */
export const COMING_SOON_SLOTS = 3;
