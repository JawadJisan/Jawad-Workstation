import "server-only";

import { fail, type Result } from "@/lib/utils/result";
import {
  countUnusedBackupCodes,
  createSessionState,
  deletePasskey,
  deleteSessions,
  deleteStaleAuthRows,
  findSessionState,
  findTotp,
  listPasskeys,
  listSessions,
  markPasskeyUsed,
  touchSession,
} from "@/server/db/auth";
import { takeToken } from "@/server/integrations/rate-limit";

import { type Actor, allow, type OwnerActor, type Visitor } from "./actor";
import { alertOwner } from "./alerts";
import { record } from "./audit";

const MINUTE = 60 * 1000;
const MAX_IDLE = 12 * 60 * MINUTE;
const TOUCH_EVERY = 5 * MINUTE;
const KEEP_STALE = 2 * 24 * 60 * MINUTE;

/** Called by Better Auth right after it created a session. */
export const openSession = createSessionState;

/**
 * Turns a valid session into the owner. A session that was idle too long, or
 * that we have no state for, is deleted and counts as signed out.
 */
export async function loadOwner(session: {
  id: string;
  userId: string;
}): Promise<OwnerActor | null> {
  const [state, totp] = await Promise.all([
    findSessionState(session.id),
    findTotp(true),
  ]);
  const now = Date.now();
  const idle = state ? now - state.lastSeenAt.getTime() : Infinity;
  if (!state || idle > MAX_IDLE) {
    await deleteSessions({ id: session.id });
    return null;
  }
  if (idle > TOUCH_EVERY) await touchSession(session.id);

  return {
    kind: "owner",
    userId: session.userId,
    sessionId: session.id,
    steppedUp: (state.stepUpUntil?.getTime() ?? 0) > now,
    totpReady: totp !== null,
  };
}

/** Sign-in stays open while Redis is down: a passkey can't be guessed. */
export async function checkSignInLimit(visitor: Visitor): Promise<boolean> {
  const bucket = { name: "auth", burst: 20, refillSeconds: 15 };
  return (await takeToken(bucket, visitor.ipHash)) !== false;
}

export async function recordSignIn(credentialID: string, visitor: Visitor) {
  await markPasskeyUsed(credentialID);
  await record({
    actor: { kind: "visitor" },
    visitor,
    action: "sign-in",
    outcome: "SUCCESS",
  });
}

export async function recordFailedSignIn(visitor: Visitor) {
  await record({
    actor: { kind: "visitor" },
    visitor,
    action: "sign-in",
    outcome: "FAILURE",
  });
}

export async function recordNewPasskey(actor: Actor, visitor: Visitor) {
  await record({ actor, visitor, action: "passkey.add", outcome: "SUCCESS" });
  await alertOwner(
    "New passkey",
    "A passkey was added to your account. It can sign in to the dashboard.",
  );
}

export async function removePasskey(
  actor: Actor,
  id: string,
): Promise<Result<null>> {
  allow(actor, "owner");
  const result = await deletePasskey(actor.userId, id);
  if (result === "missing") return fail("NOT_FOUND", "No such passkey.");
  if (result === "last") {
    return fail("CONFLICT", "This is your only passkey. Add another first.");
  }
  return { ok: true, data: null };
}

export async function revokeSession(
  actor: Actor,
  id: string,
): Promise<Result<null>> {
  allow(actor, "owner");
  const count = await deleteSessions({ id, userId: actor.userId });
  return count === 1
    ? { ok: true, data: null }
    : fail("NOT_FOUND", "That session has already ended.");
}

export async function signOutEverywhere(actor: Actor): Promise<Result<null>> {
  allow(actor, "owner");
  await deleteSessions({ userId: actor.userId });
  return { ok: true, data: null };
}

/** Everything on the security page except the audit log. No secrets. */
export async function getSecurityOverview(actor: Actor) {
  allow(actor, "owner");
  const [passkeys, sessions, unusedBackupCodes] = await Promise.all([
    listPasskeys(actor.userId),
    listSessions(actor.userId),
    countUnusedBackupCodes(),
  ]);
  return {
    unusedBackupCodes,
    passkeys: passkeys.map(({ id, name, createdAt, lastUsedAt }) => ({
      id,
      name: name ?? "Passkey",
      createdAt,
      lastUsedAt,
    })),
    sessions: sessions.map(({ id, userAgent, createdAt, state }) => ({
      id,
      userAgent: userAgent || "Unknown browser",
      createdAt,
      lastSeenAt: state?.lastSeenAt ?? createdAt,
      current: id === actor.sessionId,
    })),
  };
}

/** Part of the daily job. */
export async function runAuthUpkeep(actor: Actor) {
  allow(actor, "system");
  const before = new Date(Date.now() - KEEP_STALE);
  return { deleted: await deleteStaleAuthRows(before) };
}
