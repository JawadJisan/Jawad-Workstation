import { startTemporaryPostgres } from "../temporary-postgres";

export const DATABASE_PORT = 54331;

/** The app connects on first use, so it may start before the database. */
export default async function setup() {
  const { stop } = await startTemporaryPostgres(DATABASE_PORT);
  return stop;
}
