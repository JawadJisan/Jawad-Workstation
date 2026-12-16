import { notFound } from "next/navigation";

import { projects } from "@/content/projects";
import { shareImage, shareImageSize } from "@/lib/utils/share-image";

export const alt = "Name of the project";
export const size = shareImageSize;
export const contentType = "image/png";

// The same list as the page, so the images are static files too.
export { generateStaticParams } from "./page";

export default async function Image({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug) ?? notFound();
  return shareImage(project.name, `cat ${slug}`);
}
