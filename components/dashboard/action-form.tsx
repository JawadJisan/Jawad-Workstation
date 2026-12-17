"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";

import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import type { Result } from "@/lib/utils/result";

import { useStepUp } from "./step-up";
import { usePendingResult } from "./use-pending-result";

type ActionFormProps<Data> = {
  /** Gets the named fields plus `values`. Its Zod schema checks them. */
  action: (input: never) => Promise<Result<Data>>;
  /** Sent along with the fields, for example the id of the row. */
  values?: Record<string, unknown>;
  submit: string;
  /** Empty the fields afterwards, to add the next one. */
  clear?: boolean;
  onSaved?: (data: Data) => void;
  children: ReactNode;
};

/** A form for one Server Action. Reloads the data of the page when it worked. */
export function ActionForm<Data>({
  action,
  values,
  submit,
  clear = false,
  onSaved,
  children,
}: ActionFormProps<Data>) {
  const router = useRouter();
  const guard = useStepUp();
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = usePendingResult();

  return (
    <form
      ref={form}
      className="flex flex-col gap-4"
      onChange={() => setSaved(false)}
      onSubmit={(event) => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        run(
          () => guard(() => action({ ...fields, ...values } as never)),
          (data) => {
            if (clear) form.current?.reset();
            setSaved(true);
            onSaved?.(data);
            router.refresh();
          },
        );
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className={buttonStyles("outline", "md")}
        >
          {submit}
        </button>
        <FormMessage error={error} ok={saved ? "Saved." : undefined} />
      </div>
    </form>
  );
}
