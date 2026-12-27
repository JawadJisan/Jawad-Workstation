import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { columns, container, stickyAside } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { Window } from "@/components/ui/window";
import { degree, type Milestone, milestones } from "@/content/profile";
import { NO_SUMMARY } from "@/content/projects";
import { site, TODO } from "@/content/site";
import { toolGroups } from "@/content/tools";
import { listPublicProjects } from "@/server/services/public-projects";

export const metadata: Metadata = {
  title: "CV",
  description: "Jawad's CV: experience, education, projects and skills.",
};

const work = milestones.filter((item) => item.kind === "work");
const study = [...milestones.filter((item) => item.kind === "study"), degree];

export default async function CvPage() {
  const projects = await listPublicProjects();

  return (
    <>
      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-6`}>
          <PageIntro
            eyebrow={
              <div className="flex flex-wrap items-center justify-between gap-4">
                <SectionLabel
                  name="Curriculum_Vitae"
                  command={`${site.prompt}:~$ cv`}
                />
                {/* Becomes a download link once the PDF exists. */}
                <button
                  type="button"
                  disabled
                  className={`${buttonStyles("quiet", "xs")} disabled:pointer-events-none`}
                >
                  PDF not ready yet
                </button>
              </div>
            }
            title={
              <>
                Jawad {"//"}{" "}
                <span className="whitespace-nowrap">Full-Stack</span> Developer
              </>
            }
            text={`${TODO}: two sentences on what you do, what you are looking for and when you are available.`}
          />
        </div>
      </section>

      <section className="bg-surface-dim/90">
        <div className={columns}>
          <div className="flex min-w-0 flex-col gap-8 lg:col-span-8">
            <CvSection number="01" title="Experience">
              {work.map((item, index) => (
                <Entry key={item.title} item={item} active={index === 0} />
              ))}
            </CvSection>
            <CvSection number="02" title="Education">
              {study.map((item) => (
                <Entry key={item.title} item={item} />
              ))}
            </CvSection>
            <CvSection number="03" title="Projects">
              {projects.map((project) => (
                <Card key={project.slug} className="gap-2 p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-title-lg">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="after:absolute after:inset-0 after:rounded-md"
                      >
                        {project.name}
                      </Link>
                    </h3>
                    <span className="font-mono text-label-sm text-neuron">
                      {project.stack.join(" • ")}
                    </span>
                  </div>
                  <p className="text-body-md text-pretty text-muted">
                    {project.summary || NO_SUMMARY}
                  </p>
                </Card>
              ))}
            </CvSection>
          </div>
          <aside className={`${stickyAside} lg:col-span-4`}>
            <Window
              plain
              accent
              title="SKILLS_MATRIX"
              footer={
                <Link href="/contact" className={buttonStyles("primary", "sm")}>
                  ./ssh_jawad
                </Link>
              }
            >
              <div className="flex flex-col gap-4 p-4 md:p-6">
                <h2 className="sr-only">Skills</h2>
                {toolGroups.map((group) => (
                  <div key={group.title} className="flex flex-col gap-1">
                    <h3 className="font-mono text-label-sm text-signal">
                      {group.title}
                    </h3>
                    <p className="font-mono text-label-sm text-text">
                      {group.tools.map(({ name }) => name).join(", ")}
                    </p>
                  </div>
                ))}
              </div>
            </Window>
          </aside>
        </div>
      </section>
    </>
  );
}

type CvSectionProps = { number: string; title: string; children: ReactNode };

function CvSection({ number, title, children }: CvSectionProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-line pb-1">
        <span
          aria-hidden="true"
          className="font-mono text-label-md text-neuron"
        >
          {number} {"//"}
        </span>
        <h2 className="font-display text-headline-md text-signal">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Entry({ item, active }: { item: Milestone; active?: boolean }) {
  return (
    <Card active={active} className="gap-2 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3
          className={`font-display text-title-lg ${active ? "text-signal" : ""}`}
        >
          {item.title}
        </h3>
        <span className="font-mono text-label-sm text-neuron">
          {item.period}
        </span>
      </div>
      <p className="font-mono text-label-sm text-muted">{item.org}</p>
      <p className="text-body-md text-pretty text-muted">{item.body}</p>
    </Card>
  );
}
