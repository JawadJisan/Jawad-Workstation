"use client";

import { createProject, updateProject } from "@/actions/projects";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { projectStatuses, projectTypes } from "@/lib/schemas/work";
import { openFresh } from "@/lib/utils/open-fresh";

import { ActionForm } from "./action-form";

type ProjectFormProps = {
  /** Without a project, a new one is made. */
  project?: {
    id: string;
    name: string;
    type: string;
    status: string;
    summary: string;
    role: string | null;
    stack: string[];
    tags: string[];
    staleAfterDays: number;
  };
};

const asOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));

export function ProjectForm({ project }: ProjectFormProps) {
  const fields = (
    <>
      <TextField
        label="NAME"
        name="name"
        maxLength={80}
        defaultValue={project?.name}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          label="TYPE"
          name="type"
          options={asOptions(projectTypes)}
          defaultValue={project?.type}
        />
        <SelectField
          label="STATUS"
          name="status"
          options={asOptions(projectStatuses)}
          defaultValue={project?.status ?? "ACTIVE"}
        />
        <TextField
          label="STALE_AFTER (days)"
          name="staleAfterDays"
          type="number"
          min={1}
          max={365}
          defaultValue={project?.staleAfterDays ?? 30}
        />
      </div>
      <TextAreaField
        label="SUMMARY (needed before it can be public)"
        name="summary"
        rows={3}
        maxLength={500}
        defaultValue={project?.summary}
      />
      <TextField
        label="MY_ROLE"
        name="role"
        required={false}
        maxLength={120}
        defaultValue={project?.role ?? ""}
      />
      <TextField
        label="STACK (separated by commas)"
        name="stack"
        required={false}
        maxLength={1000}
        defaultValue={project?.stack.join(", ")}
      />
      <TextField
        label="TAGS (separated by commas, only for you)"
        name="tags"
        required={false}
        maxLength={1000}
        defaultValue={project?.tags.join(", ")}
      />
    </>
  );

  return project ? (
    <ActionForm
      action={updateProject}
      values={{ id: project.id }}
      submit="./save_project"
    >
      {fields}
    </ActionForm>
  ) : (
    <ActionForm
      action={createProject}
      submit="./create_project"
      // A full load, so going back can't create the same project twice.
      onSaved={({ id }) => openFresh(`/dashboard/projects/${id}`)}
    >
      {fields}
    </ActionForm>
  );
}
