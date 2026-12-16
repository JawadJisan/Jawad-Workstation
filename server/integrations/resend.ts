import "server-only";

import { Resend } from "resend";

import { env } from "@/server/env";

type Email = {
  subject: string;
  text: string;
  replyTo: string;
  /** Resend sends only one email per key within 24 hours. */
  idempotencyKey: string;
};

/** Emails the owner. Throws when Resend doesn't accept the email. */
export async function sendToOwner({ idempotencyKey, ...email }: Email) {
  const { RESEND_API_KEY, CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL } = env();

  // Only possible on a development machine: see lib/schemas/env.ts.
  if (!RESEND_API_KEY) {
    console.info("[email] no RESEND_API_KEY, not sent:", email);
    return;
  }

  const { error } = await new Resend(RESEND_API_KEY).emails.send(
    { from: CONTACT_FROM_EMAIL, to: CONTACT_TO_EMAIL, ...email },
    { idempotencyKey },
  );
  if (error) throw new Error(`Resend: ${error.name}: ${error.message}`);
}
