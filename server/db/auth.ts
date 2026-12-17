import "server-only";

import { db } from "./client";
import type { EnrolmentPurpose, Passkey, Totp } from "./generated/client";

export type { EnrolmentPurpose, Passkey, Totp };

// --- Owner and sessions ----------------------------------------------------

export function findOwner(): Promise<{ id: string; name: string } | null> {
  return db().user.findFirst({ select: { id: true, name: true } });
}

export async function createSessionState(sessionId: string): Promise<void> {
  await db().sessionState.create({ data: { sessionId } });
}

export function findSessionState(sessionId: string) {
  return db().sessionState.findUnique({ where: { sessionId } });
}

export async function touchSession(sessionId: string): Promise<void> {
  await db().sessionState.updateMany({
    where: { sessionId },
    data: { lastSeenAt: new Date() },
  });
}

export async function setStepUp(sessionId: string, until: Date): Promise<void> {
  await db().sessionState.updateMany({
    where: { sessionId },
    data: { stepUpUntil: until },
  });
}

export function listSessions(userId: string) {
  return db().session.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    select: {
      id: true,
      userAgent: true,
      createdAt: true,
      state: { select: { lastSeenAt: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Their state goes with them. Returns how many there were. */
export async function deleteSessions(where: {
  id?: string;
  userId?: string;
}): Promise<number> {
  return (await db().session.deleteMany({ where })).count;
}

// --- Passkeys ---------------------------------------------------------------

export function listPasskeys(userId: string): Promise<Passkey[]> {
  return db().passkey.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });
}

export async function markPasskeyUsed(credentialID: string): Promise<void> {
  await db().passkey.updateMany({
    where: { credentialID },
    data: { lastUsedAt: new Date() },
  });
}

/** Never removes the last one, also when two requests come at once. */
export function deletePasskey(
  userId: string,
  id: string,
): Promise<"deleted" | "last" | "missing"> {
  return db().$transaction(async (tx) => {
    // The second request waits here until the first one is finished.
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    const passkeys = await tx.passkey.findMany({
      where: { userId },
      select: { id: true },
    });
    if (!passkeys.some((passkey) => passkey.id === id)) return "missing";
    if (passkeys.length === 1) return "last";
    await tx.passkey.delete({ where: { id } });
    return "deleted";
  });
}

// --- TOTP and backup codes --------------------------------------------------

export function findTotp(confirmed: boolean): Promise<Totp | null> {
  return db().totp.findFirst({
    where: { confirmedAt: confirmed ? { not: null } : null },
    orderBy: { createdAt: "desc" },
  });
}

/** Replaces an earlier setup that was never finished. */
export async function savePendingTotp(
  id: string,
  encryptedSecret: string,
): Promise<void> {
  await db().$transaction([
    db().totp.deleteMany({ where: { confirmedAt: null } }),
    db().totp.create({ data: { id, encryptedSecret } }),
  ]);
}

/** Makes a pending TOTP the only one. False if it is no longer pending. */
export function confirmPendingTotp(id: string, step: number): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const { count } = await tx.totp.updateMany({
      where: { id, confirmedAt: null },
      data: { confirmedAt: new Date(), lastUsedStep: step },
    });
    if (count === 0) return false;
    await tx.totp.deleteMany({ where: { id: { not: id } } });
    return true;
  });
}

/** Uses up a step. False if this or a later one was used before. */
export async function claimTotpStep(
  id: string,
  step: number,
): Promise<boolean> {
  const { count } = await db().totp.updateMany({
    where: { id, lastUsedStep: { lt: step } },
    data: { lastUsedStep: step },
  });
  return count === 1;
}

export async function replaceBackupCodes(codeHashes: string[]): Promise<void> {
  await db().$transaction([
    db().backupCode.deleteMany(),
    db().backupCode.createMany({
      data: codeHashes.map((codeHash) => ({ codeHash })),
    }),
  ]);
}

export function countUnusedBackupCodes(): Promise<number> {
  return db().backupCode.count({ where: { usedAt: null } });
}

export async function hasUnusedBackupCode(codeHash: string): Promise<boolean> {
  return (
    (await db().backupCode.count({ where: { codeHash, usedAt: null } })) === 1
  );
}

export async function claimBackupCode(codeHash: string): Promise<boolean> {
  const { count } = await db().backupCode.updateMany({
    where: { codeHash, usedAt: null },
    data: { usedAt: new Date() },
  });
  return count === 1;
}

// --- Enrolment codes --------------------------------------------------------

export async function createEnrolmentCode(data: {
  codeHash: string;
  purpose: EnrolmentPurpose;
  expiresAt: Date;
}): Promise<void> {
  await db().enrolmentCode.create({ data });
}

const usable = (codeHash: string) => ({
  codeHash,
  usedAt: null,
  expiresAt: { gt: new Date() },
});

export async function isEnrolmentCodeUsable(
  codeHash: string,
): Promise<boolean> {
  return (await db().enrolmentCode.count({ where: usable(codeHash) })) === 1;
}

/**
 * Uses up a code and ends every session. A FIRST code starts from scratch, so
 * it also forgets TOTP and the backup codes. Null if the code isn't usable.
 */
export function claimEnrolmentCode(
  codeHash: string,
): Promise<EnrolmentPurpose | null> {
  return db().$transaction(async (tx) => {
    const [code] = await tx.enrolmentCode.updateManyAndReturn({
      where: usable(codeHash),
      data: { usedAt: new Date() },
    });
    if (!code) return null;
    await tx.session.deleteMany();
    if (code.purpose === "FIRST") {
      await tx.totp.deleteMany();
      await tx.backupCode.deleteMany();
    }
    return code.purpose;
  });
}

// --- Attempts ----------------------------------------------------------------

export function countAttempts(
  kind: string,
  since: Date,
  source?: string,
): Promise<number> {
  return db().authAttempt.count({
    where: { kind, source, createdAt: { gte: since } },
  });
}

export async function createAttempt(
  kind: string,
  source: string,
): Promise<void> {
  await db().authAttempt.create({ data: { kind, source } });
}

export async function deleteAttempts(
  kind: string,
  source: string,
): Promise<void> {
  await db().authAttempt.deleteMany({ where: { kind, source } });
}

// --- Upkeep --------------------------------------------------------------------

/** Deletes what expired or was left unfinished before a date. */
export async function deleteStaleAuthRows(before: Date): Promise<number> {
  const results = await db().$transaction([
    db().session.deleteMany({ where: { expiresAt: { lt: before } } }),
    db().verification.deleteMany({ where: { expiresAt: { lt: before } } }),
    db().enrolmentCode.deleteMany({ where: { expiresAt: { lt: before } } }),
    db().authAttempt.deleteMany({ where: { createdAt: { lt: before } } }),
    db().totp.deleteMany({
      where: { confirmedAt: null, createdAt: { lt: before } },
    }),
  ]);
  return results.reduce((sum, { count }) => sum + count, 0);
}
