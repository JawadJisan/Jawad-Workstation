import { defineConfig, devices } from "@playwright/test";

import { AUTH_SECRET, DATABASE_PORT } from "./tests/e2e/global-setup";

const PORT = 3000;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // The dev server compiles a page the first time it is opened.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    // Test browsers draw without a graphics card, so a moving background would
    // slow every test down. neurons.spec.ts turns the motion on.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    {
      name: "chromium",
      testIgnore: ["dashboard.spec.ts", "design-shots.spec.ts"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // There is one owner, and the login tests delete and create it.
      name: "dashboard",
      testMatch: "dashboard.spec.ts",
      dependencies: ["chromium"],
      use: { ...devices["Desktop Chrome"] },
    },
    // Screenshots for design reviews: only with `pnpm design:shots <folder>`.
    ...(process.env.DESIGN_SHOTS
      ? [{ name: "design", testMatch: "design-shots.spec.ts" }]
      : []),
  ],
  globalSetup: "./tests/e2e/global-setup.ts",
  webServer: {
    command: "pnpm dev",
    // Works without the database, which starts after this server.
    url: `${baseURL}/api/health`,
    // A server that is already running may be connected to Neon, and the tests
    // would write their messages there.
    reuseExistingServer: false,
    timeout: 120_000,
    // No Resend or Redis here: emails are printed, not sent.
    env: {
      DATABASE_URL: `postgresql://postgres:postgres@localhost:${DATABASE_PORT}/neural_shell`,
      IP_HASH_SECRET: "only-for-tests-only-for-tests-only",
      CRON_SECRET: "only-for-tests-only-for-tests-only",
      BETTER_AUTH_SECRET: AUTH_SECRET,
      ENCRYPTION_KEY: "0".repeat(64),
      CONTACT_TO_EMAIL: "owner@example.com",
      RESEND_API_KEY: "",
      UPSTASH_REDIS_REST_URL: "",
      UPSTASH_REDIS_REST_TOKEN: "",
    },
  },
});
