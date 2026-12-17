import { expect, it } from "vitest";

import { parseEnv } from "@/lib/schemas/env";

const local = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  IP_HASH_SECRET: "i".repeat(32),
  CRON_SECRET: "c".repeat(32),
  BETTER_AUTH_SECRET: "b".repeat(32),
  ENCRYPTION_KEY: "e".repeat(64),
  CONTACT_TO_EMAIL: "owner@example.com",
};

it("runs without outside services when not on Vercel", () => {
  expect(parseEnv(local).RESEND_API_KEY).toBeUndefined();
});

it("names every missing variable on Vercel", () => {
  expect(() => parseEnv({ ...local, VERCEL: "1", RESEND_API_KEY: "" })).toThrow(
    /RESEND_API_KEY[\s\S]*UPSTASH_REDIS_REST_URL[\s\S]*UPSTASH_REDIS_REST_TOKEN/,
  );
});
