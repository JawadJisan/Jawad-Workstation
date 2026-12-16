import { notFound } from "next/navigation";

import { posts } from "@/content/posts";
import { shareImage, shareImageSize } from "@/lib/utils/share-image";

export const alt = "Title of the blog post";
export const size = shareImageSize;
export const contentType = "image/png";

// The same list as the page, so the images are static files too.
export { generateStaticParams } from "./page";

export default async function Image({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = posts.find((item) => item.slug === slug) ?? notFound();
  return shareImage(post.title, `cat ${slug}`);
}
