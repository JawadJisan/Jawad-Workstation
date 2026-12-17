"use client";

import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { openFresh } from "@/lib/utils/open-fresh";
import { signInWithPasskey } from "@/lib/utils/passkey";

import { usePendingResult } from "./use-pending-result";

export function SignIn() {
  const { pending, error, run } = usePendingResult();
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(signInWithPasskey, () => openFresh("/dashboard"))}
        className={buttonStyles("primary", "lg")}
      >
        {pending ? "waiting for your device..." : "./authenticate_passkey"}
      </button>
      <noscript>Signing in needs JavaScript.</noscript>
      <FormMessage error={error} />
    </div>
  );
}
