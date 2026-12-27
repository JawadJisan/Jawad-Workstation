import type { Metadata } from "next";
import Link from "next/link";

import { Empty, Panel } from "@/components/dashboard/panel";
import { ProjectList } from "@/components/dashboard/project-list";
import { ViewLinks } from "@/components/dashboard/view-links";
import { buttonStyles } from "@/components/ui/button";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { requireOwner } from "@/server/auth/owner";
import { listProjects } from "@/server/services/projects";

export const metadata: Metadata = { title: "Projects" };
export const instant = false;

export default async function ProjectsPage({
  searchParams,
}: PageProps<"/dashboard/projects">) {
  const owner = await requireOwner();
  const archived = (await searchParams).view === "archived";
  const projects = await listProjects(owner, { archived });

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name="Projects.list" command="ls projects" />}
          title="Projects"
          text="Everything you build. A project stays private until you publish it."
        />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ViewLinks
            label="Project views"
            current={archived ? "archived" : "current"}
            views={[
              {
                value: "current",
                label: "current",
                href: "/dashboard/projects",
              },
              {
                value: "archived",
                label: "archived",
                href: "/dashboard/projects?view=archived",
              },
            ]}
          />
          <Link
            href="/dashboard/projects/new"
            className={buttonStyles("primary", "md")}
          >
            ./new_project
          </Link>
        </div>
      </div>
      <Panel title="PROJECTS">
        {projects.length ? (
          <ProjectList projects={projects} />
        ) : (
          <Empty>No projects here.</Empty>
        )}
      </Panel>
    </div>
  );
}
