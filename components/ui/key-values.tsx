import type { ReactNode } from "react";

import { type Tone, toneText } from "./layout";

export type KeyValue = { label: string; value: ReactNode; tone?: Tone };

type KeyValuesProps = {
  rows: readonly KeyValue[];
  size?: "md" | "sm";
  /** Lines between the rows. */
  divided?: boolean;
};

/** "LABEL ........ value" rows used inside windows. */
export function KeyValues({ rows, size = "sm", divided }: KeyValuesProps) {
  return (
    <dl
      className={`flex flex-col font-mono ${
        size === "md" ? "gap-2 text-label-md" : "gap-1 text-label-sm"
      }`}
    >
      {rows.map(({ label, value, tone = "text" }) => (
        <div
          key={label}
          className={`flex items-start justify-between gap-4 ${
            divided ? "border-line/40 pb-1 not-last:border-b" : ""
          }`}
        >
          <dt className="shrink-0 text-muted">{label}</dt>
          <dd className={`min-w-0 text-right break-words ${toneText[tone]}`}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
