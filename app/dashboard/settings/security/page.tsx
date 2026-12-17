import type { Metadata } from "next";
import type { ReactNode } from "react";

import {
  removePasskey,
  revokeSession,
  signOutEverywhere,
} from "@/actions/auth";
import { ActionButton } from "@/components/dashboard/action-button";
import {
  AddPasskey,
  ReplaceTotp,
  RotateBackupCodes,
} from "@/components/dashboard/security-forms";
import { KeyValues } from "@/components/ui/key-values";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { formatTime } from "@/lib/utils/format";
import { requireOwner } from "@/server/auth/owner";
import { countRecentFailures, listAudit } from "@/server/services/audit";
import { getSecurityOverview } from "@/server/services/auth";

export const metadata: Metadata = { title: "Security" };
export const instant = false;

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface-lowest/95 p-4 md:p-6">
      <h2 className="font-mono text-label-md text-signal">{title}</h2>
      {children}
    </section>
  );
}

function Row({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <li className="flex items-start justify-between gap-4 border-line/40 pb-2 not-last:border-b">
      <div className="min-w-0">
        <p className="text-body-md break-words">{title}</p>
        <p className="font-mono text-label-sm text-muted">{detail}</p>
      </div>
      {children}
    </li>
  );
}

export default async function SecurityPage() {
  const owner = await requireOwner();
  const [{ passkeys, sessions, unusedBackupCodes }, audit, failures] =
    await Promise.all([
      getSecurityOverview(owner),
      listAudit(owner),
      countRecentFailures(owner),
    ]);

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={
            <SectionLabel name="Security.fido2" command="keys --audit" />
          }
          title="Security"
          text="Risky changes ask for a code from your authenticator app. It then stays unlocked for 10 minutes."
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="PASSKEYS">
          <ul className="flex flex-col gap-2">
            {passkeys.map(({ id, name, createdAt, lastUsedAt }) => (
              <Row
                key={id}
                title={name}
                detail={`Added ${formatTime(createdAt)} · Last used ${formatTime(lastUsedAt)}`}
              >
                <ActionButton
                  action={removePasskey.bind(null, { id })}
                  label={`Remove passkey ${name}`}
                >
                  remove
                </ActionButton>
              </Row>
            ))}
          </ul>
          <AddPasskey />
        </Panel>

        <Panel title="SESSIONS">
          <ul className="flex flex-col gap-2">
            {sessions.map(({ id, userAgent, lastSeenAt, current }) => (
              <Row
                key={id}
                title={userAgent}
                detail={
                  current ? "This session" : `Seen ${formatTime(lastSeenAt)}`
                }
              >
                {current ? null : (
                  <ActionButton
                    action={revokeSession.bind(null, { id })}
                    label={`End the session seen ${formatTime(lastSeenAt)}`}
                  >
                    end
                  </ActionButton>
                )}
              </Row>
            ))}
          </ul>
          <ActionButton action={signOutEverywhere} goTo="/login">
            sign out everywhere
          </ActionButton>
        </Panel>

        <Panel title="BACKUP_CODES">
          <KeyValues
            rows={[
              { label: "UNUSED", value: `${unusedBackupCodes} / 10` },
              { label: "FAILURES_30D", value: failures },
            ]}
          />
          <RotateBackupCodes />
        </Panel>

        <Panel title="AUTHENTICATOR_APP">
          <p className="text-body-md text-muted">
            Replace it when you get a new phone. The old one works until the new
            one is confirmed.
          </p>
          <ReplaceTotp />
        </Panel>
      </div>

      <Panel title="AUDIT_LOG // LAST 50">
        <ul className="flex flex-col gap-1 font-mono text-label-sm">
          {audit.map(({ id, createdAt, actor, action, outcome }) => (
            <li key={id} className="flex flex-wrap gap-x-4">
              <span className="text-muted">{formatTime(createdAt)}</span>
              <span>{actor}</span>
              <span className="text-neuron">{action}</span>
              <span
                className={outcome === "SUCCESS" ? "text-signal" : "text-error"}
              >
                {outcome}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
