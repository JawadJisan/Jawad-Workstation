import "server-only";

import { parseCookies } from "better-auth/cookies";
import { cookies } from "next/headers";

import { siteUrl } from "@/lib/utils/site-url";
import { ENROLMENT_SECONDS } from "@/server/services/recovery";

import { auth } from "./config";

const ENROLMENT = "enrolment";

/**
 * Carries an enrolment code to the two registration endpoints. A cookie and not
 * the address, because addresses end up in logs.
 */
export async function setEnrolmentCookie(code: string) {
  (await cookies()).set(ENROLMENT, code, {
    httpOnly: true,
    secure: siteUrl.startsWith("https:"),
    sameSite: "strict",
    path: "/api/auth/passkey",
    maxAge: ENROLMENT_SECONDS,
  });
}

export function readEnrolmentCookie(headers: Headers): string | undefined {
  return parseCookies(headers.get("cookie") ?? "").get(ENROLMENT);
}

/** The session itself is deleted in the database. */
export async function clearSessionCookie() {
  const { name, attributes } = (await auth().$context).authCookies.sessionToken;
  (await cookies()).set(name, "", {
    httpOnly: true,
    secure: attributes.secure,
    path: attributes.path,
    maxAge: 0,
  });
}
