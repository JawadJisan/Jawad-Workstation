"use client";

import { useState } from "react";

import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { registerPasskey } from "@/lib/utils/passkey";
import type { Result } from "@/lib/utils/result";

import { usePendingResult } from "./use-pending-result";

const direct = (task: () => Promise<Result<null>>) => task();

/** Names and creates a passkey on this device. */
export function RegisterPasskey({
  guard = direct,
  onDone,
}: {
  /** `useStepUp()` when the owner is already signed in. */
  guard?: typeof direct;
  onDone: () => void;
}) {
  const [name, setName] = useState("");
  const { pending, error, run } = usePendingResult();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => guard(() => registerPasskey(name)),
          () => {
            setName("");
            onDone();
          },
        );
      }}
    >
      <TextField
        label="PASSKEY_NAME"
        maxLength={60}
        placeholder="laptop"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className={buttonStyles("primary", "md")}
        >
          ./create_passkey
        </button>
        <FormMessage error={error} />
      </div>
    </form>
  );
}
