import type { Metadata } from "next";
import Link from "next/link";

import { Empty, Panel } from "@/components/dashboard/panel";
import { NewTask, TaskList } from "@/components/dashboard/task-list";
import { ViewLinks } from "@/components/dashboard/view-links";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { requireOwner } from "@/server/auth/owner";
import { listAreas } from "@/server/services/areas";
import { listTasks, taskViews } from "@/server/services/tasks";

export const metadata: Metadata = { title: "Tasks" };
export const instant = false;

export default async function TasksPage({
  searchParams,
}: PageProps<"/dashboard/tasks">) {
  const owner = await requireOwner();
  const { view: asked } = await searchParams;
  const view = taskViews.find((name) => name === asked) ?? "open";
  const [tasks, areas] = await Promise.all([
    listTasks(owner, view),
    listAreas(owner),
  ]);

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={
            <SectionLabel name="Tasks.list" command={`todo --${view}`} />
          }
          title="Tasks"
          text="One list across all workstreams and projects, the nearest date first."
        />
        <ViewLinks
          label="Task views"
          current={view}
          views={taskViews.map((name) => ({
            value: name,
            label: name,
            href: `/dashboard/tasks?view=${name}`,
          }))}
        />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title={`TASKS // ${view.toUpperCase()}`}>
          {tasks.length ? (
            <TaskList tasks={tasks} areas={areas} />
          ) : (
            <Empty>No tasks here.</Empty>
          )}
        </Panel>
        <Panel title="NEW_TASK">
          {areas.workstreams.length || areas.projects.length ? (
            <NewTask areas={areas} />
          ) : (
            <Empty>
              A task needs a{" "}
              <Link
                href="/dashboard/workstreams"
                className="text-signal underline"
              >
                workstream
              </Link>{" "}
              or a{" "}
              <Link
                href="/dashboard/projects/new"
                className="text-signal underline"
              >
                project
              </Link>
              .
            </Empty>
          )}
        </Panel>
      </div>
    </div>
  );
}
