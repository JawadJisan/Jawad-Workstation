import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleSidebar } from "@/components/shell/article-sidebar";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { CopyButton } from "@/components/shell/copy-button";
import { buttonStyles } from "@/components/ui/button";
import { CopyIcon } from "@/components/ui/icons";
import { columns, container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { StatTiles } from "@/components/ui/stat-tiles";
import { Tag } from "@/components/ui/tag";
import { caseStudies, NO_SUMMARY } from "@/content/projects";
import { NO_ENTRIES } from "@/content/site";
import { decodeParam } from "@/lib/utils/slug";
import {
  getPublicProject,
  listPublicProjects,
} from "@/server/services/public-projects";

type Props = PageProps<"/projects/[slug]">;

// The whole page depends on the address, so there is no shared part to show
// first. The pages are static files, which keeps navigation quick anyway.
export const instant = false;

export async function generateStaticParams() {
  const projects = await listPublicProjects();
  // The build needs at least one entry. This one leads to the 404 page.
  if (projects.length === 0) return [{ slug: NO_ENTRIES }];
  return projects.map(({ slug }) => ({ slug }));
}

async function findProject(params: Props["params"]) {
  const slug = decodeParam((await params).slug);
  return (await getPublicProject(slug)) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findProject(params);
  return { title: project.name, description: project.summary || undefined };
}

export default async function ProjectPage({ params }: Props) {
  const project = await findProject(params);
  const caseStudy = caseStudies.find(({ slug }) => slug === project.slug);
  const stack = project.stack.join(" • ");
  const linksByKind = [...Map.groupBy(project.links, ({ kind }) => kind)];
  const repo = project.links.find(({ kind }) => kind === "REPO")?.url;

  return (
    <>
      <Breadcrumbs
        parent={{ label: "~/projects", href: "/projects" }}
        trail={[project.slug, "README.md"]}
      >
        {repo ? (
          <CopyButton
            text={`git clone ${repo}`}
            className={buttonStyles("secondary", "xs")}
          >
            <CopyIcon width="15" height="15" />
            git clone {project.slug}
          </CopyButton>
        ) : null}
      </Breadcrumbs>

      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-6`}>
          <PageIntro
            eyebrow={
              <div className="flex flex-wrap items-center gap-2 font-mono text-label-sm text-muted">
                <Tag tone="solid">{project.status}</Tag>
                <Tag tone="neuron">{project.type}</Tag>
                <span>UPDATED: {project.updated}</span>
              </div>
            }
            title={project.name}
            text={project.summary || NO_SUMMARY}
          />
          <StatTiles
            className="grid-cols-1 gap-4 pt-2 sm:grid-cols-3"
            stats={[
              {
                label: "ROLE",
                value: project.role ?? "",
                tone: "signal" as const,
              },
              { label: "STACK", value: stack, tone: "neuron" as const },
              {
                label: "LIVE",
                value: project.links.some(({ kind }) => kind === "LIVE")
                  ? "yes"
                  : "not yet",
                tone: "text" as const,
              },
              // An empty fact is left out.
            ].filter(({ value }) => value)}
          />
        </div>
      </section>

      <section className="bg-surface-dim/90">
        <div className={columns}>
          <article className="flex min-w-0 flex-col gap-4 lg:col-span-8">
            {caseStudy ? (
              <caseStudy.Content />
            ) : (
              <p className="text-body-lg text-pretty text-muted">
                There is no case study for this project yet.
              </p>
            )}
          </article>
          <ArticleSidebar
            title="README.md // OUTLINE"
            status={`${caseStudy?.outline.length ?? 0} SECTIONS`}
            outline={caseStudy?.outline ?? []}
            rows={[
              ...(stack ? [{ label: "STACK", value: stack }] : []),
              ...linksByKind.map(([kind, links]) => ({
                label: kind,
                value: (
                  <span className="flex flex-col gap-1">
                    {links.map(({ url, label }) => (
                      <a
                        key={url}
                        href={url}
                        className="break-all underline-offset-4 hover:underline"
                      >
                        {label ?? url.replace(/^https:\/\//, "")}
                      </a>
                    ))}
                  </span>
                ),
                tone: "neuron" as const,
              })),
              { label: "UPDATED", value: project.updated },
            ]}
            footer={
              <Link href="/projects" className={buttonStyles("primary", "sm")}>
                ← All Projects
              </Link>
            }
          />
        </div>
      </section>
    </>
  );
}
