"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { rotateBackupCodes } from "@/actions/auth";
import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";

import { RegisterPasskey } from "./register-passkey";
import { useStepUp } from "./step-up";
import { BackupCodes, TotpSetup } from "./totp-setup";
import { usePendingResult } from "./use-pending-result";

export function AddPasskey() {
  const router = useRouter();
  return (
    <RegisterPasskey guard={useStepUp()} onDone={() => router.refresh()} />
  );
}

export function ReplaceTotp() {
  const router = useRouter();
  const guard = useStepUp();
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <TotpSetup
        guard={guard}
        onDone={() => {
          setDone(true);
          router.refresh();
        }}
      />
      {done ? <FormMessage ok="The new authenticator is active." /> : null}
    </div>
  );
}

export function RotateBackupCodes() {
  const guard = useStepUp();
  const [codes, setCodes] = useState<string[]>();
  const { pending, error, run } = usePendingResult();

  if (codes) return <BackupCodes codes={codes} />;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(
            () => guard(() => rotateBackupCodes()),
            ({ backupCodes }) => setCodes(backupCodes),
          )
        }
        className={buttonStyles("outline", "md")}
      >
        ./rotate_backup_codes
      </button>
      <FormMessage error={error} />
    </div>
  );
}
