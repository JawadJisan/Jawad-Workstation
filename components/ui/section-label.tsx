/** The "Index.page█ // jawad@neural_shell:~$ whoami" line above a title. */
export function SectionLabel({
  name,
  command,
}: {
  name: string;
  command?: string;
}) {
  return (
    <p className="flex flex-wrap items-center gap-2 font-mono text-label-md">
      <span className="text-neuron">
        {name}
        {/* Drawn, not typed: the block character is missing from the Latin font files. */}
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-2 bg-neuron align-middle"
        />
      </span>
      {command ? (
        <>
          <span aria-hidden="true" className="text-faint">
            {"//"}
          </span>
          <span className="text-muted">{command}</span>
        </>
      ) : null}
    </p>
  );
}
