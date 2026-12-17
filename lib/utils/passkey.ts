import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";

import { fail, type Result } from "./result";

const BASE = "/api/auth/passkey";

const messages: Record<string, string> = {
  STEP_UP_REQUIRED: "Enter a code to continue.",
  ENROLMENT_REQUIRED: "Your code is used or expired. Start again.",
  RATE_LIMITED: "Too many tries. Wait a minute.",
};

async function call(path: string, body?: object): Promise<Result<unknown>> {
  const response = await fetch(`${BASE}/${path}`, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data: unknown = await response.json().catch(() => null);
  if (response.ok) return { ok: true, data };

  const code =
    typeof data === "object" && data && "error" in data
      ? String(data.error)
      : "";
  return fail(
    code === "STEP_UP_REQUIRED" ? code : "UPSTREAM",
    messages[code] ?? "This passkey was not accepted.",
  );
}

/** Gets a challenge, lets the device sign it, and sends the answer back. */
async function ceremony(
  optionsPath: string,
  sign: (options: never) => Promise<object>,
  verifyPath: string,
  extra?: object,
): Promise<Result<null>> {
  try {
    const options = await call(optionsPath);
    if (!options.ok) return options;
    const response = await sign(options.data as never);
    const verified = await call(verifyPath, { response, ...extra });
    return verified.ok ? { ok: true, data: null } : verified;
  } catch {
    // The browser gives the same vague error for "cancelled" and "no passkey".
    return fail("UPSTREAM", "Cancelled, or this device has no passkey here.");
  }
}

export const signInWithPasskey = () =>
  ceremony(
    "generate-authenticate-options",
    (optionsJSON) => startAuthentication({ optionsJSON }),
    "verify-authentication",
  );

export const registerPasskey = (name: string) =>
  ceremony(
    "generate-register-options",
    (optionsJSON) => startRegistration({ optionsJSON }),
    "verify-registration",
    { name },
  );
