import { z } from "zod";

import { contactScopes } from "./contact-scopes";

export const contactInput = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Use 80 characters or fewer.")
    // The name goes into the email subject, which has to be one line.
    .regex(/^\P{Cc}*$/u, "Remove the special characters."),
  email: z
    .string()
    .trim()
    .max(254, "Use 254 characters or fewer.")
    .pipe(z.email("Enter an email address like you@example.com.")),
  scope: z.enum(
    contactScopes.map((scope) => scope.value),
    "Choose one of the options.",
  ),
  message: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters.")
    .max(2000, "Use 2,000 characters or fewer."),
  /** Honeypot: hidden from people, so only bots fill it in. */
  website: z.string().default(""),
});

export type ContactInput = z.infer<typeof contactInput>;
export type ContactField = Exclude<keyof ContactInput, "website">;
