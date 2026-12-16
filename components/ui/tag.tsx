import type { ReactNode } from "react";

const tones = {
  solid: "border-signal bg-signal text-on-signal",
  signal: "border-line bg-surface text-signal",
  neuron: "border-line bg-surface text-neuron",
  text: "border-line bg-surface text-text",
} as const;

type TagProps = { tone?: keyof typeof tones; children: ReactNode };

export function Tag({ tone = "text", children }: TagProps) {
  return (
    <span
      className={`inline-block rounded-sm border px-2 py-1 font-mono text-label-sm ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
