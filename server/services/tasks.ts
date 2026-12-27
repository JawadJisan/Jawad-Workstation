import "server-only";

import type { z } from "zod";

import type {
  createTaskInput,
  rescheduleInput,
  TaskStatus,
  updateTaskInput,
} from "@/lib/schemas/work";
import { startOfToday, todayAsDay, toDue } from "@/lib/utils/dates";
import { fail, type Result } from "@/lib/utils/result";
import * as repository from "@/server/db/tasks";

import { type Actor, allow } from "./actor";

export type { TaskRow } from "@/server/db/tasks";

const DAY = 24 * 60 * 60 * 1000;
const LIMIT = 200;

const GONE = fail("NOT_FOUND", "This task no longer exists.");
const NO_AREA = fail("VALIDATION", "Choose a workstream or a project.");
const AREA_GONE = fail("NOT_FOUND", "That workstream or project is gone.");

export const taskViews = [
  "open",
  "overdue",
  "week",
  "waiting",
  "finished",
] as const;
export type TaskView = (typeof taskViews)[number];

/** Late already: a time that has passed, or a whole day that is over. */
function overdue(): repository.TaskFilter {
  return { state: "open", dueBefore: { time: new Date(), day: todayAsDay() } };
}

/** Late, due today, or due in the 7 days after it. */
function thisWeek(): repository.TaskFilter {
  const in8Days = (date: Date) => new Date(date.getTime() + 8 * DAY);
  return {
    state: "open",
    dueBefore: { time: in8Days(startOfToday()), day: in8Days(todayAsDay()) },
  };
}

const filters: Record<TaskView, () => repository.TaskFilter> = {
  open: () => ({ state: "open" }),
  overdue,
  week: thisWeek,
  waiting: () => ({ state: "waiting" }),
  finished: () => ({ state: "finished" }),
};

export async function listTasks(
  actor: Actor,
  view: TaskView,
  workstreamId?: string,
) {
  allow(actor, "owner");
  return repository.listTasks({ ...filters[view](), workstreamId }, LIMIT);
}

export async function countTasks(actor: Actor, view: TaskView) {
  allow(actor, "owner");
  return repository.countTasks(filters[view]());
}

/** Every task of a workstream or project, sub-tasks below their parent. */
export async function listTaskTree(
  actor: Actor,
  area: { workstreamId: string } | { projectId: string },
) {
  allow(actor, "owner");
  const tasks = await repository.listTasks(area, LIMIT * 5);
  const children = Map.groupBy(tasks, (task) => task.parentId);
  return (children.get(null) ?? []).map((task) => ({
    ...task,
    children: children.get(task.id) ?? [],
  }));
}

export async function createTask(
  actor: Actor,
  input: z.output<typeof createTaskInput>,
): Promise<Result<{ id: string }>> {
  allow(actor, "owner");
  const { title, priority, parentId } = input;
  let { workstreamId, projectId } = input;

  if (parentId) {
    const parent = await repository.findTask(parentId);
    if (!parent) return GONE;
    if (parent.parentId) {
      return fail("VALIDATION", "A sub-task can't have its own sub-tasks.");
    }
    ({ workstreamId, projectId } = parent);
  } else {
    if (!workstreamId && !projectId) return NO_AREA;
    if (!(await repository.areaExists({ workstreamId, projectId }))) {
      return AREA_GONE;
    }
  }

  const { id } = await repository.createTask({
    title,
    priority,
    parentId,
    workstreamId,
    projectId,
    ...toDue(input.date, input.time),
  });
  return { ok: true, data: { id } };
}

export async function updateTask(
  actor: Actor,
  input: z.output<typeof updateTaskInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  const task = await repository.findTask(input.id);
  if (!task) return GONE;

  const { title, priority, workstreamId, projectId } = input;
  // A sub-task always stays in the area of its parent.
  const area = task.parentId ? undefined : { workstreamId, projectId };
  if (area) {
    if (!workstreamId && !projectId) return NO_AREA;
    if (!(await repository.areaExists(area))) return AREA_GONE;
  }
  const saved = await repository.updateTask(
    input.id,
    { title, priority, ...toDue(input.date, input.time) },
    area,
  );
  return saved ? { ok: true, data: null } : GONE;
}

export async function setTaskStatus(
  actor: Actor,
  { id, status }: { id: string; status: TaskStatus },
): Promise<Result<null>> {
  allow(actor, "owner");
  const saved = await repository.patchTask(id, { status });
  return saved ? { ok: true, data: null } : GONE;
}

export async function rescheduleTask(
  actor: Actor,
  { id, date, time }: z.output<typeof rescheduleInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  const saved = await repository.patchTask(id, toDue(date, time));
  return saved ? { ok: true, data: null } : GONE;
}

export async function deleteTask(
  actor: Actor,
  { id }: { id: string },
): Promise<Result<null>> {
  allow(actor, "owner");
  return (await repository.deleteTask(id)) ? { ok: true, data: null } : GONE;
}
