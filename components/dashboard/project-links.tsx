import { addLink, removeLink } from "@/actions/projects";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { linkKinds } from "@/lib/schemas/work";

import { ActionButton } from "./action-button";
import { ActionForm } from "./action-form";
import { Empty } from "./panel";

type ProjectLink = {
  id: string;
  kind: string;
  url: string;
  label: string | null;
};

/** The addresses of a project, and a form for the next one. */
export function ProjectLinks({
  projectId,
  links,
}: {
  projectId: string;
  links: ProjectLink[];
}) {
  return (
    <>
      <p className="text-body-md text-muted">
        Visitors see these links as soon as the project is public.
      </p>
      {links.length ? (
        <ul className="flex flex-col gap-2">
          {links.map(({ id, kind, url, label }) => (
            <li
              key={id}
              className="flex items-start justify-between gap-4 border-line/40 pb-2 not-last:border-b"
            >
              <div className="min-w-0">
                <a
                  href={url}
                  className="text-body-md break-all hover:text-signal"
                >
                  {label ?? url.replace(/^https:\/\//, "")}
                </a>
                <p className="font-mono text-label-sm text-muted">{kind}</p>
              </div>
              <ActionButton
                action={removeLink.bind(null, { id })}
                label={`remove link: ${label ?? url}`}
              >
                remove
              </ActionButton>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No links yet.</Empty>
      )}
      <ActionForm
        action={addLink}
        values={{ id: projectId }}
        submit="./add_link"
        clear
      >
        <SelectField
          label="KIND"
          name="kind"
          options={linkKinds.map((value) => ({ value, label: value }))}
        />
        <TextField
          label="ADDRESS"
          name="url"
          type="url"
          maxLength={500}
          placeholder="https://"
        />
        <TextField
          label="LABEL (optional)"
          name="label"
          required={false}
          maxLength={60}
        />
      </ActionForm>
    </>
  );
}
