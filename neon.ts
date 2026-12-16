import { defineConfig } from "@neon/config/v1";

/**
 * The Neon services this project uses. Every branch always has Postgres, so
 * nothing else is declared. Login is our own Better Auth setup (v2), not Neon's.
 *
 * There is no branch policy on purpose: the starter file deleted new branches
 * after 7 days, and `dev` and `preview` have to stay.
 */
export default defineConfig({});
