import { type ComponentProps, useId } from "react";

/** A drop-down with its label. */
export function SelectField({
  label,
  options,
  ...select
}: {
  label: string;
  options: readonly { value: string; label: string }[];
} & ComponentProps<"select">) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="font-mono text-label-sm text-muted">
        {label}
      </label>
      <select
        id={id}
        className="w-full rounded-sm border border-line bg-surface px-4 py-2 font-mono text-label-md text-text focus:border-signal"
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
