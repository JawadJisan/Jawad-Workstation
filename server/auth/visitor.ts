import "server-only";

import { clientIp } from "@/lib/utils/client-ip";
import type { Visitor } from "@/server/services/actor";
import { hashIp } from "@/server/services/ip-hash";

export function visitorFrom(headers: Headers): Visitor {
  return {
    ipHash: hashIp(clientIp(headers)),
    userAgent: headers.get("user-agent")?.slice(0, 300) ?? null,
  };
}
