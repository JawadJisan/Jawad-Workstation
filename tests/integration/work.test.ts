import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTaskInput } from "@/lib/schemas/work";
import { db } from "@/server/db/client";
import type { Actor, OwnerActor } from "@/server/services/actor";
import { listMessages, setMessageStatus } from "@/server/services/contact";
import {
  createNote,
  listNotes,
  setNoteArchived,
  updateNote,
} from "@/server/services/notes";
import { getOverview } from "@/server/services/overview";
import {
  createTask,
  deleteTask,
  listTasks,
  listTaskTree,
  rescheduleTask,
  setTaskStatus,
  type TaskView,
  updateTask,
} from "@/server/services/tasks";
import {
  createWorkstream,
  getWorkstream,
  listWorkstreams,
  updateWorkstream,
} from "@/server/services/workstreams";

import { stubEnv } from "./env";

stubEnv();

const owner: OwnerActor = {
  kind: "owner",
  userId: "owner",
  sessionId: "session",
  totpReady: true,
  steppedUp: false,
};

let thesis = "";
let masters = "";

async function workstream(name: string) {
  const result = await createWorkstream(owner, { name, goal: "" });
  if (!result.ok) throw new Error(result.error.message);
  return result.data;
}

/** The input as a form sends it. */
const taskInput = (fields: object) =>
  createTaskInput.parse({
    title: "Task",
    priority: "NORMAL",
    date: "",
    time: "",
    workstreamId: thesis,
    ...fields,
  });

async function task(fields: object) {
  const result = await createTask(owner, taskInput(fields));
  if (!result.ok) throw new Error(result.error.message);
  return result.data.id;
}

const titles = async (view: TaskView) =>
  (await listTasks(owner, view)).map(({ title }) => title);

beforeEach(async () => {
  await db().$executeRaw`
    TRUNCATE "Task", "Note", "Workstream", "Project", "ContactMessage" CASCADE`;
  thesis = (await workstream("Thesis")).id;
  masters = (await workstream("Master's applications")).id;
});
afterEach(() => vi.useRealTimers());

describe("tasks", () => {
  it("sorts by date, then priority, and puts tasks without a date last", async () => {
    await task({ title: "no date", priority: "HIGH" });
    await task({ title: "later", date: "2027-01-05" });
    await task({ title: "soon", date: "2027-01-02" });
    await task({
      title: "soon, important",
      date: "2027-01-02",
      priority: "HIGH",
    });
    expect(await titles("open")).toEqual([
      "soon, important",
      "soon",
      "later",
      "no date",
    ]);
  });

  it("finds late tasks and this week by the clock in Dhaka", async () => {
    // 00:30 on 18 December in Dhaka.
    vi.useFakeTimers({
      now: new Date("2026-12-17T18:30:00Z"),
      toFake: ["Date"],
    });
    await task({ title: "yesterday", date: "2026-12-17" });
    await task({ title: "today", date: "2026-12-18" });
    await task({ title: "just passed", date: "2026-12-18", time: "00:29" });
    await task({ title: "tonight", date: "2026-12-18", time: "23:00" });
    await task({ title: "day 7", date: "2026-12-25" });
    await task({ title: "day 7 late", date: "2026-12-25", time: "23:59" });
    await task({ title: "day 8", date: "2026-12-26" });
    await task({ title: "day 8 early", date: "2026-12-26", time: "00:00" });

    expect((await titles("overdue")).sort()).toEqual([
      "just passed",
      "yesterday",
    ]);
    expect((await titles("week")).sort()).toEqual([
      "day 7",
      "day 7 late",
      "just passed",
      "today",
      "tonight",
      "yesterday",
    ]);
    expect((await getOverview(owner)).counts).toEqual({
      open: 8,
      overdue: 2,
      newMessages: 0,
      activeWorkstreams: 2,
      projects: 0,
    });
  });

  it("keeps finished tasks out of every other list", async () => {
    const id = await task({ title: "done", date: "2020-01-01" });
    await setTaskStatus(owner, { id, status: "DONE" });
    for (const view of ["open", "overdue", "week", "waiting"] as const) {
      expect(await titles(view), view).toEqual([]);
    }
    expect(await titles("finished")).toEqual(["done"]);
    expect((await listWorkstreams(owner)).map((row) => row.openTasks)).toEqual([
      0, 0,
    ]);
  });

  it("always belongs to a real area", async () => {
    expect(
      await createTask(owner, taskInput({ workstreamId: "" })),
    ).toMatchObject({ error: { code: "VALIDATION" } });
    expect(
      await createTask(owner, taskInput({ workstreamId: "gone" })),
    ).toMatchObject({ error: { code: "NOT_FOUND" } });
    // The database refuses it as well.
    await expect(
      db().task.create({ data: { title: "nowhere" } }),
    ).rejects.toThrow(/Task_has_an_area/);
  });

  it("moves sub-tasks along with their parent, one level deep", async () => {
    const parent = await task({ title: "parent" });
    // The area in the form is ignored: a sub-task has the one of its parent.
    const child = await task({
      title: "child",
      parentId: parent,
      workstreamId: masters,
    });
    expect(
      (await listTaskTree(owner, { workstreamId: thesis }))[0],
    ).toMatchObject({
      title: "parent",
      children: [{ title: "child" }],
    });
    expect(
      await createTask(owner, taskInput({ parentId: child })),
    ).toMatchObject({ error: { code: "VALIDATION" } });

    const changes = { ...taskInput({ title: "moved" }), workstreamId: masters };
    await updateTask(owner, { ...changes, id: parent });
    expect(await listTaskTree(owner, { workstreamId: thesis })).toEqual([]);
    expect(
      (await listTaskTree(owner, { workstreamId: masters }))[0].children,
    ).toHaveLength(1);

    // Changing the sub-task can't pull it out of that area.
    await updateTask(owner, { ...changes, id: child, workstreamId: thesis });
    expect(
      (await listTaskTree(owner, { workstreamId: masters }))[0].children,
    ).toHaveLength(1);

    await deleteTask(owner, { id: parent });
    expect(await db().task.count()).toBe(0);
  });

  it("reschedules, and says when a task is gone", async () => {
    const id = await task({ date: "2026-12-20", time: "10:00" });
    await rescheduleTask(owner, { id, date: "2026-12-21", time: "" });
    expect(await db().task.findUnique({ where: { id } })).toMatchObject({
      dueAt: new Date("2026-12-21T00:00:00Z"),
      allDay: true,
    });
    expect(
      await setTaskStatus(owner, { id: "gone", status: "DONE" }),
    ).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("refuses dates that don't exist and a time without a date", () => {
    for (const fields of [
      { date: "2027-02-30" },
      { time: "10:00" },
      { title: "   " },
    ]) {
      expect(() => taskInput(fields)).toThrow();
    }
  });
});

describe("workstreams", () => {
  it("gives the same name another address, also at the same moment", async () => {
    const slugs = await Promise.all(
      Array.from({ length: 4 }, async () => (await workstream("Thesis")).slug),
    );
    expect(slugs.sort()).toEqual([
      "thesis-2",
      "thesis-3",
      "thesis-4",
      "thesis-5",
    ]);
  });

  it("keeps its address and its tasks when renamed and archived", async () => {
    await task({ title: "still here" });
    await updateWorkstream(owner, {
      id: thesis,
      name: "MSc thesis",
      goal: "Defend it",
      status: "ARCHIVED",
    });
    expect(await getWorkstream(owner, "thesis")).toMatchObject({
      name: "MSc thesis",
    });
    expect(await listWorkstreams(owner)).toHaveLength(1);
    expect(await listWorkstreams(owner, { archived: true })).toHaveLength(1);
    expect(await titles("open")).toEqual(["still here"]);
  });
});

describe("notes", () => {
  const note = {
    title: "Ideas",
    body: "",
    workstreamId: null,
    projectId: null,
  };

  it("never overwrites a change from another tab", async () => {
    const created = await createNote(owner, note);
    if (!created.ok) throw new Error();
    const { id } = created.data;

    const saves = await Promise.all(
      ["first", "second"].map((body) =>
        updateNote(owner, { ...note, id, version: 1, body }),
      ),
    );
    expect(saves.filter((result) => result.ok)).toHaveLength(1);
    expect(saves.find((result) => !result.ok)).toMatchObject({
      error: { code: "CONFLICT" },
    });
    expect(
      await updateNote(owner, { ...note, id, version: 2, body: "third" }),
    ).toEqual({ ok: true, data: { version: 3 } });
    expect(
      await updateNote(owner, { ...note, id: "gone", version: 1 }),
    ).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("searches title and text, also for signs that mean something in SQL", async () => {
    await createNote(owner, { ...note, title: "100% sure" });
    await createNote(owner, { ...note, title: "Other", body: "থিসিস IDEAS" });
    const found = async (search: string) =>
      (await listNotes(owner, { search })).map(({ title }) => title);
    expect(await found("ideas")).toEqual(["Other"]);
    expect(await found("থিসিস")).toEqual(["Other"]);
    expect(await found("%")).toEqual(["100% sure"]);
    expect(await found("_")).toEqual([]);
    expect(await found("\\")).toEqual([]);
  });

  it("archives instead of deleting", async () => {
    const created = await createNote(owner, note);
    if (!created.ok) throw new Error();
    await setNoteArchived(owner, created.data, true);
    expect(await listNotes(owner)).toEqual([]);
    expect(await listNotes(owner, { archived: true })).toHaveLength(1);
    await setNoteArchived(owner, created.data, false);
    expect(await listNotes(owner)).toHaveLength(1);
  });
});

describe("messages", () => {
  it("shows them without the hashed address and moves them around", async () => {
    const { id } = await db().contactMessage.create({
      data: {
        name: "Ada",
        email: "ada@example.com",
        scope: "WORK",
        body: "Hello there",
        ipHash: "secret-hash",
      },
    });
    const open = await listMessages(owner, "open");
    expect(open).toHaveLength(1);
    expect(JSON.stringify(open)).not.toContain("secret-hash");

    await setMessageStatus(owner, { id, status: "SPAM" });
    expect(await listMessages(owner, "open")).toEqual([]);
    expect(await listMessages(owner, "spam")).toHaveLength(1);
  });
});

it("every service refuses anyone but the owner", async () => {
  const visitor = { kind: "system" } as Actor;
  const calls = [
    () => listTasks(visitor, "open"),
    () => listTaskTree(visitor, { workstreamId: thesis }),
    () => createTask(visitor, taskInput({})),
    () => deleteTask(visitor, { id: "x" }),
    () => setTaskStatus(visitor, { id: "x", status: "DONE" }),
    () => listWorkstreams(visitor),
    () => getWorkstream(visitor, "thesis"),
    () => listNotes(visitor),
    () => setNoteArchived(visitor, { id: "x" }, true),
    () => listMessages(visitor, "open"),
    () => setMessageStatus(visitor, { id: "x", status: "SPAM" }),
    () => getOverview(visitor),
  ];
  for (const call of calls) await expect(call()).rejects.toThrow();
});
