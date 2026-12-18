import type { Metadata } from "next";

import { NoteEditor } from "@/components/dashboard/note-editor";
import { Panel } from "@/components/dashboard/panel";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { requireOwner } from "@/server/auth/owner";
import { listWorkstreams } from "@/server/services/workstreams";

export const metadata: Metadata = { title: "New note" };
export const instant = false;

export default async function NewNotePage({
  searchParams,
}: PageProps<"/dashboard/notes/new">) {
  const owner = await requireOwner();
  const { workstream } = await searchParams;
  const areas = await listWorkstreams(owner);

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name="Notes.new" />}
          title="New note"
          text="Write in Markdown. Nothing is saved until you create it."
        />
      </div>
      <Panel title="EDITOR">
        <NoteEditor
          key={String(workstream)}
          areas={areas}
          workstreamId={typeof workstream === "string" ? workstream : undefined}
        />
      </Panel>
    </div>
  );
}
