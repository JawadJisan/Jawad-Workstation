import Link from "next/link";
import type { ReactNode } from "react";

import {
  createTask,
  deleteTask,
  setTaskStatus,
  updateTask,
} from "@/actions/tasks";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { taskPriorities, taskStatuses } from "@/lib/schemas/work";
import { areaOptions, type Areas } from "@/lib/utils/areas";
import { formatDue, fromDue, isPast } from "@/lib/utils/dates";
import type { TaskRow } from "@/server/services/tasks";

import { ActionButton } from "./action-button";
import { ActionForm } from "./action-form";

const asOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));

/** The fields shared by adding and changing a task. */
function TaskFields({ task, areas }: { task?: TaskRow; areas?: Areas }) {
  const due = task && fromDue(task);
  return (
    <>
      <TextField
        label="TITLE"
        name="title"
        maxLength={200}
        defaultValue={task?.title}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="DUE_DATE"
          name="date"
          type="date"
          required={false}
          defaultValue={due?.date}
        />
        <TextField
          label="TIME (Dhaka, optional)"
          name="time"
          type="time"
          required={false}
          defaultValue={due?.time}
        />
        <SelectField
          label="PRIORITY"
          name="priority"
          options={asOptions(taskPriorities)}
          defaultValue={task?.priority ?? "NORMAL"}
        />
        {areas ? (
          <>
            <SelectField
              label="WORKSTREAM"
              name="workstreamId"
              options={areaOptions(areas.workstreams, task?.workstream)}
              defaultValue={task?.workstreamId ?? ""}
            />
            <SelectField
              label="PROJECT"
              name="projectId"
              options={areaOptions(areas.projects, task?.project)}
              defaultValue={task?.projectId ?? ""}
            />
          </>
        ) : null}
      </div>
    </>
  );
}

/** Adds a task to a chosen area, or to the area or the parent given. */
export function NewTask({
  areas,
  workstreamId,
  projectId,
  parentId,
}: {
  areas?: Areas;
  workstreamId?: string;
  projectId?: string;
  parentId?: string;
}) {
  return (
    <ActionForm
      action={createTask}
      values={{
        ...(workstreamId && { workstreamId }),
        ...(projectId && { projectId }),
        ...(parentId && { parentId }),
      }}
      submit={parentId ? "./add_sub_task" : "./add_task"}
      clear
    >
      <TaskFields areas={areas} />
    </ActionForm>
  );
}

const isOpen = (task: TaskRow) =>
  task.status !== "DONE" && task.status !== "CANCELLED";

/** One task, with everything that changes it behind "edit". */
export function TaskItem({
  task,
  areas,
  children,
}: {
  task: TaskRow;
  areas: Areas;
  /** Its sub-tasks. */
  children?: ReactNode;
}) {
  const open = isOpen(task);
  const late = open && isPast(task);
  const { id, parentId, workstream, project } = task;
  const deleteLabel = parentId
    ? "delete for good"
    : "delete for good, with sub-tasks";

  return (
    <li className="flex flex-col gap-2 border-line/40 pb-2 not-last:border-b">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p
            className={`text-body-md break-words ${open ? "" : "text-muted line-through"}`}
          >
            {task.title}
          </p>
          <p className="flex flex-wrap gap-x-4 font-mono text-label-sm text-muted">
            {task.dueAt ? (
              <span className={late ? "text-error" : "text-neuron"}>
                {late ? "OVERDUE " : ""}
                {formatDue(task)}
              </span>
            ) : null}
            <span>{task.status}</span>
            {task.priority === "NORMAL" ? null : (
              <span>{task.priority} PRIORITY</span>
            )}
            {workstream ? (
              <Link
                href={`/dashboard/workstreams/${workstream.slug}`}
                className="hover:text-signal"
              >
                {workstream.name}
              </Link>
            ) : null}
            {project ? (
              <Link
                href={`/dashboard/projects/${project.id}`}
                className="hover:text-signal"
              >
                {project.name}
              </Link>
            ) : null}
            {task.parent ? <span>in: {task.parent.title}</span> : null}
          </p>
        </div>
        <ActionButton
          action={setTaskStatus.bind(null, {
            id,
            status: open ? "DONE" : "TODO",
          })}
          label={`${open ? "done" : "reopen"}: ${task.title}`}
        >
          {open ? "done" : "reopen"}
        </ActionButton>
      </div>
      <details className="min-w-0">
        <summary className="w-fit cursor-pointer font-mono text-label-sm text-muted hover:text-signal">
          edit<span className="sr-only"> {task.title}</span>
        </summary>
        <div className="flex flex-col gap-6 border-l border-line py-4 pl-4">
          <ActionForm action={updateTask} values={{ id }} submit="./save_task">
            <TaskFields task={task} areas={parentId ? undefined : areas} />
          </ActionForm>
          <ActionForm
            action={setTaskStatus}
            values={{ id }}
            submit="./set_status"
          >
            <SelectField
              // Starts again from the new status after "done" or "reopen".
              key={task.status}
              label="STATUS"
              name="status"
              options={asOptions(taskStatuses)}
              defaultValue={task.status}
            />
          </ActionForm>
          {parentId ? null : <NewTask parentId={id} />}
          <div className="flex">
            <ActionButton
              action={deleteTask.bind(null, { id })}
              label={`${deleteLabel}: ${task.title}`}
            >
              {deleteLabel}
            </ActionButton>
          </div>
        </div>
      </details>
      {children}
    </li>
  );
}

export function TaskList({
  tasks,
  areas,
}: {
  tasks: (TaskRow & { children?: TaskRow[] })[];
  areas: Areas;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} areas={areas}>
          {task.children?.length ? (
            <div className="ml-4 border-l border-line pl-4">
              <TaskList tasks={task.children} areas={areas} />
            </div>
          ) : null}
        </TaskItem>
      ))}
    </ul>
  );
}
