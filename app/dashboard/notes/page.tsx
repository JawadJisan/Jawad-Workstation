import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { NoteLinks } from "@/components/dashboard/note-links";
import { Empty, Panel } from "@/components/dashboard/panel";
import { ViewLinks } from "@/components/dashboard/view-links";
import { buttonStyles } from "@/components/ui/button";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { TextField } from "@/components/ui/text-field";
import { requireOwner } from "@/server/auth/owner";
import { listNotes } from "@/server/services/notes";

export const metadata: Metadata = { title: "Notes" };
export const instant = false;

export default async function NotesPage({
  searchParams,
}: PageProps<"/dashboard/notes">) {
  const owner = await requireOwner();
  const { q, view } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const archived = view === "archived";
  const notes = await listNotes(owner, { search, archived });

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name="Notes.list" command="grep -i notes" />}
          title="Notes"
          text="Markdown notes, on their own or attached to a workstream or project."
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ViewLinks
            label="Note views"
            current={archived ? "archived" : "current"}
            views={[
              { value: "current", label: "current", href: "/dashboard/notes" },
              {
                value: "archived",
                label: "archived",
                href: "/dashboard/notes?view=archived",
              },
            ]}
          />
          <Link
            href="/dashboard/notes/new"
            className={buttonStyles("primary", "md")}
          >
            ./new_note
          </Link>
        </div>
      </div>
      <Panel title="NOTES">
        <Form
          action="/dashboard/notes"
          className="grid items-end gap-4 sm:grid-cols-[1fr_auto]"
        >
          {archived ? (
            <input type="hidden" name="view" value="archived" />
          ) : null}
          <TextField
            label="SEARCH"
            name="q"
            type="search"
            required={false}
            maxLength={200}
            defaultValue={search}
          />
          <button type="submit" className={buttonStyles("outline", "md")}>
            ./search
          </button>
        </Form>
        {notes.length ? (
          <NoteLinks notes={notes} />
        ) : (
          <Empty>{search ? "Nothing found." : "No notes here."}</Empty>
        )}
      </Panel>
    </div>
  );
}
