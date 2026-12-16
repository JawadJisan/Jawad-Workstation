import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/utils/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: ["/api/", "/dashboard"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
