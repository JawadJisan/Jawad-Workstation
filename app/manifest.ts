import type { MetadataRoute } from "next";

import { site } from "@/content/site";
import { themeColors } from "@/lib/utils/theme-colors";

/** What a phone shows when the site is put on the home screen. */
export default function manifest(): MetadataRoute.Manifest {
  const ground = themeColors()("surface-lowest");
  return {
    name: `${site.fullName} · ${site.name}`,
    short_name: site.fullName,
    description: site.description,
    start_url: "/",
    display: "browser",
    background_color: ground,
    theme_color: ground,
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/brand/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
