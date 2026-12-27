import { type MdxModule, loadContent } from "@/lib/mdx/load";
import { caseStudyFrontmatter } from "@/lib/schemas/content";
import { withoutDrafts } from "@/lib/utils/drafts";

const files = import.meta.glob<MdxModule>("./projects/*.mdx", { eager: true });

/**
 * The long texts in content/projects. The file name is the slug of the project
 * it belongs to. Whether that project is public is decided on the dashboard.
 */
export const caseStudies = withoutDrafts(
  loadContent(files, caseStudyFrontmatter),
);

/** Empty "coming soon" cards shown after the real projects. */
export const COMING_SOON_SLOTS = 3;

/** Shown while a project has no summary. */
export const NO_SUMMARY = "Write-up in progress.";
