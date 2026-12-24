import type { Metadata } from "next";
import { Host_Grotesk, Space_Mono } from "next/font/google";

import { site } from "@/content/site";
import { siteUrl } from "@/lib/utils/site-url";

import "./globals.css";

const hostGrotesk = Host_Grotesk({
  variable: "--font-host-grotesk",
  subsets: ["latin"],
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${site.owner} · ${site.name}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  alternates: {
    // Relative, so every page names its own address.
    canonical: "./",
    types: { "application/rss+xml": "/rss.xml" },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${hostGrotesk.variable} ${spaceMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
