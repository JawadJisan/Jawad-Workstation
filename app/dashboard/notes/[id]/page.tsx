import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { archiveNote, restoreNote } from "@/actions/notes";
import { ActionButton } from "@/components/dashboard/action-button";
import { Markdown } from "@/components/dashboard/markdown";
import { NoteEditor } from "@/components/dashboard/note-editor";
import { Empty, Panel } from "@/components/dashboard/panel";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { formatTime } from "@/lib/utils/format";
import { requireOwner } from "@/server/auth/owner";
import { getNote } from "@/server/services/notes";
import { listWorkstreams } from "@/server/services/workstreams";

export const metadata: Metadata = { title: "Note" };
export const instant = false;

export default async function NotePage({
  params,
}: PageProps<"/dashboard/notes/[id]">) {
  const owner = await requireOwner();
  const note = await getNote(owner, (await params).id);
  if (!note) notFound();
  const { id, version, title, body, projectId, workstreamId } = note;

  const [current, archived] = await Promise.all([
    listWorkstreams(owner),
    listWorkstreams(owner, { archived: true }),
  ]);
  // An archived workstream is offered only to the note that belongs to it.
  const areas = [
    ...current,
    ...archived.filter((area) => area.id === workstreamId),
  ];

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={
            <SectionLabel
              name="Notes.open"
              command={note.archivedAt ? "archived" : `v${version}`}
            />
          }
          title={title}
          text={`Last saved ${formatTime(note.updatedAt)}.`}
        />
        <div className="flex">
          {note.archivedAt ? (
            <ActionButton action={restoreNote.bind(null, { id })}>
              restore
            </ActionButton>
          ) : (
            <ActionButton action={archiveNote.bind(null, { id })}>
              archive
            </ActionButton>
          )}
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="EDITOR">
          <NoteEditor
            key={id}
            note={{ id, version, title, body, projectId }}
            workstreamId={workstreamId ?? ""}
            areas={areas}
          />
        </Panel>
        <Panel title="SAVED_TEXT">
          {body ? <Markdown>{body}</Markdown> : <Empty>Nothing written.</Empty>}
        </Panel>
      </div>
    </div>
  );
}
