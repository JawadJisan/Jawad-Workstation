import { auth } from "@/server/auth/config";
import { visitorFrom } from "@/server/auth/visitor";
import { checkSignInLimit, recordFailedSignIn } from "@/server/services/auth";

const SIGN_IN = "/api/auth/passkey/verify-authentication";

/**
 * The only Better Auth endpoints anyone can reach. A list of allowed paths and
 * not of forbidden ones, so an update of the library can't open a new one.
 */
const ALLOWED = new Set([
  "GET /api/auth/passkey/generate-authenticate-options",
  `POST ${SIGN_IN}`,
  "GET /api/auth/passkey/generate-register-options",
  "POST /api/auth/passkey/verify-registration",
]);

/** Our own codes may be shown. Every other message stays here. */
async function errorCode(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  const message =
    typeof body === "object" && body && "message" in body ? body.message : null;
  return message === "STEP_UP_REQUIRED" || message === "ENROLMENT_REQUIRED"
    ? message
    : "FAILED";
}

async function handle(request: Request) {
  const { pathname } = new URL(request.url);
  if (!ALLOWED.has(`${request.method} ${pathname}`)) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const visitor = visitorFrom(request.headers);
  if (!(await checkSignInLimit(visitor))) {
    return Response.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const response = await auth().handler(request);
  const { status } = response;
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.delete("Content-Length");

  if (!response.ok) {
    if (pathname === SIGN_IN) await recordFailedSignIn(visitor);
    const error = await errorCode(response);
    return Response.json({ error }, { status, headers });
  }
  if (request.method === "GET") {
    return new Response(response.body, { status, headers });
  }
  // Better Auth answers with the session token, which scripts on the page must
  // never see. The cookie is all the browser needs.
  return Response.json({ ok: true }, { status, headers });
}

export { handle as GET, handle as POST };
