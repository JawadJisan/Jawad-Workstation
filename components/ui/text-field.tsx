import { type ComponentProps, useId } from "react";

/** A one-line input with its label. */
export function TextField({
  label,
  ...input
}: { label: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-mono text-label-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        required
        className="w-full rounded-sm border border-line bg-surface px-4 py-2 font-mono text-label-md text-text placeholder:text-faint focus:border-signal"
        {...input}
      />
    </div>
  );
}
