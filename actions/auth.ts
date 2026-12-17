"use server";

import {
  enrolInput,
  idInput,
  nothing,
  recoveryInput,
  stepUpInput,
  totpInput,
} from "@/lib/schemas/auth";
import { fail } from "@/lib/utils/result";
import { ownerAction, publicAction } from "@/server/auth/action";
import { clearSessionCookie, setEnrolmentCookie } from "@/server/auth/cookies";
import * as authService from "@/server/services/auth";
import * as recoveryService from "@/server/services/recovery";
import * as stepUpService from "@/server/services/step-up";

// --- Without signing in ------------------------------------------------------

/** Accepts the code from `pnpm owner:enrol`. It is too long to be guessed. */
export const enrol = publicAction(
  { action: "enrol", schema: enrolInput },
  async ({ code }) => {
    if (!(await recoveryService.findEnrolment(code))) {
      return fail("VALIDATION", "That code is wrong, used or expired.");
    }
    await setEnrolmentCookie(code);
    // Otherwise an old session would be used instead of the code.
    await clearSessionCookie();
    return { ok: true, data: null };
  },
);

export const recover = publicAction(
  { action: "recovery", schema: recoveryInput },
  async (input, visitor) => {
    const result = await recoveryService.recover(input, visitor);
    if (!result.ok) return result;
    await setEnrolmentCookie(result.data.enrolmentCode);
    await clearSessionCookie();
    return { ok: true, data: null };
  },
);

// --- Owner only --------------------------------------------------------------

export const verifyStepUp = ownerAction(
  { action: "step-up", schema: stepUpInput },
  ({ code }, owner) => stepUpService.verifyStepUp(owner, code),
);

export const startTotp = ownerAction(
  { action: "totp.start", schema: nothing, stepUp: true, duringSetup: true },
  (_, owner) => stepUpService.startTotp(owner),
);

export const confirmTotp = ownerAction(
  { action: "totp.confirm", schema: totpInput, duringSetup: true },
  ({ code }, owner) => stepUpService.confirmTotp(owner, code),
);

export const rotateBackupCodes = ownerAction(
  { action: "backup-codes.rotate", schema: nothing, stepUp: true },
  (_, owner) => stepUpService.rotateBackupCodes(owner),
);

export const removePasskey = ownerAction(
  {
    action: "passkey.remove",
    schema: idInput,
    stepUp: true,
    entity: ({ id }) => ({ entity: "Passkey", entityId: id }),
  },
  ({ id }, owner) => authService.removePasskey(owner, id),
);

export const revokeSession = ownerAction(
  {
    action: "session.revoke",
    schema: idInput,
    entity: ({ id }) => ({ entity: "Session", entityId: id }),
  },
  ({ id }, owner) => authService.revokeSession(owner, id),
);

export const signOut = ownerAction(
  { action: "sign-out", schema: nothing, duringSetup: true },
  async (_, owner) => {
    const result = await authService.revokeSession(owner, owner.sessionId);
    await clearSessionCookie();
    return result;
  },
);

export const signOutEverywhere = ownerAction(
  { action: "sign-out.everywhere", schema: nothing, duringSetup: true },
  async (_, owner) => {
    const result = await authService.signOutEverywhere(owner);
    await clearSessionCookie();
    return result;
  },
);
