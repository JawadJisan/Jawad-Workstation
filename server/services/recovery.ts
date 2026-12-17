import "server-only";

import { fail, type Result } from "@/lib/utils/result";
import {
  claimBackupCode,
  claimEnrolmentCode,
  createEnrolmentCode,
  deleteSessions,
  type EnrolmentPurpose,
  findOwner,
  hasUnusedBackupCode,
  isEnrolmentCodeUsable,
} from "@/server/db/auth";

import type { Visitor } from "./actor";
import { alertOwner } from "./alerts";
import { takeAttempt } from "./attempts";
import { record } from "./audit";
import { hashCode, randomCode } from "./crypto";
import { consumeTotpCode } from "./step-up";

const HOUR = 60 * 60;
/** Also the lifetime of the cookie that carries the code. */
export const ENROLMENT_SECONDS = 15 * 60;

const LIMITS = [
  { max: 5, seconds: HOUR },
  // Otherwise changing the IP address would give endless tries.
  { max: 20, seconds: HOUR, everyone: true },
];

/** The owner, if this code may register a passkey now. */
export async function findEnrolment(
  code: string | undefined,
): Promise<{ id: string; name: string } | null> {
  if (!code || !(await isEnrolmentCodeUsable(hashCode(code)))) return null;
  return findOwner();
}

/** Uses up the code once its passkey is verified. All sessions end. */
export function finishEnrolment(
  code: string,
): Promise<EnrolmentPurpose | null> {
  return claimEnrolmentCode(hashCode(code));
}

/**
 * Gets the owner back in without a passkey: a backup code and a TOTP code
 * together give a code that may register one new passkey. The TOTP code is only
 * checked after the backup code, so it can't be guessed on its own. The answer
 * never says which of the two was wrong.
 */
export async function recover(
  input: { backupCode: string; totp: string },
  visitor: Visitor,
): Promise<Result<{ enrolmentCode: string }>> {
  const actor = { kind: "visitor" } as const;
  if (!(await takeAttempt("recovery", visitor.ipHash, LIMITS))) {
    return fail("RATE_LIMITED", "Too many tries. Wait an hour.");
  }

  const codeHash = hashCode(input.backupCode);
  const correct =
    (await hasUnusedBackupCode(codeHash)) &&
    (await consumeTotpCode(input.totp)) &&
    (await claimBackupCode(codeHash));
  if (!correct) {
    await record({ actor, visitor, action: "recovery", outcome: "FAILURE" });
    return fail("VALIDATION", "One of the codes is wrong or already used.");
  }

  const enrolmentCode = randomCode();
  await createEnrolmentCode({
    codeHash: hashCode(enrolmentCode),
    purpose: "RECOVERY",
    expiresAt: new Date(Date.now() + ENROLMENT_SECONDS * 1000),
  });
  await deleteSessions({});
  await record({ actor, visitor, action: "recovery", outcome: "SUCCESS" });
  await alertOwner(
    "Account recovery was used",
    "A backup code and a TOTP code were used to recover the account. All sessions were ended.",
  );
  return { ok: true, data: { enrolmentCode } };
}
