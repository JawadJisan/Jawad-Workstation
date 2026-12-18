import { startTemporaryPostgres } from "../temporary-postgres";

export const DATABASE_PORT = 54331;
export const DATABASE = `postgresql://postgres:postgres@localhost:${DATABASE_PORT}/neural_shell`;
export const AUTH_SECRET = "only-for-tests-only-for-tests-only";

/** The app connects on first use, so it may start before the database. */
export default async function setup() {
  const { stop } = await startTemporaryPostgres(DATABASE_PORT);
  return stop;
}
