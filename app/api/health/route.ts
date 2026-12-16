/**
 * For uptime checks. It must not use the database: frequent checks would keep
 * Neon awake and use up the free compute hours. The daily job covers that.
 */
export function GET() {
  return Response.json({ status: "ok" });
}
