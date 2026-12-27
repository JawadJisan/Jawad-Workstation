import type { Metadata } from "next";

import { Panel } from "@/components/dashboard/panel";
import { ProjectForm } from "@/components/dashboard/project-form";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { requireOwner } from "@/server/auth/owner";

export const metadata: Metadata = { title: "New project" };
export const instant = false;

export default async function NewProjectPage() {
  await requireOwner();
  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name="Projects.new" />}
          title="New project"
          text="It starts private. Its public address is made from this first name and never changes."
        />
      </div>
      <Panel title="FACTS">
        <ProjectForm />
      </Panel>
    </div>
  );
}
