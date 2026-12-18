import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import type { OwnerActor } from "@/server/services/actor";
import { loadOwner } from "@/server/services/auth";

import { auth } from "./config";

/** The owner behind a request, or null for everyone else. */
export async function ownerFrom(
  requestHeaders: Headers,
): Promise<OwnerActor | null> {
  const result = await auth().api.getSession({ headers: requestHeaders });
  return result ? loadOwner(result.session) : null;
}

/** Looked up once per request, however many components ask. */
export const getOwner = cache(async () => {
  // A prefetch knows the headers too, but may not read the clock, which the
  // session check does. This waits for a real request.
  await connection();
  return ownerFrom(await headers());
});

/**
 * The first line of every private page. A check in the layout is not enough,
 * because Next doesn't run it again when someone moves between its pages.
 */
export async function requireOwner(): Promise<OwnerActor> {
  const owner = await getOwner();
  if (!owner) redirect("/login");
  if (!owner.totpReady) redirect("/login/setup");
  return owner;
}
