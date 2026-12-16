import { Analytics } from "@vercel/analytics/next";

import { SiteShell } from "@/components/shell/site-shell";

// Every public page is built ahead of time. The build fails if one starts to
// need a server per request, and unknown addresses answer with a real 404.
export const ensureStatic = "navigation";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteShell>{children}</SiteShell>
      {/* Only here, so the private pages in v2 are never counted. Vercel serves
          the script, so it would fail anywhere else. */}
      {process.env.VERCEL ? <Analytics /> : null}
    </>
  );
}
