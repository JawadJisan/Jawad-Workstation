import "server-only";

import {
  type AuditLog,
  countFailures,
  createAuditEntry,
  listAuditEntries,
  type NewAuditEntry,
} from "@/server/db/audit";

import { type Actor, allow, type Visitor } from "./actor";

const DAY = 24 * 60 * 60 * 1000;
/** A flood of failures must not fill the free database. */
const MAX_FAILURES_A_DAY = 200;

export type AuditInput = Pick<
  NewAuditEntry,
  "action" | "entity" | "entityId" | "outcome"
> & { actor: Actor; visitor?: Visitor };

/**
 * Writes one line to the audit log. It never throws: the action it describes
 * has already happened.
 */
export async function record({ actor, visitor, ...entry }: AuditInput) {
  try {
    if (
      entry.outcome === "FAILURE" &&
      (await countFailures(new Date(Date.now() - DAY))) >= MAX_FAILURES_A_DAY
    ) {
      return;
    }
    await createAuditEntry({ ...entry, ...visitor, actor: actor.kind });
  } catch (error) {
    console.error(`[audit] "${entry.action}" not recorded:`, error);
  }
}

export async function listAudit(actor: Actor): Promise<AuditLog[]> {
  allow(actor, "owner");
  return listAuditEntries(50);
}

/** Everything that failed in the last 30 days, sign-ins included. */
export async function countRecentFailures(actor: Actor): Promise<number> {
  allow(actor, "owner");
  return countFailures(new Date(Date.now() - 30 * DAY));
}
