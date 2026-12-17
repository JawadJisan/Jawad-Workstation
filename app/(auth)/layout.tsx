import type { Metadata } from "next";
import { connection } from "next/server";

import { PrivateShell } from "@/components/shell/private-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Rendered for every request, with nothing prepared ahead of time. Otherwise
// its scripts would miss the nonce from proxy.ts and the browser would block
// them.
export const instant = false;

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  await connection();
  return <PrivateShell>{children}</PrivateShell>;
}
