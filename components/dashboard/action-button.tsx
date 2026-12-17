"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { openFresh } from "@/lib/utils/open-fresh";
import type { Result } from "@/lib/utils/result";

import { useStepUp } from "./step-up";
import { usePendingResult } from "./use-pending-result";

/** A button for one Server Action. Reloads the data, or opens another page. */
export function ActionButton({
  action,
  goTo,
  label,
  children,
}: {
  action: () => Promise<Result<null>>;
  goTo?: string;
  /** For screen readers, when the text alone doesn't say which row it is. */
  label?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const guard = useStepUp();
  const { pending, error, run } = usePendingResult();

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        aria-label={label}
        onClick={() =>
          run(
            () => guard(action),
            () => (goTo ? openFresh(goTo) : router.refresh()),
          )
        }
        className={buttonStyles("quiet", "xs")}
      >
        {children}
      </button>
      {error ? <FormMessage error={error} /> : null}
    </div>
  );
}
