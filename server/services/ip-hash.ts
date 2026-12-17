import "server-only";

import { createHmac } from "node:crypto";

import { env } from "@/server/env";

/** Keyed, because a plain hash of an IPv4 address is easy to reverse. */
export function hashIp(ip: string): string {
  return createHmac("sha256", env().IP_HASH_SECRET).update(ip).digest("hex");
}
