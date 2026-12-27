import "server-only";

import type { z } from "zod";

import type { createNoteInput, updateNoteInput } from "@/lib/schemas/work";
import { fail, type Result } from "@/lib/utils/result";
import * as repository from "@/server/db/notes";
import { areaExists } from "@/server/db/tasks";

import { type Actor, allow } from "./actor";

const LIMIT = 100;

const GONE = fail("NOT_FOUND", "This note no longer exists.");
const AREA_GONE = fail("NOT_FOUND", "That workstream or project is gone.");

export async function listNotes(
  actor: Actor,
  options: {
    search?: string;
    workstreamId?: string;
    projectId?: string;
    archived?: boolean;
  } = {},
) {
  allow(actor, "owner");
  return repository.listNotes({ ...options, limit: LIMIT });
}

export async function getNote(actor: Actor, id: string) {
  allow(actor, "owner");
  return repository.findNote(id);
}

export async function createNote(
  actor: Actor,
  input: z.output<typeof createNoteInput>,
): Promise<Result<{ id: string }>> {
  allow(actor, "owner");
  if (!(await areaExists(input))) return AREA_GONE;
  const { id } = await repository.createNote(input);
  return { ok: true, data: { id } };
}

export async function updateNote(
  actor: Actor,
  { id, version, ...data }: z.output<typeof updateNoteInput>,
): Promise<Result<{ version: number }>> {
  allow(actor, "owner");
  if (!(await areaExists(data))) return AREA_GONE;
  const saved = await repository.updateNote(id, version, data);
  if (saved) return { ok: true, data: { version: saved } };
  return (await repository.findNote(id))
    ? fail(
        "CONFLICT",
        "This note was changed in another tab. Copy your text, then reload.",
      )
    : GONE;
}

export async function setNoteArchived(
  actor: Actor,
  { id }: { id: string },
  archived: boolean,
): Promise<Result<null>> {
  allow(actor, "owner");
  return (await repository.setNoteArchived(id, archived))
    ? { ok: true, data: null }
    : GONE;
}
