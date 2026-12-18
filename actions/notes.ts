"use server";

import { idInput } from "@/lib/schemas/auth";
import { createNoteInput, updateNoteInput } from "@/lib/schemas/work";
import { ownerAction } from "@/server/auth/action";
import * as notes from "@/server/services/notes";

export const createNote = ownerAction(
  { action: "note.create", schema: createNoteInput, entity: "Note" },
  (input, owner) => notes.createNote(owner, input),
);

export const updateNote = ownerAction(
  { action: "note.update", schema: updateNoteInput, entity: "Note" },
  (input, owner) => notes.updateNote(owner, input),
);

export const archiveNote = ownerAction(
  { action: "note.archive", schema: idInput, entity: "Note" },
  (input, owner) => notes.setNoteArchived(owner, input, true),
);

export const restoreNote = ownerAction(
  { action: "note.restore", schema: idInput, entity: "Note" },
  (input, owner) => notes.setNoteArchived(owner, input, false),
);
