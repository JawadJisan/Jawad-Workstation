import type { FullConfig } from "@playwright/test";

import { navItems } from "@/content/site";

import { startTemporaryPostgres } from "../temporary-postgres";

export const DATABASE_PORT = 54331;
export const DATABASE = `postgresql://postgres:postgres@localhost:${DATABASE_PORT}/neural_shell`;
export const AUTH_SECRET = "only-for-tests-only-for-tests-only";

/** The app connects on first use, so it may start before the database. */
export default async function setup(config: FullConfig) {
  const { stop } = await startTemporaryPostgres(DATABASE_PORT);
  // The dev server can lose a click on a link to a page that it has to compile
  // first. Production has no such step.
  const { baseURL } = config.projects[0].use;
  for (const { href } of [...navItems, { href: "/privacy" }]) {
    await fetch(new URL(href, baseURL));
  }
  return stop;
}
