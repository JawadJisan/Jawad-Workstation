import "server-only";

import type { z } from "zod";

import type {
  createWorkstreamInput,
  projectWorkstreamInput,
  updateWorkstreamInput,
} from "@/lib/schemas/work";
import { fail, type Result } from "@/lib/utils/result";
import { slugify } from "@/lib/utils/slug";
import { areaExists } from "@/server/db/tasks";
import * as repository from "@/server/db/workstreams";

import { type Actor, allow } from "./actor";

export async function listWorkstreams(
  actor: Actor,
  options: { archived: boolean } = { archived: false },
) {
  allow(actor, "owner");
  return repository.listWorkstreams(options);
}

export async function getWorkstream(actor: Actor, slug: string) {
  allow(actor, "owner");
  return repository.findWorkstream(slug);
}

export async function createWorkstream(
  actor: Actor,
  { name, goal }: z.output<typeof createWorkstreamInput>,
): Promise<Result<{ id: string; slug: string }>> {
  allow(actor, "owner");
  const base = slugify(name);
  for (let attempt = 1; attempt <= 20; attempt += 1) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    const created = await repository.createWorkstream({ slug, name, goal });
    if (created) return { ok: true, data: { id: created.id, slug } };
  }
  return fail("CONFLICT", "Choose another name.");
}

/** Also archives and brings back. Tasks and notes stay where they are. */
export async function updateWorkstream(
  actor: Actor,
  { id, ...data }: z.output<typeof updateWorkstreamInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  return (await repository.updateWorkstream(id, data))
    ? { ok: true, data: null }
    : fail("NOT_FOUND", "This workstream no longer exists.");
}

/** `id` is the project. Linking twice changes nothing. */
export async function linkProject(
  actor: Actor,
  { id, workstreamId }: z.output<typeof projectWorkstreamInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  if (!(await areaExists({ projectId: id, workstreamId }))) {
    return fail("NOT_FOUND", "That workstream or project is gone.");
  }
  await repository.linkProject(id, workstreamId);
  return { ok: true, data: null };
}

/** The tasks and notes keep both. */
export async function unlinkProject(
  actor: Actor,
  { id, workstreamId }: z.output<typeof projectWorkstreamInput>,
): Promise<Result<null>> {
  allow(actor, "owner");
  await repository.unlinkProject(id, workstreamId);
  return { ok: true, data: null };
}
