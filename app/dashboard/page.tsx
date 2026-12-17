import type { Metadata } from "next";
import Link from "next/link";

import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { requireOwner } from "@/server/auth/owner";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

export default async function DashboardPage() {
  await requireOwner();
  return (
    <div className={`${container} flex flex-col gap-4`}>
      <PageIntro
        eyebrow={<SectionLabel name="Dashboard.home" />}
        title="Command center"
        text="You are signed in. Tasks, projects and messages arrive with the next modules."
      />
      <Link
        href="/dashboard/settings/security"
        className="self-start font-mono text-label-md text-neuron hover:text-signal"
      >
        Passkeys, sessions and backup codes
      </Link>
    </div>
  );
}
