"use client";

import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useRef,
  useState,
} from "react";

import { verifyStepUp } from "@/actions/auth";
import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { fail, type Result } from "@/lib/utils/result";

import { usePendingResult } from "./use-pending-result";

type Guard = <Data>(task: () => Promise<Result<Data>>) => Promise<Result<Data>>;

const StepUpContext = createContext<Guard | null>(null);

/** Wraps a risky action: asks for a code if the server wants one, then retries. */
export function useStepUp(): Guard {
  const guard = use(StepUpContext);
  if (!guard) throw new Error("useStepUp needs a StepUpProvider above it.");
  return guard;
}

export function StepUpProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const finish = useRef<(passed: boolean) => void>(undefined);
  const [code, setCode] = useState("");
  const { pending, error, run } = usePendingResult();

  const guard = useCallback<Guard>(async (task) => {
    const first = await task();
    if (first.ok || first.error.code !== "STEP_UP_REQUIRED") return first;

    setCode("");
    dialog.current?.showModal();
    const passed = await new Promise<boolean>((resolve) => {
      finish.current = resolve;
    });
    return passed ? task() : fail("STEP_UP_REQUIRED", "Cancelled.");
  }, []);

  return (
    <StepUpContext value={guard}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="step-up-title"
        // Also runs for the Escape key. After a correct code it changes nothing,
        // because a promise settles only once.
        onClose={() => finish.current?.(false)}
        className="m-auto w-full max-w-md rounded-md border border-signal/50 bg-surface-lowest p-6 text-text backdrop:bg-base/80"
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => verifyStepUp({ code }),
              () => {
                finish.current?.(true);
                dialog.current?.close();
              },
            );
          }}
        >
          <h2 id="step-up-title" className="font-display text-title-lg">
            Confirm it&apos;s you
          </h2>
          <p className="text-body-md text-muted">
            Enter the 6 digits from your authenticator app, or a backup code.
          </p>
          <TextField
            label="CODE"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <FormMessage error={error} />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className={buttonStyles("quiet", "md")}
            >
              cancel
            </button>
            <button
              type="submit"
              disabled={pending}
              className={buttonStyles("primary", "md")}
            >
              ./verify
            </button>
          </div>
        </form>
      </dialog>
    </StepUpContext>
  );
}
