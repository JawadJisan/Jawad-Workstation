import { inject, vi } from "vitest";

/** The variables every server module needs. No outside services. */
export function stubEnv() {
  vi.stubEnv("DATABASE_URL", inject("databaseUrl"));
  vi.stubEnv("IP_HASH_SECRET", "i".repeat(32));
  vi.stubEnv("CRON_SECRET", "c".repeat(32));
  vi.stubEnv("BETTER_AUTH_SECRET", "b".repeat(32));
  vi.stubEnv("ENCRYPTION_KEY", "e".repeat(64));
  vi.stubEnv("CONTACT_TO_EMAIL", "owner@example.com");
}
