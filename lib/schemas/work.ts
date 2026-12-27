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

export const projectTypes = [
  "APP",
  "TOOL",
  "LIBRARY",
  "RESEARCH",
  "CLIENT",
] as const;
export const projectStatuses = ["IDEA", "ACTIVE", "PAUSED", "SHIPPED"] as const;
export const visibilities = ["PRIVATE", "PUBLIC"] as const;
export const linkKinds = ["REPO", "LIVE", "DOCS", "DESIGN", "VIDEO"] as const;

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

/** "React, Next.js, React" becomes ["React", "Next.js"]. */
const list = (what: string) =>
  z
    .string()
    .max(1000, `Use fewer ${what}.`)
    .transform((text) => [
      ...new Set(
        text
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ])
    .pipe(
      z
        .array(z.string().max(40, "Use 40 characters or fewer for each."))
        .max(20, `Use 20 ${what} or fewer.`),
    );

const project = {
  name: line("name", 80),
  type: z.enum(projectTypes),
  status: z.enum(projectStatuses),
  summary: z.string().trim().max(500, "Use 500 characters or fewer."),
  role: z
    .string()
    .trim()
    .max(120, "Use 120 characters or fewer.")
    .transform((value) => value || null),
  stack: list("tools"),
  tags: list("tags"),
  staleAfterDays: z.coerce
    .number("Enter a number of days.")
    .int("Enter whole days.")
    .min(1, "Use 1 day or more.")
    .max(365, "Use 365 days or fewer."),
};
export const createProjectInput = z.object(project);
export const updateProjectInput = z.object({ id, ...project });
export const visibilityInput = z.object({
  id,
  visibility: z.enum(visibilities),
});

/** `id` is the project in both. */
export const addLinkInput = z.object({
  id,
  kind: z.enum(linkKinds),
  url: z
    .url({ protocol: /^https$/, error: "Enter an address with https://." })
    .max(500, "This address is too long."),
  label: z
    .string()
    .trim()
    .max(60, "Use 60 characters or fewer.")
    .transform((value) => value || null),
});
export const projectWorkstreamInput = z.object({ id, workstreamId: id });
