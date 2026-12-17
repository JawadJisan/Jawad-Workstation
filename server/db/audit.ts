import "server-only";

import { db } from "./client";
import type { AuditLog, Prisma } from "./generated/client";

export type { AuditLog };
export type NewAuditEntry = Omit<
  Prisma.AuditLogCreateInput,
  "id" | "createdAt"
>;

export async function createAuditEntry(data: NewAuditEntry): Promise<void> {
  await db().auditLog.create({ data });
}

export function listAuditEntries(limit: number): Promise<AuditLog[]> {
  return db().auditLog.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
  });
}

export function countFailures(since: Date, action?: string): Promise<number> {
  return db().auditLog.count({
    where: { action, outcome: "FAILURE", createdAt: { gte: since } },
  });
}
