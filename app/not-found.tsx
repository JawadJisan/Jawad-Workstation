import type { Metadata } from "next";

import { NotFoundContent } from "@/components/shell/not-found-content";
import { SiteShell } from "@/components/shell/site-shell";

export const metadata: Metadata = { title: "404" };

/** For addresses that match no route. No layout wraps it, so it brings the shell. */
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundContent />
    </SiteShell>
  );
}
