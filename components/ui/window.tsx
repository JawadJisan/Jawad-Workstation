import type { ReactNode } from "react";

type WindowProps = {
  title: string;
  status?: ReactNode;
  /** Show the three window dots instead of one status dot. */
  dots?: boolean;
  /** Green title without a dot, used for documents and data. */
  plain?: boolean;
  /** Green border. */
  accent?: boolean;
  /** Bar with buttons below the content. */
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Framed pane with a title bar, used for the terminal, forms and data panels. */
export function Window({
  title,
  status,
  dots = false,
  plain = false,
  accent = false,
  footer,
  className = "",
  children,
}: WindowProps) {
  return (
    <div
      className={`flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-lowest/95 ${
        accent ? "border-signal/50" : "border-line"
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {plain ? null : (
            <span aria-hidden="true" className="flex shrink-0 gap-2">
              {dots ? (
                <>
                  <span className="size-2.5 rounded-full bg-error" />
                  <span className="size-2.5 rounded-full bg-warn" />
                </>
              ) : null}
              <span className="size-2.5 rounded-full bg-signal" />
            </span>
          )}
          <span
            className={`truncate font-mono text-label-md ${plain ? "text-signal" : "text-muted"}`}
          >
            {title}
          </span>
        </div>
        {status ? (
          <span className="shrink-0 font-mono text-label-sm text-neuron">
            {status}
          </span>
        ) : null}
      </div>
      {children}
      {footer ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-4 py-4 md:px-6">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
