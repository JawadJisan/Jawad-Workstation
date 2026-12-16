import path from "node:path";

import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { deployedEnv, parseEnv } from "./lib/schemas/env";

const isDev = process.env.NODE_ENV === "development";

/**
 * Static pages can't carry a nonce, so inline scripts are allowed here. The
 * private pages in v2 get a stricter policy with nonces. See docs/adr.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // React needs eval for its error overlay in development only.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers: () => [{ source: "/:path*", headers: securityHeaders }],
};

// Turbopack needs plugins named by string. The order matters: the outline
// plugin adds fields to the frontmatter that the last plugin then exports.
const withMDX = createMDX({
  options: {
    remarkPlugins: [
      "remark-frontmatter",
      path.join(process.cwd(), "lib/mdx/remark-outline.mjs"),
      "remark-mdx-frontmatter",
    ],
  },
});

export default function config(phase: string): NextConfig {
  // Stop a build with a missing secret here, not at the first visitor.
  if (phase === PHASE_PRODUCTION_BUILD) parseEnv(deployedEnv, process.env);
  return withMDX(nextConfig);
}
