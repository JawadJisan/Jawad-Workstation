import "server-only";

import { randomUUID } from "node:crypto";

import { fail, type Result } from "@/lib/utils/result";
import {
  claimBackupCode,
  claimTotpStep,
  confirmPendingTotp,
  findTotp,
  replaceBackupCodes,
  savePendingTotp,
  setStepUp,
} from "@/server/db/auth";

import { type Actor, allow } from "./actor";
import { forgetAttempts, takeAttempt } from "./attempts";
import { hashCode, randomCode, seal, unseal } from "./crypto";
import { matchTotpStep, newTotpSecret, totpUri } from "./totp";

const MINUTE = 60;
const STEP_UP_MINUTES = 10;
const BACKUP_CODES = 10;

const LIMITS = [
  { max: 5, seconds: 10 * MINUTE },
  { max: 20, seconds: 24 * 60 * MINUTE },
];

const WRONG_CODE = fail(
  "VALIDATION",
  "That code is wrong or was already used. Wait for the next one and try again.",
);

const boundTo = (totpId: string) => `totp:${totpId}`;
const stepUpEnd = () => new Date(Date.now() + STEP_UP_MINUTES * MINUTE * 1000);

/** Checks a code from the authenticator app and uses it up. */
export async function consumeTotpCode(code: string): Promise<boolean> {
  const totp = await findTotp(true);
  if (!totp) return false;
  const secret = unseal(totp.encryptedSecret, boundTo(totp.id));
  const step = matchTotpStep(secret, code);
  return step !== null && claimTotpStep(totp.id, step);
}

/** Unlocks risky actions for 10 minutes, with a TOTP code or a backup code. */
export async function verifyStepUp(
  actor: Actor,
  code: string,
): Promise<Result<null>> {
  allow(actor, "owner");
  if (!(await takeAttempt("step-up", actor.sessionId, LIMITS))) {
    return fail("RATE_LIMITED", "Too many tries. Wait 10 minutes.");
  }

  const correct = /^\d{6}$/.test(code)
    ? await consumeTotpCode(code)
    : await claimBackupCode(hashCode(code));
  if (!correct) return WRONG_CODE;

  await setStepUp(actor.sessionId, stepUpEnd());
  await forgetAttempts("step-up", actor.sessionId);
  return { ok: true, data: null };
}

/**
 * Creates a new TOTP secret. The old one keeps working until the new one is
 * confirmed, so an interrupted setup locks nobody out.
 */
export async function startTotp(
  actor: Actor,
): Promise<Result<{ secret: string; uri: string }>> {
  allow(actor, "owner");
  const id = randomUUID();
  const secret = newTotpSecret();
  await savePendingTotp(id, seal(secret, boundTo(id)));
  return { ok: true, data: { secret, uri: totpUri(secret) } };
}

async function newBackupCodes(): Promise<string[]> {
  const codes = Array.from({ length: BACKUP_CODES }, randomCode);
  await replaceBackupCodes(codes.map(hashCode));
  return codes;
}

/**
 * Finishes the setup. The first time it also returns the backup codes. It
 * counts as a step-up, so the second passkey can be added right away.
 */
export async function confirmTotp(
  actor: Actor,
  code: string,
): Promise<Result<{ backupCodes: string[] | null }>> {
  allow(actor, "owner");
  const pending = await findTotp(false);
  if (!pending) return fail("NOT_FOUND", "Start the setup again.");

  const secret = unseal(pending.encryptedSecret, boundTo(pending.id));
  const step = matchTotpStep(secret, code);
  if (step === null) return WRONG_CODE;
  if (!(await confirmPendingTotp(pending.id, step))) {
    return fail("CONFLICT", "Start the setup again.");
  }

  await setStepUp(actor.sessionId, stepUpEnd());
  const backupCodes = actor.totpReady ? null : await newBackupCodes();
  return { ok: true, data: { backupCodes } };
}

/** The old codes stop working. The new ones are shown only now. */
export async function rotateBackupCodes(
  actor: Actor,
): Promise<Result<{ backupCodes: string[] }>> {
  allow(actor, "owner");
  return { ok: true, data: { backupCodes: await newBackupCodes() } };
}
