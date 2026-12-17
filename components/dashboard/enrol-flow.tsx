"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";

import { enrol, recover } from "@/actions/auth";
import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import type { Result } from "@/lib/utils/result";

import { RegisterPasskey } from "./register-passkey";
import { usePendingResult } from "./use-pending-result";

/** First some codes, then a new passkey, then the login page. */
function CodesThenPasskey({
  submit,
  children,
}: {
  submit: (form: FormData) => Promise<Result<null>>;
  children: ReactNode;
}) {
  const [step, setStep] = useState<"codes" | "passkey" | "done">("codes");
  const { pending, error, run } = usePendingResult();

  if (step === "done") {
    return (
      <div className="flex flex-col items-start gap-4">
        <FormMessage ok="Your passkey is ready." />
        <Link href="/login" className={buttonStyles("primary", "md")}>
          ./sign_in
        </Link>
      </div>
    );
  }
  if (step === "passkey") {
    return <RegisterPasskey onDone={() => setStep("done")} />;
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(
          () => submit(form),
          () => setStep("passkey"),
        );
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className={buttonStyles("primary", "md")}
        >
          ./continue
        </button>
        <FormMessage error={error} />
      </div>
    </form>
  );
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export function EnrolFlow() {
  return (
    <CodesThenPasskey submit={(form) => enrol({ code: text(form, "code") })}>
      <TextField label="ENROLMENT_CODE" name="code" autoComplete="off" />
    </CodesThenPasskey>
  );
}

export function RecoveryFlow() {
  return (
    <CodesThenPasskey
      submit={(form) =>
        recover({
          backupCode: text(form, "backupCode"),
          totp: text(form, "totp"),
        })
      }
    >
      <TextField label="BACKUP_CODE" name="backupCode" autoComplete="off" />
      <TextField
        label="TOTP_CODE"
        name="totp"
        inputMode="numeric"
        autoComplete="one-time-code"
      />
    </CodesThenPasskey>
  );
}
