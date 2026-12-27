"use client";

import { useState } from "react";

import { createNote, updateNote } from "@/actions/notes";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { type Area, areaOptions, type Areas } from "@/lib/utils/areas";
import { openFresh } from "@/lib/utils/open-fresh";

import { ActionForm } from "./action-form";

type NoteEditorProps = {
  /** Without a note, a new one is made. */
  note?: {
    id: string;
    version: number;
    title: string;
    body: string;
    workstream: Area | null;
    project: Area | null;
  };
  /** Chosen at first in a new note. */
  workstreamId?: string;
  projectId?: string;
  areas: Areas;
};

export function NoteEditor({
  note,
  workstreamId,
  projectId,
  areas,
}: NoteEditorProps) {
  // The version this text is based on. Not taken from newer props: those may
  // contain a change from another tab that was never shown in the fields.
  const [version, setVersion] = useState(note?.version);

  const fields = (
    <>
      <TextField
        label="TITLE"
        name="title"
        maxLength={200}
        defaultValue={note?.title}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="WORKSTREAM"
          name="workstreamId"
          options={areaOptions(areas.workstreams, note?.workstream)}
          defaultValue={note?.workstream?.id ?? workstreamId}
        />
        <SelectField
          label="PROJECT"
          name="projectId"
          options={areaOptions(areas.projects, note?.project)}
          defaultValue={note?.project?.id ?? projectId}
        />
      </div>
      <TextAreaField
        label="TEXT (Markdown)"
        name="body"
        rows={16}
        maxLength={100_000}
        defaultValue={note?.body}
      />
    </>
  );

  return note ? (
    <ActionForm
      action={updateNote}
      values={{ id: note.id, version }}
      submit="./save_note"
      onSaved={(saved) => setVersion(saved.version)}
    >
      {fields}
    </ActionForm>
  ) : (
    <ActionForm
      action={createNote}
      submit="./create_note"
      // Next keeps pages in the background. A full load drops this form, so
      // the same note can't be created twice by going back to it.
      onSaved={({ id }) => openFresh(`/dashboard/notes/${id}`)}
    >
      {fields}
    </ActionForm>
  );
}
