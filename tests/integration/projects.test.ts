import { beforeEach, describe, expect, inject, it, vi } from "vitest";

import {
  addLinkInput,
  createNoteInput,
  createProjectInput,
  createTaskInput,
} from "@/lib/schemas/work";
import { db } from "@/server/db/client";
import type { Actor, OwnerActor } from "@/server/services/actor";
import { listAreas } from "@/server/services/areas";
import { createNote, listNotes } from "@/server/services/notes";
import { getOverview } from "@/server/services/overview";
import {
  addLink,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  removeLink,
  setProjectArchived,
  setVisibility,
  updateProject,
} from "@/server/services/projects";
import {
  getPublicProject,
  listPublicProjects,
} from "@/server/services/public-projects";
import { createTask, listTaskTree } from "@/server/services/tasks";
import {
  createWorkstream,
  getWorkstream,
  linkProject,
  unlinkProject,
} from "@/server/services/workstreams";

import { stubEnv } from "./env";

stubEnv();
// Outside of Next nothing is cached, and these two would throw.
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

const owner: OwnerActor = {
  kind: "owner",
  userId: "owner",
  sessionId: "session",
  totpReady: true,
  steppedUp: false,
};

/** The input as a form sends it. */
const input = (fields: object = {}) =>
  createProjectInput.parse({
    name: "Smart Farm",
    type: "APP",
    status: "ACTIVE",
    summary: "Finds sick plants.",
    role: "",
    stack: "",
    tags: "",
    staleAfterDays: "30",
    ...fields,
  });

async function project(fields: object = {}) {
  const result = await createProject(owner, input(fields));
  if (!result.ok) throw new Error(result.error.message);
  return result.data.id;
}

const publish = (id: string) =>
  setVisibility(owner, { id, visibility: "PUBLIC" });
const publicSlugs = async () =>
  (await listPublicProjects()).map(({ slug }) => slug);
const task = (projectId: string, title = "Task") =>
  createTask(
    owner,
    createTaskInput.parse({
      title,
      priority: "NORMAL",
      date: "",
      time: "",
      projectId,
    }),
  );

beforeEach(async () => {
  await db().$executeRaw`
    TRUNCATE "Task", "Note", "Workstream", "Project" CASCADE`;
});

describe("the form", () => {
  it("cleans lists and empty facts", () => {
    expect(
      input({ stack: " React, ,Next.js,React ", role: "  " }),
    ).toMatchObject({
      stack: ["React", "Next.js"],
      tags: [],
      role: null,
      staleAfterDays: 30,
    });
  });

  it("refuses links that are not https", () => {
    const link = { id: "x", kind: "LIVE", label: "" };
    for (const url of [
      "http://example.com",
      "javascript:alert(1)",
      "example.com",
      "",
    ]) {
      expect(addLinkInput.safeParse({ ...link, url }).success, url).toBe(false);
    }
    expect(
      addLinkInput.safeParse({ ...link, url: "https://example.com" }).success,
    ).toBe(true);
  });
});

describe("projects", () => {
  it("start private and get their own address, also at the same moment", async () => {
    const ids = await Promise.all(Array.from({ length: 3 }, () => project()));
    const rows = await Promise.all(ids.map((id) => getProject(owner, id)));
    expect(rows.map((row) => row?.slug).sort()).toEqual([
      "smart-farm",
      "smart-farm-2",
      "smart-farm-3",
    ]);
    expect(await listPublicProjects()).toEqual([]);
  });

  it("keep their address when renamed", async () => {
    const id = await project();
    await updateProject(owner, { ...input({ name: "Farm 2" }), id });
    expect(await getProject(owner, id)).toMatchObject({
      name: "Farm 2",
      slug: "smart-farm",
    });
  });

  it("are public only with a summary", async () => {
    const id = await project({ summary: "" });
    expect(await publish(id)).toMatchObject({ error: { code: "VALIDATION" } });
    await updateProject(owner, { ...input(), id });
    expect(await publish(id)).toMatchObject({ ok: true });
    expect(
      await updateProject(owner, { ...input({ summary: " " }), id }),
    ).toMatchObject({ error: { code: "VALIDATION" } });
    expect(await publicSlugs()).toEqual(["smart-farm"]);
  });

  it("leave the public site when archived, and don't come back alone", async () => {
    const id = await project();
    await publish(id);
    await setProjectArchived(owner, { id }, true);
    expect(await publicSlugs()).toEqual([]);
    expect(await getPublicProject("smart-farm")).toBeUndefined();
    expect(await publish(id)).toMatchObject({ error: { code: "VALIDATION" } });
    expect(await listProjects(owner)).toEqual([]);
    expect(await listProjects(owner, { archived: true })).toHaveLength(1);

    await setProjectArchived(owner, { id }, false);
    expect(await publicSlugs()).toEqual([]);
    expect(await listProjects(owner)).toHaveLength(1);
  });

  it("show visitors only what the public page needs", async () => {
    const id = await project({ tags: "secret-tag", stack: "React" });
    await project({ name: "Private one" });
    await task(id, "secret task");
    await addLink(owner, {
      id,
      kind: "REPO",
      url: "https://github.com/example/farm",
      label: null,
    });
    await publish(id);
    const today = new Date().toISOString().slice(0, 10);
    expect(await listPublicProjects()).toEqual([
      {
        slug: "smart-farm",
        name: "Smart Farm",
        type: "APP",
        status: "ACTIVE",
        summary: "Finds sick plants.",
        role: null,
        stack: ["React"],
        updated: today,
        links: [
          { kind: "REPO", url: "https://github.com/example/farm", label: null },
        ],
      },
    ]);
  });

  it("are deleted only when archived and without tasks", async () => {
    const id = await project();
    const note = await createNote(
      owner,
      createNoteInput.parse({ title: "Idea", body: "", projectId: id }),
    );
    expect(note.ok).toBe(true);
    await task(id);
    expect(await deleteProject(owner, { id })).toMatchObject({
      error: { code: "CONFLICT", message: "Archive this project first." },
    });
    await setProjectArchived(owner, { id }, true);
    expect(await deleteProject(owner, { id })).toMatchObject({
      error: { code: "CONFLICT", message: "Move or delete its tasks first." },
    });
    await db().task.deleteMany();
    expect(await deleteProject(owner, { id })).toMatchObject({ ok: true });
    expect(await deleteProject(owner, { id })).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
    expect(await listNotes(owner)).toMatchObject([
      { title: "Idea", project: null },
    ]);
  });

  it("say when they or a link are gone", async () => {
    const gone = { error: { code: "NOT_FOUND" } };
    const link = { url: "https://example.com", label: null } as const;
    expect(await updateProject(owner, { ...input(), id: "x" })).toMatchObject(
      gone,
    );
    expect(await publish("x")).toMatchObject(gone);
    expect(
      await addLink(owner, { ...link, id: "x", kind: "LIVE" }),
    ).toMatchObject(gone);
    expect(await removeLink(owner, { id: "x" })).toMatchObject(gone);
  });
});

describe("what belongs to a project", () => {
  it("lists its own tasks and notes", async () => {
    const [farm, other] = [await project(), await project({ name: "Other" })];
    await task(farm, "farm task");
    await task(other, "other task");
    await createNote(
      owner,
      createNoteInput.parse({ title: "farm note", body: "", projectId: farm }),
    );
    expect(await listTaskTree(owner, { projectId: farm })).toMatchObject([
      { title: "farm task", project: { id: farm } },
    ]);
    expect(await listNotes(owner, { projectId: farm })).toHaveLength(1);
    expect(await listNotes(owner, { projectId: other })).toEqual([]);
    expect((await listAreas(owner)).projects.map(({ id }) => id)).toEqual([
      other,
      farm,
    ]);
  });

  it("links to a workstream once, and unlinks", async () => {
    const id = await project();
    const created = await createWorkstream(owner, { name: "Thesis", goal: "" });
    if (!created.ok) throw new Error();
    const link = { id, workstreamId: created.data.id };
    await linkProject(owner, link);
    expect(await linkProject(owner, link)).toMatchObject({ ok: true });
    expect((await getProject(owner, id))?.workstreams).toHaveLength(1);
    expect((await getWorkstream(owner, "thesis"))?.projects).toMatchObject([
      { id, name: "Smart Farm" },
    ]);
    expect(await linkProject(owner, { ...link, id: "gone" })).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
    await unlinkProject(owner, link);
    expect((await getProject(owner, id))?.workstreams).toEqual([]);
  });

  it("counts as stale until something in it changes", async () => {
    const id = await project({ staleAfterDays: "7" });
    const paused = await project({ name: "Paused", status: "PAUSED" });
    await db().$executeRaw`
      UPDATE "Project" SET "updatedAt" = now() - interval '40 days'`;
    const stale = async () =>
      (await getOverview(owner)).staleProjects.map((row) => row.id);
    expect(await stale()).toEqual([id]);
    expect(paused).not.toBe(id);
    await task(id);
    expect(await stale()).toEqual([]);
  });
});

it("the migration keeps UniConnect online", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(
    "prisma/migrations/20261227000000_uniconnect/migration.sql",
    "utf8",
  );
  expect(inject("databaseUrl")).toContain("localhost");
  await db().$executeRawUnsafe(sql);
  // A second run changes nothing.
  await db().$executeRawUnsafe(sql);
  expect(await publicSlugs()).toEqual(["uniconnect"]);
});

it("every service refuses anyone but the owner", async () => {
  const stranger = { kind: "system" } as Actor;
  const id = { id: "x" };
  const calls = [
    () => listProjects(stranger),
    () => getProject(stranger, "x"),
    () => createProject(stranger, input()),
    () => updateProject(stranger, { ...input(), ...id }),
    () => setVisibility(stranger, { ...id, visibility: "PUBLIC" }),
    () => setProjectArchived(stranger, id, true),
    () => deleteProject(stranger, id),
    () => removeLink(stranger, id),
    () =>
      addLink(stranger, { ...id, kind: "LIVE", url: "https://a.b", label: "" }),
    () => linkProject(stranger, { ...id, workstreamId: "x" }),
    () => unlinkProject(stranger, { ...id, workstreamId: "x" }),
    () => listAreas(stranger),
  ];
  for (const call of calls) await expect(call()).rejects.toThrow();
});
