import "server-only";

import { countAttempts, createAttempt, deleteAttempts } from "@/server/db/auth";

type Limit = { max: number; seconds: number; everyone?: boolean };

const since = (seconds: number) => new Date(Date.now() - seconds * 1000);

const counts = (kind: string, source: string, limits: readonly Limit[]) =>
  Promise.all(
    limits.map(({ seconds, everyone }) =>
      countAttempts(kind, since(seconds), everyone ? undefined : source),
    ),
  );

/**
 * Registers one guess, and says whether it may be checked. The guess is written
 * first and counted second, so many guesses at once can't slip past the limit.
 * It counts in Postgres and not in Redis, because it has to work always.
 */
export async function takeAttempt(
  kind: string,
  source: string,
  limits: readonly Limit[],
): Promise<boolean> {
  // Stops early, so a flood doesn't fill the table.
  const before = await counts(kind, source, limits);
  if (before.some((count, index) => count >= limits[index].max)) return false;

  await createAttempt(kind, source);
  const after = await counts(kind, source, limits);
  return after.every((count, index) => count <= limits[index].max);
}

/** Called after a correct code, so normal use never reaches the limit. */
export const forgetAttempts = deleteAttempts;
