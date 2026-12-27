import "server-only";

import { db } from "./client";
import type { Note, Prisma } from "./generated/client";

export type { Note };

export type NoteData = Pick<
  Note,
  "title" | "body" | "workstreamId" | "projectId"
>;

/** Prisma passes these on as wildcards, so "100%" would match "100 ideas". */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

/** Without the text, which can be long. */
export function listNotes(options: {
  search?: string;
  workstreamId?: string;
  projectId?: string;
  archived?: boolean;
  limit: number;
}) {
  const { search, workstreamId, projectId, archived = false, limit } = options;
  const contains = {
    contains: search && escapeLike(search),
    mode: "insensitive",
  } as const;
  const where: Prisma.NoteWhereInput = {
    workstreamId,
    projectId,
    archivedAt: archived ? { not: null } : null,
    OR: search ? [{ title: contains }, { body: contains }] : undefined,
  };
  return db().note.findMany({
    where,
    select: {
      id: true,
      title: true,
      updatedAt: true,
      workstream: { select: { name: true } },
      project: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });
}

/** With the names of its areas, which may be archived. */
export function findNote(id: string) {
  const area = { select: { id: true, name: true } } as const;
  return db().note.findUnique({
    where: { id },
    include: { workstream: area, project: area },
  });
}

export function createNote(data: NoteData): Promise<Note> {
  return db().note.create({ data });
}

/** Saves only over the version that was edited. Returns the new version. */
export async function updateNote(
  id: string,
  version: number,
  data: NoteData,
): Promise<number | null> {
  const { count } = await db().note.updateMany({
    where: { id, version },
    data: { ...data, version: { increment: 1 } },
  });
  return count === 1 ? version + 1 : null;
}

export async function setNoteArchived(
  id: string,
  archived: boolean,
): Promise<boolean> {
  const { count } = await db().note.updateMany({
    where: { id },
    data: { archivedAt: archived ? new Date() : null },
  });
  return count === 1;
}
