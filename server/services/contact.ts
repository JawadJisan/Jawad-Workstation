import "server-only";

import type { ContactField, ContactInput } from "@/lib/schemas/contact";
import { contactScopes } from "@/lib/schemas/contact-scopes";
import type { MessageStatus } from "@/lib/schemas/work";
import { fail, type Result } from "@/lib/utils/result";
import {
  type ContactMessage,
  countMessages,
  createMessage,
  deleteMessagesBefore,
  listMessages as findMessages,
  listUnsentIds,
  setEmailStatus,
  setMessageStatus as saveMessageStatus,
  startEmailAttempt,
} from "@/server/db/contact";
import { takeToken } from "@/server/integrations/rate-limit";
import { sendToOwner } from "@/server/integrations/resend";

import { type Actor, allow } from "./actor";
import { hashIp } from "./ip-hash";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

const PER_SENDER = { name: "contact", burst: 3, refillSeconds: 10 * MINUTE };
/** Protects the free Resend and Neon quotas: about 50 messages a day. */
const EVERYONE = { name: "contact-all", burst: 50, refillSeconds: DAY / 50 };

const MAX_EMAIL_ATTEMPTS = 5;
const RETRY_BATCH = 20;
const KEEP_MONTHS = 12;

const secondsAgo = (seconds: number) => new Date(Date.now() - seconds * 1000);

async function isAllowed(ipHash: string): Promise<boolean> {
  const sender = await takeToken(PER_SENDER, ipHash);
  if (sender === false) return false;
  const everyone = sender && (await takeToken(EVERYONE, "all"));
  if (typeof everyone === "boolean") return everyone;

  // Redis is down or not set up: count the saved messages instead.
  const [fromSender, fromEveryone] = await Promise.all([
    countMessages(
      secondsAgo(PER_SENDER.burst * PER_SENDER.refillSeconds),
      ipHash,
    ),
    countMessages(secondsAgo(DAY)),
  ]);
  return fromSender < PER_SENDER.burst && fromEveryone < EVERYONE.burst;
}

/**
 * Saves a message from the contact form. Once it is saved nothing is lost, so
 * the caller can send the email afterwards with `emailMessage`.
 * The id is null for a bot, which is told that everything went well.
 */
export async function receiveMessage(
  input: ContactInput,
  ip: string,
): Promise<Result<{ id: string | null }, ContactField>> {
  if (input.website !== "") return { ok: true, data: { id: null } };

  try {
    const ipHash = hashIp(ip);

    if (!(await isAllowed(ipHash))) {
      return {
        ok: false,
        error: {
          code: "RATE_LIMITED",
          message:
            "Too many messages for now. Try again later, or use one of the direct addresses.",
        },
      };
    }

    const { id } = await createMessage({
      name: input.name,
      email: input.email,
      scope: input.scope,
      body: input.message,
      ipHash,
    });
    return { ok: true, data: { id } };
  } catch (error) {
    console.error("[contact] message not saved:", error);
    return {
      ok: false,
      error: {
        code: "UPSTREAM",
        message:
          "Your message was not sent because of a problem on this site. Try again, or use one of the direct addresses.",
      },
    };
  }
}

function toEmail({ id, name, email, scope, body, createdAt }: ContactMessage) {
  const label = contactScopes.find(({ value }) => value === scope)?.label;
  return {
    subject: `[${label}] Message from ${name}`,
    text: `From: ${name} <${email}>\nAbout: ${label}\nSent: ${createdAt.toISOString()}\n\n${body}`,
    replyTo: email,
    idempotencyKey: `contact/${id}`,
  };
}

/** Emails a saved message to the owner. A failure is retried by the daily job. */
export async function emailMessage(id: string): Promise<boolean> {
  try {
    const message = await startEmailAttempt(id);
    if (!message) return true;

    try {
      await sendToOwner(toEmail(message));
    } catch (error) {
      console.error(`[contact] email for ${id} failed:`, error);
      await setEmailStatus(id, "FAILED");
      return false;
    }
    await setEmailStatus(id, "SENT");
    return true;
  } catch (error) {
    console.error(`[contact] email state for ${id} not updated:`, error);
    return false;
  }
}

/** The daily job: sends what is still unsent and deletes old messages. */
export async function runContactUpkeep() {
  const unsent = await listUnsentIds({
    // Newer messages may still be on their way.
    createdBefore: secondsAgo(5 * MINUTE),
    maxAttempts: MAX_EMAIL_ATTEMPTS,
    limit: RETRY_BATCH,
  });
  let emailed = 0;
  for (const id of unsent) {
    if (await emailMessage(id)) emailed += 1;
  }

  const cutoff = new Date();
  cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
  const deleted = await deleteMessagesBefore(cutoff);

  return { emailed, failed: unsent.length - emailed, deleted };
}

export type MessageView = "open" | "archived" | "spam";

/** For the owner. The hashed address stays on the server. */
export async function listMessages(actor: Actor, view: MessageView) {
  allow(actor, "owner");
  const messages = await findMessages(view, 100);
  return messages.map(
    ({ id, name, email, scope, body, status, createdAt }) => ({
      id,
      name,
      email,
      scope: contactScopes.find(({ value }) => value === scope)?.label ?? scope,
      body,
      status,
      createdAt,
    }),
  );
}

export async function setMessageStatus(
  actor: Actor,
  { id, status }: { id: string; status: MessageStatus },
): Promise<Result<null>> {
  allow(actor, "owner");
  return (await saveMessageStatus(id, status))
    ? { ok: true, data: null }
    : fail("NOT_FOUND", "This message no longer exists.");
}
