import type { Metadata } from "next";
import Link from "next/link";

import { createWorkstream } from "@/actions/workstreams";
import { ActionForm } from "@/components/dashboard/action-form";
import { Empty, Panel } from "@/components/dashboard/panel";
import { ViewLinks } from "@/components/dashboard/view-links";
import { WorkstreamFields } from "@/components/dashboard/workstream-fields";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { requireOwner } from "@/server/auth/owner";
import { listWorkstreams } from "@/server/services/workstreams";

export const metadata: Metadata = { title: "Workstreams" };
export const instant = false;

export default async function WorkstreamsPage({
  searchParams,
}: PageProps<"/dashboard/workstreams">) {
  const owner = await requireOwner();
  const archived = (await searchParams).view === "archived";
  const workstreams = await listWorkstreams(owner, { archived });

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name="Workstreams.list" />}
          title="Workstreams"
          text="Ongoing areas such as Master's applications, thesis, freelancing and learning."
        />
        <ViewLinks
          label="Workstream views"
          current={archived ? "archived" : "current"}
          views={[
            {
              value: "current",
              label: "current",
              href: "/dashboard/workstreams",
            },
            {
              value: "archived",
              label: "archived",
              href: "/dashboard/workstreams?view=archived",
            },
          ]}
        />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <Panel title="WORKSTREAMS">
          {workstreams.length ? (
            <ul className="flex flex-col gap-2">
              {workstreams.map(({ id, slug, name, status, openTasks }) => (
                <li key={id} className="border-line/40 pb-2 not-last:border-b">
                  <Link
                    href={`/dashboard/workstreams/${slug}`}
                    className="text-body-md break-words hover:text-signal"
                  >
                    {name}
                  </Link>
                  <p className="font-mono text-label-sm text-muted">
                    {status} · {openTasks} open
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No workstreams here.</Empty>
          )}
        </Panel>
        <Panel title="NEW_WORKSTREAM">
          <ActionForm
            action={createWorkstream}
            submit="./create_workstream"
            clear
          >
            <WorkstreamFields />
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
