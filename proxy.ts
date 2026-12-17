import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

import { contentSecurityPolicy } from "@/lib/utils/csp";

/**
 * Runs before the private pages. The redirect only saves a step: the real check
 * is `requireOwner()` in every page, because this only sees that some cookie
 * exists.
 */
export function proxy(request: NextRequest) {
  if (
    request.nextUrl.pathname.startsWith("/dashboard") &&
    !getSessionCookie(request)
  ) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // A new nonce for each request: only scripts that Next adds itself can run.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = contentSecurityPolicy(`'nonce-${nonce}' 'strict-dynamic'`);

  // Next reads the nonce from the request and puts it on its scripts.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });

  // Replaces the public policy from next.config.ts.
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login/:path*"],
};
