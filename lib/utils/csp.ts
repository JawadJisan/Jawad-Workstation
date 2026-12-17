const isDev = process.env.NODE_ENV === "development";

/** Everything but the scripts is the same for public and private pages. */
export function contentSecurityPolicy(scripts: string): string {
  return [
    "default-src 'self'",
    // React needs eval for its error overlay in development only.
    `script-src 'self' ${scripts}${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}
