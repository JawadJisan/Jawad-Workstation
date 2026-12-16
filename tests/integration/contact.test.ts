import { beforeEach, describe, expect, inject, it, vi } from "vitest";

import { GET as runDailyJob } from "@/app/api/cron/daily/route";
import { db } from "@/server/db/client";
import { takeToken } from "@/server/integrations/rate-limit";
import { sendToOwner } from "@/server/integrations/resend";
import { emailMessage, receiveMessage } from "@/server/services/contact";

vi.mock("@/server/integrations/resend", () => ({ sendToOwner: vi.fn() }));
vi.mock("@/server/integrations/rate-limit", () => ({ takeToken: vi.fn() }));

const CRON_SECRET = "c".repeat(32);
vi.stubEnv("DATABASE_URL", inject("databaseUrl"));
vi.stubEnv("IP_HASH_SECRET", "i".repeat(32));
vi.stubEnv("CRON_SECRET", CRON_SECRET);
vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");

const input = {
  name: "Ada",
  email: "ada@example.com",
  scope: "WORK",
  message: "Hello, আমি একটি বার্তা।",
  website: "",
} as const;
const IP = "203.0.113.7";

const messages = () =>
  db().contactMessage.findMany({ orderBy: { createdAt: "asc" } });

async function save(overrides: { createdAt?: Date; emailAttempts?: number }) {
  return db().contactMessage.create({
    data: {
      name: "Ada",
      email: "ada@example.com",
      scope: "GENERAL",
      body: "An older message",
      ipHash: "someone-else",
      ...overrides,
    },
  });
}

const callDailyJob = (authorization?: string) =>
  runDailyJob(
    new Request("http://localhost/api/cron/daily", {
      headers: authorization ? { authorization } : {},
    }),
  );

beforeEach(async () => {
  vi.mocked(sendToOwner).mockReset().mockResolvedValue(undefined);
  vi.mocked(takeToken).mockReset().mockResolvedValue(true);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  await db().contactMessage.deleteMany();
});

describe("receiveMessage", () => {
  it("saves the message without the IP address", async () => {
    const result = await receiveMessage(input, IP);

    const [saved] = await messages();
    expect(result).toEqual({ ok: true, data: { id: saved.id } });
    expect(saved).toMatchObject({
      name: "Ada",
      body: input.message,
      status: "NEW",
      emailStatus: "PENDING",
    });
    expect(JSON.stringify(saved)).not.toContain(IP);
  });

  it("tells a bot all is well but saves nothing", async () => {
    const result = await receiveMessage({ ...input, website: "spam" }, IP);

    expect(result).toEqual({ ok: true, data: { id: null } });
    expect(await messages()).toHaveLength(0);
  });

  it("refuses when the sender or everyone is over the limit", async () => {
    vi.mocked(takeToken).mockResolvedValueOnce(false);
    expect(await receiveMessage(input, IP)).toMatchObject({
      error: { code: "RATE_LIMITED" },
    });

    vi.mocked(takeToken)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    expect(await receiveMessage(input, IP)).toMatchObject({
      error: { code: "RATE_LIMITED" },
    });
    expect(await messages()).toHaveLength(0);
  });

  it("counts saved messages per sender when Redis is down", async () => {
    vi.mocked(takeToken).mockResolvedValue(null);
    for (let sent = 0; sent < 3; sent += 1) {
      expect(await receiveMessage(input, IP)).toMatchObject({ ok: true });
    }

    expect(await receiveMessage(input, IP)).toMatchObject({
      error: { code: "RATE_LIMITED" },
    });
    expect(await receiveMessage(input, "198.51.100.1")).toMatchObject({
      ok: true,
    });
  });

  it("returns an error when the message can't be saved", async () => {
    vi.spyOn(db().contactMessage, "create").mockRejectedValueOnce(
      new Error("database down"),
    );
    expect(await receiveMessage(input, IP)).toMatchObject({
      error: { code: "UPSTREAM" },
    });
  });
});

describe("emailMessage", () => {
  it("sends once and marks the message", async () => {
    const { id } = await save({});

    expect(await emailMessage(id)).toBe(true);
    expect(await emailMessage(id)).toBe(true);

    expect(sendToOwner).toHaveBeenCalledOnce();
    expect(sendToOwner).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: "[General] Message from Ada",
        replyTo: "ada@example.com",
        idempotencyKey: `contact/${id}`,
      }),
    );
    expect(await messages()).toMatchObject([{ emailStatus: "SENT" }]);
  });

  it("keeps the message when the email fails", async () => {
    vi.mocked(sendToOwner).mockRejectedValueOnce(new Error("Resend is down"));
    const { id } = await save({});

    expect(await emailMessage(id)).toBe(false);
    expect(await messages()).toMatchObject([
      { emailStatus: "FAILED", emailAttempts: 1 },
    ]);
  });
});

describe("GET /api/cron/daily", () => {
  it("refuses requests without the secret", async () => {
    expect((await callDailyJob()).status).toBe(401);
    expect((await callDailyJob("Bearer wrong")).status).toBe(401);
  });

  it("retries unsent emails but not new or hopeless ones", async () => {
    const anHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const retried = await save({ createdAt: anHourAgo });
    await save({ createdAt: anHourAgo, emailAttempts: 5 });
    await save({});

    const response = await callDailyJob(`Bearer ${CRON_SECRET}`);

    expect(await response.json()).toEqual({
      contact: { emailed: 1, failed: 0, deleted: 0 },
    });
    expect(
      (await messages()).filter(({ emailStatus }) => emailStatus === "SENT"),
    ).toMatchObject([{ id: retried.id }]);
  });

  it("agrees with the database about what time it is", async () => {
    await save({});
    const [{ seconds }] = await db().$queryRaw<[{ seconds: number }]>`
      SELECT abs(extract(epoch FROM now() - "createdAt"))::int AS seconds
      FROM "ContactMessage"`;
    expect(seconds).toBeLessThan(60);
  });

  it("deletes messages after 12 months", async () => {
    const monthsAgo = (months: number) => {
      const date = new Date();
      date.setUTCMonth(date.getUTCMonth() - months);
      return date;
    };
    await save({ createdAt: monthsAgo(13), emailAttempts: 5 });
    const kept = await save({ createdAt: monthsAgo(11), emailAttempts: 5 });

    const response = await callDailyJob(`Bearer ${CRON_SECRET}`);

    expect(await response.json()).toMatchObject({ contact: { deleted: 1 } });
    expect(await messages()).toMatchObject([{ id: kept.id }]);
  });
});
