import { z } from "zod";

export const taskStatuses = [
  "TODO",
  "DOING",
  "WAITING",
  "DONE",
  "CANCELLED",
] as const;
export const taskPriorities = ["LOW", "NORMAL", "HIGH"] as const;
export const workstreamStatuses = ["ACTIVE", "PAUSED", "ARCHIVED"] as const;
export const messageStatuses = [
  "NEW",
  "READ",
  "REPLIED",
  "SPAM",
  "ARCHIVED",
] as const;

export type TaskStatus = (typeof taskStatuses)[number];
export type MessageStatus = (typeof messageStatuses)[number];

const id = z.string().min(1).max(64);
/** A <select> sends an empty text for "none". */
const optionalId = z
  .union([id, z.literal("")])
  .nullish()
  .transform((value) => value || null);

const line = (what: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `Enter a ${what}.`)
    .max(max, `Use ${max} characters or fewer.`);

const due = {
  date: z.union([z.literal(""), z.iso.date("Choose a real date.")]),
  time: z.union([z.literal(""), z.iso.time({ precision: -1 })]),
};
const timeNeedsDate = [
  ({ date, time }: { date: string; time: string }) => !time || !!date,
  "Choose a date for this time.",
] as const;

const task = {
  title: line("title", 200),
  priority: z.enum(taskPriorities),
  ...due,
  workstreamId: optionalId,
  projectId: optionalId,
};

export const createTaskInput = z
  .object({ ...task, parentId: optionalId })
  .refine(...timeNeedsDate);
export const updateTaskInput = z
  .object({ id, ...task })
  .refine(...timeNeedsDate);
export const taskStatusInput = z.object({ id, status: z.enum(taskStatuses) });
export const rescheduleInput = z
  .object({ id, ...due })
  .refine(...timeNeedsDate);

const workstream = {
  name: line("name", 80),
  goal: z.string().trim().max(1000, "Use 1,000 characters or fewer."),
};
export const createWorkstreamInput = z.object(workstream);
export const updateWorkstreamInput = z.object({
  id,
  ...workstream,
  status: z.enum(workstreamStatuses),
});

const note = {
  title: line("title", 200),
  body: z.string().max(100_000, "This note is too long."),
  workstreamId: optionalId,
  projectId: optionalId,
};
export const createNoteInput = z.object(note);
export const updateNoteInput = z.object({
  id,
  version: z.number().int().positive(),
  ...note,
});

export const messageStatusInput = z.object({
  id,
  status: z.enum(messageStatuses),
});
