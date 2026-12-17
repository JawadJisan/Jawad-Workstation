import "server-only";

import { randomUUID } from "node:crypto";

import { sendToOwner } from "@/server/integrations/resend";

/** Emails the owner about something important. A failure is only logged. */
export async function alertOwner(subject: string, text: string) {
  try {
    await sendToOwner({
      subject: `[neural_shell] ${subject}`,
      text: `${text}\n\nTime: ${new Date().toISOString()}\nIf this wasn't you, run "pnpm owner:enrol" and register a new passkey. That ends every session.`,
      idempotencyKey: `alert/${randomUUID()}`,
    });
  } catch (error) {
    console.error(`[alert] "${subject}" not sent:`, error);
  }
}
