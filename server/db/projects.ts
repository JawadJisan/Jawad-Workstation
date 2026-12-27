import "server-only";

import { db } from "./client";
import type { Link, Prisma, Project } from "./generated/client";

export type { Link, Project };

export type ProjectData = Pick<
  Project,
  | "name"
  | "type"
  | "status"
  | "summary"
  | "role"
  | "stack"
  | "tags"
  | "staleAfterDays"
>;

const OPEN: Prisma.TaskWhereInput = {
  status: { notIn: ["DONE", "CANCELLED"] },
};
const latest = {
  select: { updatedAt: true },
  orderBy: { updatedAt: "desc" },
  take: 1,
} as const;

/** With the open tasks, and the last time anything in the project changed. */
export async function listProjects(options: { archived: boolean }) {
  const rows = await db().project.findMany({
    where: { archivedAt: options.archived ? { not: null } : null },
    include: {
      _count: { select: { tasks: { where: OPEN } } },
      tasks: latest,
      notes: latest,
    },
    orderBy: [{ name: "asc" }],
  });
  return rows.map(({ _count, tasks, notes, ...project }) => ({
    ...project,
    openTasks: _count.tasks,
    touchedAt: new Date(
      Math.max(
        ...[project, ...tasks, ...notes].map((row) => row.updatedAt.getTime()),
        project.lastActivityAt?.getTime() ?? 0,
      ),
    ),
  }));
}

/** With its links and workstreams. */
export async function findProject(id: string) {
  const row = await db().project.findUnique({
    where: { id },
    include: {
      links: { orderBy: [{ kind: "asc" }, { id: "asc" }] },
      workstreams: {
        select: {
          workstream: { select: { id: true, slug: true, name: true } },
        },
        orderBy: { workstream: { name: "asc" } },
      },
    },
  });
  return (
    row && {
      ...row,
      workstreams: row.workstreams.map(({ workstream }) => workstream),
    }
  );
}

/** Null when the slug is taken, so the caller can try another one. */
export async function createProject(
  data: ProjectData & Pick<Project, "slug">,
): Promise<Project | null> {
  const [created] = await db().project.createManyAndReturn({
    data: [data],
    skipDuplicates: true,
  });
  return created ?? null;
}

/** Without a summary it saves only a private project. */
export async function updateProject(
  id: string,
  data: ProjectData,
): Promise<boolean> {
  const { count } = await db().project.updateMany({
    where: { id, visibility: data.summary ? undefined : "PRIVATE" },
    data,
  });
  return count === 1;
}

/** Only a current project with a summary can become public. */
export async function publishProject(id: string): Promise<boolean> {
  const { count } = await db().project.updateMany({
    where: { id, archivedAt: null, summary: { not: "" } },
    data: { visibility: "PUBLIC" },
  });
  return count === 1;
}

export async function patchProject(
  id: string,
  data: Partial<Pick<Project, "visibility" | "archivedAt">>,
): Promise<boolean> {
  return (await db().project.updateMany({ where: { id }, data })).count === 1;
}

/** Only when it is archived and has no tasks. Its notes stay. */
export async function deleteProject(id: string): Promise<boolean> {
  const { count } = await db().project.deleteMany({
    where: { id, archivedAt: { not: null }, tasks: { none: {} } },
  });
  return count === 1;
}

/** A new link counts as a change of the project. */
export async function addLink(
  projectId: string,
  data: Pick<Link, "kind" | "url" | "label">,
): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const { count } = await tx.project.updateMany({
      where: { id: projectId },
      data: { updatedAt: new Date() },
    });
    if (count === 0) return false;
    await tx.link.create({ data: { ...data, projectId } });
    return true;
  });
}

export async function removeLink(id: string): Promise<boolean> {
  return (await db().link.deleteMany({ where: { id } })).count === 1;
}

/** Only what any visitor may see. */
export function listPublicProjects() {
  return db().project.findMany({
    where: { visibility: "PUBLIC", archivedAt: null },
    select: {
      slug: true,
      name: true,
      type: true,
      status: true,
      summary: true,
      role: true,
      stack: true,
      updatedAt: true,
      links: {
        select: { kind: true, url: true, label: true },
        orderBy: [{ kind: "asc" }, { id: "asc" }],
      },
    },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
  });
}
