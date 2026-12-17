import { createHash, timingSafeEqual } from "node:crypto";

import { env } from "@/server/env";
import { runAuthUpkeep } from "@/server/services/auth";
import { runContactUpkeep } from "@/server/services/contact";

const digest = (value: string) => createHash("sha256").update(value).digest();

export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  // Hashed first, because timingSafeEqual needs inputs of the same length.
  if (!timingSafeEqual(digest(given), digest(`Bearer ${env().CRON_SECRET}`))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const contact = await runContactUpkeep();
    const auth = await runAuthUpkeep({ kind: "system" });
    console.info("[cron] daily:", { contact, auth });
    return Response.json({ contact, auth });
  } catch (error) {
    console.error("[cron] daily failed:", error);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
