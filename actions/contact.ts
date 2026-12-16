"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";

import { type ContactField, contactInput } from "@/lib/schemas/contact";
import type { Failure } from "@/lib/utils/result";
import { emailMessage, receiveMessage } from "@/server/services/contact";

export type ContactFormState =
  | { status: "idle" }
  | { status: "sent" }
  | {
      status: "failed";
      error: Failure<ContactField>;
      /** What the visitor typed, so the form can show it again. */
      values: Partial<Record<ContactField, string>>;
    };

export async function sendMessage(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // Only text: an upload in one of these fields is dropped.
  const values: Record<string, string> = Object.fromEntries(
    Object.keys(contactInput.shape).flatMap((key) => {
      const value = formData.get(key);
      return typeof value === "string" ? [[key, value]] : [];
    }),
  );

  const input = contactInput.safeParse(values);
  if (!input.success) {
    const { fieldErrors } = z.flattenError(input.error);
    return {
      status: "failed",
      error: {
        code: "VALIDATION",
        message: "Check the marked fields.",
        fields: {
          name: fieldErrors.name?.[0],
          email: fieldErrors.email?.[0],
          scope: fieldErrors.scope?.[0],
          message: fieldErrors.message?.[0],
        },
      },
      values,
    };
  }

  // Vercel sets this header itself, so a visitor can't choose the value.
  const forwarded = (await headers()).get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "unknown";

  const result = await receiveMessage(input.data, ip);
  if (!result.ok) return { status: "failed", error: result.error, values };

  const { id } = result.data;
  if (id) after(() => emailMessage(id));
  return { status: "sent" };
}
