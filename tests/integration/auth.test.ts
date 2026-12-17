import { Secret, TOTP } from "otpauth";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  inject,
  it,
  vi,
} from "vitest";

import { db } from "@/server/db/client";
import { sendToOwner } from "@/server/integrations/resend";
import type { OwnerActor } from "@/server/services/actor";
import { listAudit } from "@/server/services/audit";
import {
  loadOwner,
  openSession,
  removePasskey,
  runAuthUpkeep,
} from "@/server/services/auth";
import { hashCode } from "@/server/services/crypto";
import {
  findEnrolment,
  finishEnrolment,
  recover,
} from "@/server/services/recovery";
import {
  confirmTotp,
  rotateBackupCodes,
  startTotp,
  verifyStepUp,
} from "@/server/services/step-up";

import { runNode } from "../../scripts/local-postgres.mjs";
import { stubEnv } from "./env";

vi.mock("@/server/integrations/resend", () => ({ sendToOwner: vi.fn() }));
stubEnv();

const HOUR = 60 * 60 * 1000;
const USER = "owner-1";
const visitor = { ipHash: "hash-1", userAgent: "test" };
let secret = "";

const codeFor = (time: number) =>
  new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: time });

/** Every code works once, so each test step moves the clock on. */
function nextCode() {
  vi.setSystemTime(Date.now() + 60_000);
  return codeFor(Date.now());
}

async function signIn(id = crypto.randomUUID()): Promise<OwnerActor> {
  await db().session.create({
    data: {
      id,
      token: id,
      userId: USER,
      expiresAt: new Date(Date.now() + 7 * 24 * HOUR),
    },
  });
  await openSession(id);
  return (await loadOwner({ id, userId: USER }))!;
}

const addPasskey = (id: string) =>
  db().passkey.create({
    data: {
      id,
      credentialID: id,
      publicKey: "key",
      counter: 0,
      deviceType: "singleDevice",
      backedUp: false,
      userId: USER,
    },
  });

async function setUpTotp(owner: OwnerActor): Promise<string[]> {
  const started = await startTotp(owner);
  if (!started.ok) throw new Error("not started");
  secret = started.data.secret;
  const confirmed = await confirmTotp(owner, nextCode());
  if (!confirmed.ok) throw new Error("not confirmed");
  return confirmed.data.backupCodes ?? [];
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() });
  vi.mocked(sendToOwner).mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
  await db()
    .$executeRaw`TRUNCATE "User", "Verification", "Totp", "BackupCode", "EnrolmentCode", "AuthAttempt", "AuditLog" CASCADE`;
  await db().user.create({
    data: { id: USER, name: "Jawad", email: "owner@example.com" },
  });
});

// Otherwise the next test starts with a clock that is hours ahead.
afterEach(() => vi.useRealTimers());

describe("database rules", () => {
  it("allows only one user", async () => {
    await expect(
      db().user.create({
        data: { id: "2", name: "B", email: "b@example.com" },
      }),
    ).rejects.toThrow();
  });

  it("never changes or deletes an audit line", async () => {
    await db().auditLog.create({
      data: { actor: "owner", action: "test", outcome: "SUCCESS" },
    });
    await expect(
      db().auditLog.updateMany({ data: { action: "other" } }),
    ).rejects.toThrow(/append-only/);
    await expect(db().auditLog.deleteMany()).rejects.toThrow(/append-only/);
  });
});

describe("sessions", () => {
  it("end after 12 idle hours, but not before", async () => {
    const { sessionId: id } = await signIn();
    vi.setSystemTime(Date.now() + 11 * HOUR);
    expect(await loadOwner({ id, userId: USER })).not.toBeNull();

    // The visit above counts as activity.
    vi.setSystemTime(Date.now() + 11 * HOUR);
    expect(await loadOwner({ id, userId: USER })).not.toBeNull();

    vi.setSystemTime(Date.now() + 12 * HOUR + 1000);
    expect(await loadOwner({ id, userId: USER })).toBeNull();
    expect(await db().session.count()).toBe(0);
  });

  it("count as signed out without our own state", async () => {
    const { sessionId: id } = await signIn();
    await db().sessionState.deleteMany();
    expect(await loadOwner({ id, userId: USER })).toBeNull();
  });
});

describe("TOTP and step-up", () => {
  it("gives 10 backup codes once and steps up right away", async () => {
    const owner = await signIn();
    expect(owner).toMatchObject({ totpReady: false, steppedUp: false });

    expect(await setUpTotp(owner)).toHaveLength(10);

    const after = await loadOwner({ id: owner.sessionId, userId: USER });
    expect(after).toMatchObject({ totpReady: true, steppedUp: true });
    expect(await setUpTotp(after!)).toEqual([]);
    expect(await db().totp.count()).toBe(1);
  });

  it("stores neither the secret nor the codes", async () => {
    const codes = await setUpTotp(await signIn());
    const stored = JSON.stringify([
      await db().totp.findMany(),
      await db().backupCode.findMany(),
    ]);
    expect(stored).not.toContain(secret);
    expect(stored).not.toContain(codes[0]);
  });

  it("keeps the old secret until the new one is confirmed", async () => {
    const owner = await signIn();
    await setUpTotp(owner);
    await startTotp(owner);
    expect(await verifyStepUp(owner, nextCode())).toMatchObject({ ok: true });
  });

  it("lasts 10 minutes", async () => {
    const owner = await signIn();
    await setUpTotp(owner);
    const load = () => loadOwner({ id: owner.sessionId, userId: USER });

    vi.setSystemTime(Date.now() + 9 * 60_000);
    expect((await load())!.steppedUp).toBe(true);
    vi.setSystemTime(Date.now() + 2 * 60_000);
    expect((await load())!.steppedUp).toBe(false);
  });

  it("accepts each code once, also when two requests race", async () => {
    const owner = await signIn();
    const [backup] = await setUpTotp(owner);

    for (const code of [nextCode(), backup]) {
      const results = await Promise.all([
        verifyStepUp(owner, code),
        verifyStepUp(owner, code),
        verifyStepUp(owner, code),
      ]);
      expect(results.filter((result) => result.ok)).toHaveLength(1);
    }
  });

  it("stops guessing after 5 tries, even in parallel", async () => {
    const owner = await signIn();
    await setUpTotp(owner);
    const right = nextCode();
    const wrong = right === "000000" ? "000001" : "000000";

    const guesses = await Promise.all(
      Array.from({ length: 12 }, () => verifyStepUp(owner, wrong)),
    );
    const checked = guesses.filter(
      (guess) => !guess.ok && guess.error.code === "VALIDATION",
    );
    expect(checked.length).toBeLessThanOrEqual(5);
    expect(await verifyStepUp(owner, right)).toMatchObject({
      error: { code: "RATE_LIMITED" },
    });
  });

  it("replaces all backup codes", async () => {
    const owner = await signIn();
    const [old] = await setUpTotp(owner);
    const rotated = await rotateBackupCodes(owner);
    if (!rotated.ok) throw new Error("not rotated");

    expect(await verifyStepUp(owner, old)).toMatchObject({ ok: false });
    expect(
      await verifyStepUp(owner, rotated.data.backupCodes[0]),
    ).toMatchObject({ ok: true });
  });
});

describe("passkeys", () => {
  it("never loses the last one, also when two requests race", async () => {
    const owner = await signIn();
    await addPasskey("a");
    await addPasskey("b");

    const results = await Promise.all([
      removePasskey(owner, "a"),
      removePasskey(owner, "b"),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await db().passkey.count()).toBe(1);
    expect(await removePasskey(owner, "unknown")).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
  });
});

describe("recovery", () => {
  it("needs both codes, ends all sessions and tells the owner", async () => {
    const [backupCode] = await setUpTotp(await signIn());
    await signIn();

    const result = await recover({ backupCode, totp: nextCode() }, visitor);

    if (!result.ok) throw new Error("not recovered");
    expect(await db().session.count()).toBe(0);
    expect(await findEnrolment(result.data.enrolmentCode)).toMatchObject({
      id: USER,
    });
    expect(sendToOwner).toHaveBeenCalledOnce();

    // TOTP survives, and the new code works for one passkey.
    const claims = await Promise.all([
      finishEnrolment(result.data.enrolmentCode),
      finishEnrolment(result.data.enrolmentCode),
    ]);
    expect(claims.filter(Boolean)).toEqual(["RECOVERY"]);
    expect(await db().totp.count()).toBe(1);
  });

  it("doesn't use up the backup code when the TOTP code is wrong", async () => {
    const [backupCode] = await setUpTotp(await signIn());
    const totp = nextCode();
    const wrong = totp === "000000" ? "000001" : "000000";

    expect(await recover({ backupCode, totp: wrong }, visitor)).toMatchObject({
      error: { code: "VALIDATION" },
    });
    expect(await recover({ backupCode, totp }, visitor)).toMatchObject({
      ok: true,
    });
  });

  it("limits one visitor, and everyone together", async () => {
    await setUpTotp(await signIn());
    const guess = (ipHash: string) =>
      recover(
        { backupCode: "AAAA-AAAA-AAAA-AAAA", totp: "000000" },
        { ...visitor, ipHash },
      );
    const codes = async (ipHash: string) => {
      const result = await guess(ipHash);
      return result.ok ? "OK" : result.error.code;
    };

    for (let tried = 0; tried < 5; tried += 1) {
      expect(await codes("one")).toBe("VALIDATION");
    }
    expect(await codes("one")).toBe("RATE_LIMITED");
    for (let tried = 0; tried < 15; tried += 1) {
      expect(await codes(`other-${tried}`)).toBe("VALIDATION");
    }
    expect(await codes("someone-new")).toBe("RATE_LIMITED");
  });
});

describe("pnpm owner:enrol", () => {
  const enrol = () => {
    const output = runNode(inject("databaseUrl"), ["scripts/owner-enrol.mjs"]);
    return /Code:\s+(\S+)/.exec(output)![1];
  };

  it("creates the owner once and starts login from scratch", async () => {
    await setUpTotp(await signIn());
    const first = enrol();
    const second = enrol();

    expect(await db().user.count()).toBe(1);
    expect(await findEnrolment(first)).toBeNull();
    expect(await findEnrolment(second)).toMatchObject({ id: USER });
    expect(
      await db().enrolmentCode.count({ where: { codeHash: hashCode(second) } }),
    ).toBe(1);

    expect(await finishEnrolment(second)).toBe("FIRST");
    expect(await db().totp.count()).toBe(0);
    expect(await db().backupCode.count()).toBe(0);
    expect(await db().session.count()).toBe(0);
  }, 30_000);

  it("gives a code that expires", async () => {
    const code = enrol();
    expect(await findEnrolment(code)).not.toBeNull();
    vi.setSystemTime(Date.now() + 16 * 60_000);
    expect(await findEnrolment(code)).toBeNull();
    expect(await finishEnrolment(code)).toBeNull();
  }, 30_000);
});

describe("actors", () => {
  it("keeps everyone but the owner away from private functions", async () => {
    await expect(listAudit({ kind: "visitor" })).rejects.toThrow();
    await expect(removePasskey({ kind: "system" }, "a")).rejects.toThrow();
    await expect(runAuthUpkeep({ kind: "visitor" })).rejects.toThrow();
  });
});

it("cleans up what expired, and nothing else", async () => {
  const owner = await signIn();
  await setUpTotp(owner);
  await startTotp(owner);
  vi.setSystemTime(Date.now() + 10 * 24 * HOUR);
  await signIn("fresh");

  await runAuthUpkeep({ kind: "system" });

  expect(await db().session.findMany({ select: { id: true } })).toEqual([
    { id: "fresh" },
  ]);
  expect(await db().totp.count()).toBe(1);
});
