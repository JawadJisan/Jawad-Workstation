import "server-only";

import { type Env, parseEnv } from "@/lib/schemas/env";

let cached: Env | undefined;

/** Read on first use, so pages that need no secrets work without them. */
export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
