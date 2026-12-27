import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { cacheTags } from "@/lib/cache-tags";
import * as repository from "@/server/db/projects";

/**
 * Every public project, the last changed one first. Cached until an action
 * changes a project, so visitors don't wake the database.
 */
export async function listPublicProjects() {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTags.projects);
  const projects = await repository.listPublicProjects();
  return projects.map(({ updatedAt, ...project }) => ({
    ...project,
    updated: updatedAt.toISOString().slice(0, 10),
  }));
}

export type PublicProject = Awaited<
  ReturnType<typeof listPublicProjects>
>[number];

/** Private, archived and unknown projects all look the same: undefined. */
export async function getPublicProject(slug: string) {
  return (await listPublicProjects()).find((project) => project.slug === slug);
}
