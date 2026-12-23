type ChoiceChipsProps = {
  name: string;
  /** Id of the element that names the group. */
  labelledBy: string;
  options: readonly { value: string; label: string }[];
  size?: "sm" | "md";
  /** The value that starts selected, if not the first one. */
  defaultValue?: string;
};

/** Radio buttons drawn as chips. */
export function ChoiceChips({
  name,
  labelledBy,
  options,
  size = "sm",
  defaultValue = options[0]?.value,
}: ChoiceChipsProps) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="flex flex-wrap gap-1"
    >
      {options.map(({ value, label }) => (
        <label key={value} className="relative cursor-pointer">
          <input
            type="radio"
            name={name}
            value={value}
            defaultChecked={value === defaultValue}
            className="peer absolute inset-0 cursor-pointer appearance-none rounded-md"
          />
          <span
            className={`block rounded-md border border-line bg-surface text-muted transition-colors peer-checked:border-signal peer-checked:bg-signal peer-checked:text-on-signal ${
              size === "md"
                ? "px-4 py-2 text-body-md"
                : "px-3 py-1 text-label-md"
            }`}
          >
            {label}
          </span>
        </label>
      ))}
    </div>
  );
}
