import type { MetadataRoute } from "next";

import { posts, tags } from "@/content/posts";
import { siteUrl } from "@/lib/utils/site-url";
import { listPublicProjects } from "@/server/services/public-projects";

const pages = [
  "",
  "/about",
  "/projects",
  "/training-log",
  "/blog",
  "/cv",
  "/contact",
  "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await listPublicProjects();
  return [
    ...pages.map((page) => ({ url: `${siteUrl}${page}` })),
    ...projects.map(({ slug, updated }) => ({
      // A Bangla slug has to be encoded in a sitemap.
      url: `${siteUrl}/projects/${encodeURIComponent(slug)}`,
      lastModified: updated,
    })),
    ...posts.map(({ slug, date }) => ({
      url: `${siteUrl}/blog/${slug}`,
      lastModified: date,
    })),
    ...tags.map(({ tag }) => ({ url: `${siteUrl}/blog/tags/${tag}` })),
  ];
}
