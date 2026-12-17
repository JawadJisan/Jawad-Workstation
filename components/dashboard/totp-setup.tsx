"use client";

import { useState } from "react";
import { encode } from "uqr";

import { confirmTotp, startTotp } from "@/actions/auth";
import { CopyButton } from "@/components/shell/copy-button";
import { buttonStyles } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import type { Result } from "@/lib/utils/result";

import { usePendingResult } from "./use-pending-result";

type Started = { secret: string; uri: string };

function QrCode({ text }: { text: string }) {
  const { data, size } = encode(text, { border: 2 });
  const path = data
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");
  return (
    <svg
      role="img"
      aria-label="QR code for your authenticator app"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="size-48 rounded-sm bg-text"
    >
      <path d={path} className="fill-surface-lowest" />
    </svg>
  );
}

/** Shown once. Nobody can read the codes again later. */
export function BackupCodes({ codes }: { codes: readonly string[] }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-body-md text-muted">
        Write these 10 codes down and keep them offline. Each works once, and
        they are shown only now.
      </p>
      <ul className="grid gap-x-8 gap-y-1 font-mono text-label-md sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <CopyButton
        text={codes.join("\n")}
        className={buttonStyles("quiet", "xs")}
      >
        copy all
      </CopyButton>
    </div>
  );
}

/** Links an authenticator app. `guard` asks for a step-up when needed. */
export function TotpSetup({
  guard = (task) => task(),
  onDone,
}: {
  guard?: (task: () => Promise<Result<Started>>) => Promise<Result<Started>>;
  onDone: (backupCodes: string[] | null) => void;
}) {
  const [started, setStarted] = useState<Started>();
  const [code, setCode] = useState("");
  const { pending, error, run } = usePendingResult();

  if (!started) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => guard(() => startTotp()), setStarted)}
          className={buttonStyles("primary", "md")}
        >
          ./link_authenticator
        </button>
        <FormMessage error={error} />
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () => confirmTotp({ code }),
          ({ backupCodes }) => {
            setStarted(undefined);
            setCode("");
            onDone(backupCodes);
          },
        );
      }}
    >
      <p className="text-body-md text-muted">
        Scan this with your authenticator app, or type the key in by hand.
      </p>
      <QrCode text={started.uri} />
      <p className="font-mono text-label-md break-all" data-testid="totp-key">
        {started.secret}
      </p>
      <TextField
        label="TOTP_CODE"
        inputMode="numeric"
        autoComplete="one-time-code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className={buttonStyles("primary", "md")}
        >
          ./confirm
        </button>
        <FormMessage error={error} />
      </div>
    </form>
  );
}
