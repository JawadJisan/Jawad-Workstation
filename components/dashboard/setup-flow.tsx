"use client";

import { useState } from "react";

import { buttonStyles } from "@/components/ui/button";
import { openFresh } from "@/lib/utils/open-fresh";

import { RegisterPasskey } from "./register-passkey";
import { BackupCodes, TotpSetup } from "./totp-setup";

const openDashboard = () => openFresh("/dashboard");

/** The first login: authenticator app, backup codes, second passkey. */
export function SetupFlow() {
  const [codes, setCodes] = useState<string[]>();
  const [saved, setSaved] = useState(false);

  if (!codes) return <TotpSetup onDone={(codes) => setCodes(codes ?? [])} />;
  if (!saved) {
    return (
      <div className="flex flex-col items-start gap-6">
        <BackupCodes codes={codes} />
        <button
          type="button"
          onClick={() => setSaved(true)}
          className={buttonStyles("primary", "md")}
        >
          ./i_saved_them
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-muted">
        Add a second passkey, for example on your phone. Then losing one device
        doesn&apos;t lock you out.
      </p>
      <RegisterPasskey onDone={openDashboard} />
      <button
        type="button"
        onClick={openDashboard}
        className={`self-start ${buttonStyles("quiet", "xs")}`}
      >
        later
      </button>
    </div>
  );
}
