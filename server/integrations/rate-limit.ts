import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env } from "@/server/env";

type Bucket = {
  name: string;
  /** Most requests in one burst. */
  burst: number;
  /** One request comes back each time this many seconds pass. */
  refillSeconds: number;
};

const limiters = new Map<string, Ratelimit>();

function limiterFor({ name, burst, refillSeconds }: Bucket) {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } =
    env();
  if (!url || !token) return null;

  let limiter = limiters.get(name);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: new Redis({ url, token, retry: { retries: 1 } }),
      limiter: Ratelimit.tokenBucket(1, `${refillSeconds} s`, burst),
      prefix: `ratelimit:${name}`,
      timeout: 2_000,
    });
    limiters.set(name, limiter);
  }
  return limiter;
}

/**
 * Takes one token from a bucket. Returns null when Redis can't answer, and the
 * caller decides what to do then.
 */
export async function takeToken(
  bucket: Bucket,
  key: string,
): Promise<boolean | null> {
  try {
    const result = await limiterFor(bucket)?.limit(key);
    // On a timeout the library reports success without asking Redis.
    if (!result || result.reason === "timeout") return null;
    return result.success;
  } catch (error) {
    console.error("[rate-limit] Redis failed:", error);
    return null;
  }
}
