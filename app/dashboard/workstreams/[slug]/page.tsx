import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { updateWorkstream } from "@/actions/workstreams";
import { ActionForm } from "@/components/dashboard/action-form";
import { NoteLinks } from "@/components/dashboard/note-links";
import { Empty, Panel } from "@/components/dashboard/panel";
import { NewTask, TaskList } from "@/components/dashboard/task-list";
import { WorkstreamFields } from "@/components/dashboard/workstream-fields";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { SelectField } from "@/components/ui/select-field";
import { workstreamStatuses } from "@/lib/schemas/work";
import { decodeParam } from "@/lib/utils/slug";
import { requireOwner } from "@/server/auth/owner";
import { listNotes } from "@/server/services/notes";
import { listTaskTree } from "@/server/services/tasks";
import { getWorkstream, listWorkstreams } from "@/server/services/workstreams";

export const metadata: Metadata = { title: "Workstream" };
export const instant = false;

export default async function WorkstreamPage({
  params,
}: PageProps<"/dashboard/workstreams/[slug]">) {
  const owner = await requireOwner();
  const workstream = await getWorkstream(
    owner,
    decodeParam((await params).slug),
  );
  if (!workstream) notFound();
  const { id, name, goal, status } = workstream;
  const [tasks, notes, areas] = await Promise.all([
    listTaskTree(owner, id),
    listNotes(owner, { workstreamId: id }),
    listWorkstreams(owner),
  ]);

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name="Workstream.open" command={status} />}
          title={name}
          text={goal || "No goal written yet."}
        />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title="TASKS">
          {tasks.length ? (
            <TaskList tasks={tasks} areas={areas} />
          ) : (
            <Empty>No tasks yet.</Empty>
          )}
        </Panel>
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="NEW_TASK">
            <NewTask workstreamId={id} />
          </Panel>
          <Panel title="NOTES">
            {notes.length ? (
              <NoteLinks notes={notes} />
            ) : (
              <Empty>No notes yet.</Empty>
            )}
            <Link
              href={`/dashboard/notes/new?workstream=${id}`}
              className="self-start font-mono text-label-md text-neuron hover:text-signal"
            >
              New note
            </Link>
          </Panel>
          <Panel title="SETTINGS">
            <ActionForm
              action={updateWorkstream}
              values={{ id }}
              submit="./save_workstream"
            >
              <WorkstreamFields name={name} goal={goal} />
              <SelectField
                label="STATUS"
                name="status"
                options={workstreamStatuses.map((value) => ({
                  value,
                  label: value,
                }))}
                defaultValue={status}
              />
            </ActionForm>
          </Panel>
        </div>
      </div>
    </div>
  );
}
