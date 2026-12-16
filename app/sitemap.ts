import type { MetadataRoute } from "next";

import { posts, tags } from "@/content/posts";
import { projects } from "@/content/projects";
import { siteUrl } from "@/lib/utils/site-url";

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

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages.map((page) => ({ url: `${siteUrl}${page}` })),
    ...projects.map(({ slug }) => ({ url: `${siteUrl}/projects/${slug}` })),
    ...posts.map(({ slug, date }) => ({
      url: `${siteUrl}/blog/${slug}`,
      lastModified: date,
    })),
    ...tags.map(({ tag }) => ({ url: `${siteUrl}/blog/tags/${tag}` })),
  ];
}
