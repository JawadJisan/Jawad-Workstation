import { expect, it } from "vitest";

import { deployedEnv, localEnv, parseEnv } from "@/lib/schemas/env";

const local = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  IP_HASH_SECRET: "i".repeat(32),
  CRON_SECRET: "c".repeat(32),
  CONTACT_TO_EMAIL: "owner@example.com",
};

it("lets a development machine run without outside services", () => {
  expect(parseEnv(localEnv, local).RESEND_API_KEY).toBeUndefined();
});

it("names every missing variable of a deployed build", () => {
  expect(() => parseEnv(deployedEnv, { ...local, RESEND_API_KEY: "" })).toThrow(
    /RESEND_API_KEY[\s\S]*UPSTASH_REDIS_REST_URL[\s\S]*UPSTASH_REDIS_REST_TOKEN/,
  );
});
