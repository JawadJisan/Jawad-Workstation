import path from "node:path";

import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { parseEnv } from "./lib/schemas/env";
import { contentSecurityPolicy } from "./lib/utils/csp";

const securityHeaders = [
  // Static pages can't carry a nonce, so inline scripts are allowed here. The
  // private pages get a stricter policy in proxy.ts. See docs/adr/0003.
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy("'unsafe-inline'"),
  },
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
  if (phase === PHASE_PRODUCTION_BUILD) parseEnv(process.env);
  return withMDX(nextConfig);
}
