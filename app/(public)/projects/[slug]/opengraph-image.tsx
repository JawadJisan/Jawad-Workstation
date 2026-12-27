import { notFound } from "next/navigation";

import { decodeParam } from "@/lib/utils/slug";
import { shareImage, shareImageSize } from "@/lib/utils/share-image";
import { getPublicProject } from "@/server/services/public-projects";

export const alt = "Name of the project";
export const size = shareImageSize;
export const contentType = "image/png";

// The same list as the page, so the images are static files too.
export { generateStaticParams } from "./page";

export default async function Image({ params }: PageProps<"/projects/[slug]">) {
  const slug = decodeParam((await params).slug);
  const project = (await getPublicProject(slug)) ?? notFound();
  return shareImage(project.name, `cat ${slug}`);
}
