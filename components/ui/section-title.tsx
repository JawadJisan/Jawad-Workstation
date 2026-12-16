import { SectionLabel } from "./section-label";

type SectionTitleProps = { label: string; title: string; highlight?: boolean };

export function SectionTitle({ label, title, highlight }: SectionTitleProps) {
  return (
    <div className="flex flex-col gap-1">
      <SectionLabel name={label} />
      <h2
        className={`font-display text-headline-lg-mobile lg:text-headline-lg ${highlight ? "text-signal" : ""}`}
      >
        {title}
      </h2>
    </div>
  );
}
