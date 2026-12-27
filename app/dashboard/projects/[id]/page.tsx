import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  archiveProject,
  deleteProject,
  restoreProject,
  setVisibility,
} from "@/actions/projects";
import { linkProject, unlinkProject } from "@/actions/workstreams";
import { ActionButton } from "@/components/dashboard/action-button";
import { ActionForm } from "@/components/dashboard/action-form";
import { NoteLinks } from "@/components/dashboard/note-links";
import { Empty, Panel } from "@/components/dashboard/panel";
import { ProjectForm } from "@/components/dashboard/project-form";
import { ProjectLinks } from "@/components/dashboard/project-links";
import { NewTask, TaskList } from "@/components/dashboard/task-list";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { SelectField } from "@/components/ui/select-field";
import { requireOwner } from "@/server/auth/owner";
import { listAreas } from "@/server/services/areas";
import { listNotes } from "@/server/services/notes";
import { getProject } from "@/server/services/projects";
import { listTaskTree } from "@/server/services/tasks";

export const metadata: Metadata = { title: "Project" };
export const instant = false;

const quietLink =
  "self-start font-mono text-label-md text-neuron hover:text-signal";

export default async function ProjectPage({
  params,
}: PageProps<"/dashboard/projects/[id]">) {
  const owner = await requireOwner();
  const project = await getProject(owner, (await params).id);
  if (!project) notFound();
  const { id, slug, name, summary, status, visibility, archivedAt } = project;
  const [tasks, notes, areas] = await Promise.all([
    listTaskTree(owner, { projectId: id }),
    listNotes(owner, { projectId: id }),
    listAreas(owner),
  ]);
  const linked = project.workstreams;
  const others = areas.workstreams.filter(
    (area) => !linked.some((workstream) => workstream.id === area.id),
  );
  const isPublic = visibility === "PUBLIC";

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={
            <SectionLabel
              name="Project.open"
              command={archivedAt ? "ARCHIVED" : `${status} ${visibility}`}
            />
          }
          title={name}
          text={summary || "No summary written yet."}
        />
        <div className="flex flex-wrap items-center gap-4">
          {archivedAt ? (
            <>
              <ActionButton action={restoreProject.bind(null, { id })}>
                restore
              </ActionButton>
              <ActionButton
                action={deleteProject.bind(null, { id })}
                goTo="/dashboard/projects?view=archived"
              >
                delete for good
              </ActionButton>
            </>
          ) : (
            <>
              <ActionButton
                action={setVisibility.bind(null, {
                  id,
                  visibility: isPublic ? "PRIVATE" : "PUBLIC",
                })}
              >
                {isPublic ? "make private" : "publish"}
              </ActionButton>
              <ActionButton action={archiveProject.bind(null, { id })}>
                {isPublic ? "archive and make private" : "archive"}
              </ActionButton>
            </>
          )}
          {isPublic ? (
            <Link
              href={`/projects/${slug}`}
              className="font-mono text-label-md text-neuron hover:text-signal"
            >
              Public page
            </Link>
          ) : null}
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="TASKS">
            {tasks.length ? (
              <TaskList tasks={tasks} areas={areas} />
            ) : (
              <Empty>No tasks yet.</Empty>
            )}
          </Panel>
          <Panel title="FACTS">
            <ProjectForm project={project} />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="NEW_TASK">
            <NewTask projectId={id} />
          </Panel>
          <Panel title="LINKS">
            <ProjectLinks projectId={id} links={project.links} />
          </Panel>
          <Panel title="NOTES">
            {notes.length ? (
              <NoteLinks notes={notes} />
            ) : (
              <Empty>No notes yet.</Empty>
            )}
            <Link
              href={`/dashboard/notes/new?project=${id}`}
              className={quietLink}
            >
              New note
            </Link>
          </Panel>
          <Panel title="WORKSTREAMS">
            {linked.length ? (
              <ul className="flex flex-col gap-2">
                {linked.map((workstream) => (
                  <li
                    key={workstream.id}
                    className="flex items-start justify-between gap-4"
                  >
                    <Link
                      href={`/dashboard/workstreams/${workstream.slug}`}
                      className="min-w-0 text-body-md break-words hover:text-signal"
                    >
                      {workstream.name}
                    </Link>
                    <ActionButton
                      action={unlinkProject.bind(null, {
                        id,
                        workstreamId: workstream.id,
                      })}
                      label={`unlink workstream: ${workstream.name}`}
                    >
                      unlink
                    </ActionButton>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Not part of a workstream.</Empty>
            )}
            {others.length ? (
              <ActionForm
                action={linkProject}
                values={{ id }}
                submit="./link_workstream"
              >
                <SelectField
                  label="WORKSTREAM"
                  name="workstreamId"
                  options={others.map((area) => ({
                    value: area.id,
                    label: area.name,
                  }))}
                />
              </ActionForm>
            ) : null}
          </Panel>
        </div>
      </div>
    </div>
  );
}
