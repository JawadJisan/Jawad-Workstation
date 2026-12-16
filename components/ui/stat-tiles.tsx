import { type Tone, toneText } from "./layout";

type StatTilesProps = {
  stats: readonly { label: string; value: string; tone: Tone }[];
  className?: string;
};

/** Row of small framed facts. The caller sets the number of columns. */
export function StatTiles({ stats, className = "" }: StatTilesProps) {
  return (
    <dl className={`grid ${className}`}>
      {stats.map(({ label, value, tone }) => (
        <div
          key={label}
          className="flex min-w-0 flex-col gap-1 rounded-md border border-line/60 bg-surface-low p-4"
        >
          <dt className="truncate font-mono text-label-sm text-muted">
            {label}
          </dt>
          <dd
            className={`font-display text-title-lg break-words md:text-headline-md ${toneText[tone]}`}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
