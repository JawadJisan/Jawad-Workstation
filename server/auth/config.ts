import "server-only";

import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";

import { site } from "@/content/site";
import { siteUrl } from "@/lib/utils/site-url";
import { authAdapter } from "@/server/db/auth-adapter";
import { env } from "@/server/env";
import {
  openSession,
  recordNewPasskey,
  recordSignIn,
} from "@/server/services/auth";
import { findEnrolment, finishEnrolment } from "@/server/services/recovery";

import { readEnrolmentCookie } from "./cookies";
import { ownerFrom } from "./owner";
import { visitorFrom } from "./visitor";

const DAY = 24 * 60 * 60;

const refuse = (message: string) => new APIError("FORBIDDEN", { message });

const headersOf = (ctx: { headers?: Headers }) => ctx.headers ?? new Headers();

/**
 * Better Auth does the passkeys and the session cookie, nothing else. Step-up,
 * TOTP, recovery and the idle limit are ours, in server/services. A passkey
 * belongs to the host in `siteUrl`, so preview deployments can't sign in.
 */
const createAuth = () =>
  betterAuth({
    appName: site.name,
    baseURL: siteUrl,
    secret: env().BETTER_AUTH_SECRET,
    database: authAdapter(),
    telemetry: { enabled: false },
    // Our own limits are in app/api/auth.
    rateLimit: { enabled: false },
    // We keep only a keyed hash, in the audit log.
    advanced: { ipAddress: { disableIpTracking: true } },
    session: {
      expiresIn: 7 * DAY,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    databaseHooks: {
      session: { create: { after: (session) => openSession(session.id) } },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (
          ctx.path !== "/passkey/generate-register-options" &&
          ctx.path !== "/passkey/verify-registration"
        ) {
          return;
        }
        // Registering and signing in are always two steps.
        if (ctx.body?.createSession) throw refuse("NOT_ALLOWED");

        const headers = headersOf(ctx);
        const owner = await ownerFrom(headers);
        if (owner) {
          if (!owner.steppedUp) throw refuse("STEP_UP_REQUIRED");
        } else if (!(await findEnrolment(readEnrolmentCookie(headers)))) {
          throw refuse("ENROLMENT_REQUIRED");
        }
      }),
    },
    plugins: [
      passkey({
        rpName: site.name,
        authenticatorSelection: {
          residentKey: "required",
          // Checked on the server too: without a fingerprint, face or PIN the
          // passkey is refused.
          userVerification: "required",
        },
        registration: {
          // The hook above decides instead: a step-up or an enrolment code.
          requireSession: false,
          resolveUser: async ({ ctx }) => {
            const code = readEnrolmentCookie(headersOf(ctx));
            const owner = await findEnrolment(code);
            if (!owner) throw refuse("ENROLMENT_REQUIRED");
            return owner;
          },
          afterVerification: async ({ ctx }) => {
            const headers = headersOf(ctx);
            const owner = await ownerFrom(headers);
            if (!owner) {
              // Two requests with one code: only the first gets a passkey.
              const code = readEnrolmentCookie(headers);
              if (!code || !(await finishEnrolment(code))) {
                throw refuse("ENROLMENT_REQUIRED");
              }
            }
            await recordNewPasskey(
              owner ?? { kind: "visitor" },
              visitorFrom(headers),
            );
          },
        },
        authentication: {
          afterVerification: ({ ctx, clientData }) =>
            recordSignIn(clientData.id, visitorFrom(headersOf(ctx))),
        },
      }),
    ],
  });

let cached: ReturnType<typeof createAuth> | undefined;

/** Created on first use, so a build needs no database. */
export function auth() {
  cached ??= createAuth();
  return cached;
}
