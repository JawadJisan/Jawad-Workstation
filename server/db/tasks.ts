import "server-only";

import { db } from "./client";
import type { Prisma, Task } from "./generated/client";

export type { Task };

/** Tasks that still need something. */
const OPEN = ["TODO", "DOING", "WAITING"] as const;

export type TaskFilter = {
  workstreamId?: string;
  projectId?: string;
  /** Open, waiting or finished tasks. Without it, all of them. */
  state?: "open" | "waiting" | "finished";
  /** Only with a date before this moment, or this day for whole days. */
  dueBefore?: { time: Date; day: Date };
};

const include = {
  parent: { select: { title: true } },
  workstream: { select: { id: true, slug: true, name: true } },
  project: { select: { id: true, name: true } },
} satisfies Prisma.TaskInclude;

export type TaskRow = Prisma.TaskGetPayload<{ include: typeof include }>;

function toWhere({
  workstreamId,
  projectId,
  state,
  dueBefore,
}: TaskFilter): Prisma.TaskWhereInput {
  return {
    workstreamId,
    projectId,
    status:
      state === "open"
        ? { in: [...OPEN] }
        : state === "waiting"
          ? "WAITING"
          : state === "finished"
            ? { in: ["DONE", "CANCELLED"] }
            : undefined,
    OR: dueBefore && [
      { allDay: true, dueAt: { lt: dueBefore.day } },
      { allDay: false, dueAt: { lt: dueBefore.time } },
    ],
  };
}

export function listTasks(
  filter: TaskFilter,
  limit: number,
): Promise<TaskRow[]> {
  return db().task.findMany({
    where: toWhere(filter),
    include,
    orderBy:
      filter.state === "finished"
        ? [{ updatedAt: "desc" }]
        : [
            { dueAt: { sort: "asc", nulls: "last" } },
            { priority: "desc" },
            { createdAt: "asc" },
          ],
    take: limit,
  });
}

export function countTasks(filter: TaskFilter): Promise<number> {
  return db().task.count({ where: toWhere(filter) });
}

export function findTask(id: string): Promise<Task | null> {
  return db().task.findUnique({ where: { id } });
}

export async function areaExists(area: {
  workstreamId: string | null;
  projectId: string | null;
}): Promise<boolean> {
  const [workstreams, projects] = await Promise.all([
    area.workstreamId
      ? db().workstream.count({ where: { id: area.workstreamId } })
      : 1,
    area.projectId ? db().project.count({ where: { id: area.projectId } }) : 1,
  ]);
  return workstreams === 1 && projects === 1;
}

export function createTask(
  data: Prisma.TaskUncheckedCreateInput,
): Promise<Task> {
  return db().task.create({ data });
}

/** Sub-tasks move to the new area together with their parent. */
export function updateTask(
  id: string,
  data: Pick<Task, "title" | "priority" | "dueAt" | "allDay">,
  area?: Pick<Task, "workstreamId" | "projectId">,
): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const { count } = await tx.task.updateMany({
      where: { id },
      data: { ...data, ...area },
    });
    if (area) await tx.task.updateMany({ where: { parentId: id }, data: area });
    return count === 1;
  });
}

export async function patchTask(
  id: string,
  data: Partial<Pick<Task, "status" | "dueAt" | "allDay">>,
): Promise<boolean> {
  return (await db().task.updateMany({ where: { id }, data })).count === 1;
}

/** Its sub-tasks go with it. */
export async function deleteTask(id: string): Promise<boolean> {
  return (await db().task.deleteMany({ where: { id } })).count === 1;
}
