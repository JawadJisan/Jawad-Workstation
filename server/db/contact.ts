import "server-only";

import { db } from "./client";
import type { ContactMessage, Prisma } from "./generated/client";

export type { ContactMessage };

export function createMessage(
  data: Pick<
    Prisma.ContactMessageCreateInput,
    "name" | "email" | "scope" | "body" | "ipHash"
  >,
): Promise<ContactMessage> {
  return db().contactMessage.create({ data });
}

/** Counts messages since a date, from one sender or from everyone. */
export function countMessages(since: Date, ipHash?: string): Promise<number> {
  return db().contactMessage.count({
    where: { createdAt: { gte: since }, ipHash },
  });
}

/** Counts one more attempt and returns the message, or null if it was sent. */
export async function startEmailAttempt(
  id: string,
): Promise<ContactMessage | null> {
  const [message] = await db().contactMessage.updateManyAndReturn({
    where: { id, emailStatus: { not: "SENT" } },
    data: { emailAttempts: { increment: 1 } },
  });
  return message ?? null;
}

export async function setEmailStatus(
  id: string,
  emailStatus: "SENT" | "FAILED",
): Promise<void> {
  await db().contactMessage.updateMany({
    // A slow failure must not overwrite a success.
    where: { id, emailStatus: { not: "SENT" } },
    data: { emailStatus },
  });
}

/** Messages whose email never went out, oldest first. */
export async function listUnsentIds(options: {
  createdBefore: Date;
  maxAttempts: number;
  limit: number;
}): Promise<string[]> {
  const messages = await db().contactMessage.findMany({
    where: {
      emailStatus: { in: ["PENDING", "FAILED"] },
      createdAt: { lt: options.createdBefore },
      emailAttempts: { lt: options.maxAttempts },
    },
    orderBy: { createdAt: "asc" },
    take: options.limit,
    select: { id: true },
  });
  return messages.map((message) => message.id);
}

export async function deleteMessagesBefore(date: Date): Promise<number> {
  const { count } = await db().contactMessage.deleteMany({
    where: { createdAt: { lt: date } },
  });
  return count;
}

/** Newest first. "open" hides spam and archived messages. */
export function listMessages(
  view: "open" | "archived" | "spam",
  limit: number,
): Promise<ContactMessage[]> {
  return db().contactMessage.findMany({
    where: {
      status:
        view === "open"
          ? { in: ["NEW", "READ", "REPLIED"] }
          : view === "spam"
            ? "SPAM"
            : "ARCHIVED",
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export function countNewMessages(): Promise<number> {
  return db().contactMessage.count({ where: { status: "NEW" } });
}

export async function setMessageStatus(
  id: string,
  status: ContactMessage["status"],
): Promise<boolean> {
  const { count } = await db().contactMessage.updateMany({
    where: { id },
    data: { status },
  });
  return count === 1;
}
