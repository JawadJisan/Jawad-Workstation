"use server";

import { idInput } from "@/lib/schemas/auth";
import {
  createTaskInput,
  rescheduleInput,
  taskStatusInput,
  updateTaskInput,
} from "@/lib/schemas/work";
import { ownerAction } from "@/server/auth/action";
import * as tasks from "@/server/services/tasks";

export const createTask = ownerAction(
  { action: "task.create", schema: createTaskInput, entity: "Task" },
  (input, owner) => tasks.createTask(owner, input),
);

export const updateTask = ownerAction(
  { action: "task.update", schema: updateTaskInput, entity: "Task" },
  (input, owner) => tasks.updateTask(owner, input),
);

export const setTaskStatus = ownerAction(
  { action: "task.status", schema: taskStatusInput, entity: "Task" },
  (input, owner) => tasks.setTaskStatus(owner, input),
);

export const rescheduleTask = ownerAction(
  { action: "task.reschedule", schema: rescheduleInput, entity: "Task" },
  (input, owner) => tasks.rescheduleTask(owner, input),
);

export const deleteTask = ownerAction(
  { action: "task.delete", schema: idInput, entity: "Task" },
  (input, owner) => tasks.deleteTask(owner, input),
);
