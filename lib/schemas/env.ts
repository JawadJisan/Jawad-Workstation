import { z } from "zod";

const secret = z.string().min(32, "use at least 32 random characters");

const always = z.object({
  /** Pooled connection, used by the app. */
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Keys the hash of visitor IP addresses. */
  IP_HASH_SECRET: secret,
  /** Vercel sends it with every scheduled request. */
  CRON_SECRET: secret,
  CONTACT_TO_EMAIL: z.email(),
  /** Resend's shared sender, until there is a domain of our own. */
  CONTACT_FROM_EMAIL: z
    .string()
    .min(1)
    .default("neural_shell <onboarding@resend.dev>"),
});

const services = z.object({
  RESEND_API_KEY: z.string().min(1),
  UPSTASH_REDIS_REST_URL: z.url({ protocol: /^https$/ }),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
});

/** Everything a deployed build needs. Checked in next.config.ts. */
export const deployedEnv = always.extend(services.shape);

/**
 * On a development machine the outside services are optional: emails go to the
 * terminal and the rate limit counts rows in Postgres.
 */
export const localEnv = always.extend(services.partial().shape);

export type Env = z.infer<typeof localEnv>;

/** Empty values in a .env file count as missing. */
export function parseEnv(
  schema: typeof deployedEnv | typeof localEnv,
  values: Record<string, string | undefined>,
): Env {
  const filled = Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== ""),
  );
  const result = schema.safeParse(filled);
  if (!result.success) {
    throw new Error(
      `Environment variables are missing or wrong (see .env.example):\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
