import "server-only";

import { db } from "./client";
import type { Workstream } from "./generated/client";

export type { Workstream };

/** With the number of open tasks in each. */
export async function listWorkstreams(options: { archived: boolean }) {
  const rows = await db().workstream.findMany({
    where: {
      status: options.archived ? "ARCHIVED" : { not: "ARCHIVED" },
    },
    include: {
      _count: {
        select: {
          tasks: { where: { status: { notIn: ["DONE", "CANCELLED"] } } },
        },
      },
    },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  return rows.map(({ _count, ...workstream }) => ({
    ...workstream,
    openTasks: _count.tasks,
  }));
}

export function countActiveWorkstreams(): Promise<number> {
  return db().workstream.count({ where: { status: "ACTIVE" } });
}

/** With its current projects. */
export async function findWorkstream(slug: string) {
  const row = await db().workstream.findUnique({
    where: { slug },
    include: {
      projects: {
        where: { project: { archivedAt: null } },
        select: { project: { select: { id: true, name: true, status: true } } },
        orderBy: { project: { name: "asc" } },
      },
    },
  });
  return (
    row && { ...row, projects: row.projects.map(({ project }) => project) }
  );
}

/** Null when the slug is taken, so the caller can try another one. */
export async function createWorkstream(
  data: Pick<Workstream, "slug" | "name" | "goal">,
): Promise<Workstream | null> {
  const [created] = await db().workstream.createManyAndReturn({
    data: [data],
    skipDuplicates: true,
  });
  return created ?? null;
}

export async function updateWorkstream(
  id: string,
  data: Pick<Workstream, "name" | "goal" | "status">,
): Promise<boolean> {
  return (
    (await db().workstream.updateMany({ where: { id }, data })).count === 1
  );
}

export async function linkProject(projectId: string, workstreamId: string) {
  await db().projectWorkstream.createMany({
    data: [{ projectId, workstreamId }],
    skipDuplicates: true,
  });
}

export async function unlinkProject(projectId: string, workstreamId: string) {
  await db().projectWorkstream.deleteMany({
    where: { projectId, workstreamId },
  });
}
