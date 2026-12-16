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
import { projects } from "@/content/projects";

type Props = PageProps<"/projects/[slug]">;

// The whole page depends on the address, so there is no shared part to show
// first. The pages are static files, which keeps navigation quick anyway.
export const instant = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

async function findProject(params: Props["params"]) {
  const { slug } = await params;
  return projects.find((project) => project.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findProject(params);
  return { title: project.name, description: project.summary };
}

export default async function ProjectPage({ params }: Props) {
  const project = await findProject(params);
  const { Content, repo, live } = project;
  const stack = project.stack.join(" • ");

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
                <Tag tone="neuron">{project.tag}</Tag>
                <span>UPDATED: {project.updated}</span>
              </div>
            }
            title={project.name}
            text={project.summary}
          />
          <StatTiles
            className="grid-cols-1 gap-4 pt-2 sm:grid-cols-3"
            stats={[
              { label: "ROLE", value: project.role, tone: "signal" },
              { label: "STACK", value: stack, tone: "neuron" },
              { label: "LIVE", value: live ? "yes" : "not yet", tone: "text" },
            ]}
          />
        </div>
      </section>

      <section className="bg-surface-dim/90">
        <div className={columns}>
          <article className="flex min-w-0 flex-col gap-4 lg:col-span-8">
            <Content />
          </article>
          <ArticleSidebar
            title="README.md // OUTLINE"
            status={`${project.outline.length} SECTIONS`}
            outline={project.outline}
            rows={[
              { label: "STACK", value: stack },
              {
                label: "REPO",
                value: repo ? <ExternalLink href={repo} /> : "not linked yet",
                tone: "neuron",
              },
              {
                label: "LIVE",
                value: live ? <ExternalLink href={live} /> : "not linked yet",
                tone: "neuron",
              },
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

function ExternalLink({ href }: { href: string }) {
  return (
    <a href={href} className="underline-offset-4 hover:underline">
      {href.replace(/^https?:\/\//, "")}
    </a>
  );
}
