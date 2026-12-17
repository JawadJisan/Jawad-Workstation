import { defineConfig, devices } from "@playwright/test";

import { DATABASE_PORT } from "./tests/e2e/global-setup";

const PORT = 3000;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  globalSetup: "./tests/e2e/global-setup.ts",
  webServer: {
    command: "pnpm dev",
    url: baseURL,
    // A server that is already running may be connected to Neon, and the tests
    // would write their messages there.
    reuseExistingServer: false,
    timeout: 120_000,
    // No Resend or Redis here: emails are printed, not sent.
    env: {
      DATABASE_URL: `postgresql://postgres:postgres@localhost:${DATABASE_PORT}/neural_shell`,
      IP_HASH_SECRET: "only-for-tests-only-for-tests-only",
      CRON_SECRET: "only-for-tests-only-for-tests-only",
      BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only",
      ENCRYPTION_KEY: "0".repeat(64),
      CONTACT_TO_EMAIL: "owner@example.com",
      RESEND_API_KEY: "",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
    },
  },
});
