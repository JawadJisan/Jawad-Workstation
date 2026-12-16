import "server-only";

import { type Env, deployedEnv, localEnv, parseEnv } from "@/lib/schemas/env";

let cached: Env | undefined;

/** Read on first use, so pages that need no secrets work without them. */
export function env(): Env {
  cached ??= parseEnv(
    process.env.NODE_ENV === "production" ? deployedEnv : localEnv,
    process.env,
  );
  return cached;
}
