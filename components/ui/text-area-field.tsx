import { type ComponentProps, useId } from "react";

/** A text of several lines with its label. */
export function TextAreaField({
  label,
  ...textarea
}: { label: string } & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-mono text-label-sm text-muted">
        {label}
      </label>
      <textarea
        id={id}
        className="w-full rounded-sm border border-line bg-surface px-4 py-2 text-body-md text-text placeholder:text-faint focus:border-signal"
        {...textarea}
      />
    </div>
  );
}
