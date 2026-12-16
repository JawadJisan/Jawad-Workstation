import { type ComponentProps, isValidElement } from "react";

import { CopyButton } from "@/components/shell/copy-button";

type CodeProps = {
  className?: string;
  children?: string;
  "data-title"?: string;
};

/** A fenced code block. The fence ```ts add.ts sets the language and the title. */
export function CodeWindow({ children }: ComponentProps<"pre">) {
  if (!isValidElement<CodeProps>(children)) return <pre>{children}</pre>;

  const code = children.props.children ?? "";
  const language = children.props.className?.replace("language-", "") ?? "text";
  const title = children.props["data-title"];

  return (
    <div className="min-w-0 overflow-hidden rounded-md border border-line bg-surface-lowest">
      <div className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-1 font-mono text-label-sm">
        <span className="truncate text-muted">
          {language}
          {title ? ` // ${title}` : null}
        </span>
        <CopyButton
          text={code}
          className="text-neuron transition-colors hover:text-signal"
        >
          copy_code
        </CopyButton>
      </div>
      <pre
        tabIndex={0}
        className="overflow-x-auto p-4 font-mono text-label-md leading-relaxed -outline-offset-2 md:p-6"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
