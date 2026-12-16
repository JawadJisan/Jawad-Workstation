import { type MdxModule, loadContent } from "@/lib/mdx/load";
import { postFrontmatter } from "@/lib/schemas/content";
import { withoutDrafts } from "@/lib/utils/drafts";

const files = import.meta.glob<MdxModule>("./posts/*.mdx", { eager: true });

/** Every post in content/posts, newest first. The file name is the slug. */
export const posts = withoutDrafts(loadContent(files, postFrontmatter)).sort(
  (a, b) => b.date.localeCompare(a.date),
);

export type Post = (typeof posts)[number];

/** Each tag in use with its number of posts, most used first. */
export const tags = [...new Set(posts.flatMap((post) => post.tags))]
  .map((tag) => ({ tag, total: postsWithTag(tag).length }))
  .sort((a, b) => b.total - a.total || a.tag.localeCompare(b.tag));

export function postsWithTag(tag: string) {
  return posts.filter((post) => post.tags.includes(tag));
}
