import type { Metadata } from "next";
import Link from "next/link";

import { signOut } from "@/actions/auth";
import { ActionButton } from "@/components/dashboard/action-button";
import { StepUpProvider } from "@/components/dashboard/step-up";
import { PrivateShell } from "@/components/shell/private-shell";
import { requireOwner } from "@/server/auth/owner";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Rendered for every request, so its scripts get the nonce from proxy.ts.
export const instant = false;

const links = [
  { label: "~/dashboard", href: "/dashboard" },
  { label: "~/tasks", href: "/dashboard/tasks" },
  { label: "~/projects", href: "/dashboard/projects" },
  { label: "~/workstreams", href: "/dashboard/workstreams" },
  { label: "~/notes", href: "/dashboard/notes" },
  { label: "~/messages", href: "/dashboard/messages" },
  { label: "~/security", href: "/dashboard/settings/security" },
] as const;

export default async function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  // Every page checks again: this layout doesn't run when moving between them.
  await requireOwner();
  return (
    <StepUpProvider>
      <PrivateShell
        nav={
          <nav
            aria-label="Dashboard"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {links.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="font-mono text-label-md text-muted hover:text-signal"
              >
                {label}
              </Link>
            ))}
            <ActionButton action={signOut} goTo="/login">
              sign out
            </ActionButton>
          </nav>
        }
      >
        {children}
      </PrivateShell>
    </StepUpProvider>
  );
}
