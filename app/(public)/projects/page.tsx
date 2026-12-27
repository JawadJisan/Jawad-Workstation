import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileIcon, FolderIcon } from "@/components/ui/icons";
import { KeyValues } from "@/components/ui/key-values";
import { columns, container, stickyAside } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { StatTiles } from "@/components/ui/stat-tiles";
import { Tag } from "@/components/ui/tag";
import { Window } from "@/components/ui/window";
import { COMING_SOON_SLOTS, NO_SUMMARY } from "@/content/projects";
import { site } from "@/content/site";
import { pad } from "@/lib/utils/format";
import { listPublicProjects } from "@/server/services/public-projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Case studies of the projects Jawad has built.",
};

type Project = Awaited<ReturnType<typeof listPublicProjects>>[number];

const isLive = (project: Project) =>
  project.links.some(({ kind }) => kind === "LIVE");

export default async function ProjectsPage() {
  const projects = await listPublicProjects();
  const latest = projects.at(0);
  const stats = [
    { label: "ENTRIES", value: pad(projects.length), tone: "signal" },
    {
      label: "LIVE",
      value: pad(projects.filter(isLive).length),
      tone: "neuron",
    },
    { label: "QUEUED", value: pad(COMING_SOON_SLOTS), tone: "text" },
  ] as const;

  return (
    <>
      <section className="border-b border-line">
        <div
          className={`${container} grid grid-cols-1 items-end gap-8 lg:grid-cols-12`}
        >
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
            <PageIntro
              eyebrow={
                <SectionLabel
                  name="Modules.fs"
                  command={`${site.prompt}:~/projects$ ls -la`}
                />
              }
              title="Projects and case studies"
              text="Each entry opens like a README: the problem, the stack, my role, how it works and what I learned."
            />
          </div>
          <StatTiles
            stats={stats}
            className="grid-cols-3 gap-2 lg:col-span-4"
          />
        </div>
      </section>

      <section className="bg-surface-dim/90">
        <div className={columns}>
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-8">
            <h2 className="sr-only">All projects</h2>
            {projects.map((project, index) => (
              <Card
                key={project.slug}
                active={index === 0}
                className="gap-2 p-4 md:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-label-sm text-muted">
                    <span aria-hidden="true">drwxr-xr-x </span>
                    {project.updated}
                  </p>
                  <Tag tone={isLive(project) ? "solid" : "neuron"}>
                    {project.status}
                  </Tag>
                </div>
                <h3
                  className={`flex items-center gap-2 font-display text-headline-md ${index === 0 ? "text-signal" : ""}`}
                >
                  <FolderIcon className="shrink-0 text-signal" />
                  <Link
                    href={`/projects/${project.slug}`}
                    className="after:absolute after:inset-0 after:rounded-md"
                  >
                    {project.name}
                    <span aria-hidden="true">/</span>
                  </Link>
                </h3>
                <p className="text-body-md text-pretty text-muted">
                  {project.summary || NO_SUMMARY}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/40 pt-1 font-mono text-label-sm">
                  <span className="text-neuron">
                    {project.stack.join(" • ")}
                  </span>
                  <span aria-hidden="true" className="text-signal">
                    cat README.md →
                  </span>
                </div>
              </Card>
            ))}
            {Array.from({ length: COMING_SOON_SLOTS }, (_, index) => (
              <Card key={index} className="gap-2 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-label-sm text-muted">
                    <span aria-hidden="true">---------- </span>
                    not started
                  </p>
                  <Tag>QUEUED</Tag>
                </div>
                <h3 className="flex items-center gap-2 font-display text-headline-md">
                  <FileIcon className="shrink-0 text-neuron" />
                  Coming soon
                </h3>
                <p className="text-body-md text-pretty text-muted">
                  This slot is waiting for the next project.
                </p>
              </Card>
            ))}
          </div>
          {latest ? (
            <aside className={`${stickyAside} lg:col-span-4`}>
              <Window
                accent
                title={`cat ${latest.slug}/README.md`}
                footer={
                  <Link
                    href={`/projects/${latest.slug}`}
                    className={buttonStyles("primary", "sm")}
                  >
                    ./open_readme
                  </Link>
                }
              >
                <div className="flex flex-col gap-4 p-4 md:p-6">
                  <KeyValues
                    divided
                    rows={[
                      {
                        label: "STATUS",
                        value: latest.status,
                        tone: "signal" as const,
                      },
                      { label: "ROLE", value: latest.role },
                      {
                        label: "STACK",
                        value: latest.stack.join(" • "),
                        tone: "neuron" as const,
                      },
                      { label: "UPDATED", value: latest.updated },
                      // An empty fact is left out.
                    ].filter(({ value }) => value)}
                  />
                  <div className="flex flex-col gap-1 rounded-sm border border-line/60 bg-surface-low p-4">
                    <p className="font-mono text-label-sm text-signal">
                      # {latest.name}
                    </p>
                    <p className="text-body-md text-pretty text-muted">
                      {latest.summary || NO_SUMMARY}
                    </p>
                  </div>
                </div>
              </Window>
            </aside>
          ) : null}
        </div>
      </section>
    </>
  );
}
