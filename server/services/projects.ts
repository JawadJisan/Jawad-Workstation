import "server-only";

import type { z } from "zod";

import type {
  addLinkInput,
  createProjectInput,
  updateProjectInput,
  visibilityInput,
} from "@/lib/schemas/work";
import { fail, type Result } from "@/lib/utils/result";
import { slugify } from "@/lib/utils/slug";
import * as repository from "@/server/db/projects";

import { type Actor, allow } from "./actor";

const DAY = 24 * 60 * 60 * 1000;

const DONE = { ok: true, data: null } as const;
const GONE = fail("NOT_FOUND", "This project no longer exists.");
const NO_SUMMARY = fail("VALIDATION", "A public project needs a summary.");

type ListedProject = Awaited<
  ReturnType<typeof repository.listProjects>
>[number];

/** Being worked on, but nothing in it has changed for too long. */
function isStale(project: ListedProject): boolean {
  const { status, archivedAt, touchedAt, staleAfterDays } = project;
  return (
    status === "ACTIVE" &&
    !archivedAt &&
    Date.now() - touchedAt.getTime() > staleAfterDays * DAY
  );
}

export async function listProjects(
  actor: Actor,
  options: { archived: boolean } = { archived: false },
) {
  allow(actor, "owner");
  const projects = await repository.listProjects(options);
  return projects.map((project) => ({ ...project, stale: isStale(project) }));
}

export async function getProject(actor: Actor, id: string) {
  allow(actor, "owner");
  return repository.findProject(id);
}

/** Always private at first. */
export async function createProject(
  actor: Actor,
  input: z.output<typeof createProjectInput>,
): Promise<Result<{ id: string }>> {
  allow(actor, "owner");
  const base = slugify(input.name);
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    const created = await repository.createProject({ ...input, slug });
    if (created) return { ok: true, data: { id: created.id } };
  }
  return fail("CONFLICT", "Choose another name.");
}

export async function updateProject(
  actor: Actor,
  { id, ...data }: z.output<typeof updateProjectInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  if (await repository.updateProject(id, data)) return DONE;
  return (await repository.findProject(id)) ? NO_SUMMARY : GONE;
}

export async function setVisibility(
  actor: Actor,
  { id, visibility }: z.output<typeof visibilityInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  if (visibility === "PRIVATE") {
    return (await repository.patchProject(id, { visibility })) ? DONE : GONE;
  }
  if (await repository.publishProject(id)) return DONE;
  const project = await repository.findProject(id);
  if (!project) return GONE;
  return project.archivedAt
    ? fail("VALIDATION", "Restore this project first.")
    : NO_SUMMARY;
}

/** Archiving also makes it private, so restoring never publishes anything. */
export async function setProjectArchived(
  actor: Actor,
  { id }: { id: string },
  archived: boolean,
): Promise<Result<null>> {
  allow(actor, "owner");
  const saved = await repository.patchProject(
    id,
    archived
      ? { archivedAt: new Date(), visibility: "PRIVATE" }
      : { archivedAt: null },
  );
  return saved ? DONE : GONE;
}

export async function deleteProject(
  actor: Actor,
  { id }: { id: string },
): Promise<Result<null>> {
  allow(actor, "owner");
  if (await repository.deleteProject(id)) return DONE;
  const project = await repository.findProject(id);
  if (!project) return GONE;
  return project.archivedAt
    ? fail("CONFLICT", "Move or delete its tasks first.")
    : fail("CONFLICT", "Archive this project first.");
}

export async function addLink(
  actor: Actor,
  { id, ...link }: z.output<typeof addLinkInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  return (await repository.addLink(id, link)) ? DONE : GONE;
}

export async function removeLink(
  actor: Actor,
  { id }: { id: string },
): Promise<Result<null>> {
  allow(actor, "owner");
  return (await repository.removeLink(id))
    ? DONE
    : fail("NOT_FOUND", "This link no longer exists.");
}
