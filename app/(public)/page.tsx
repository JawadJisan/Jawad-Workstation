import Link from "next/link";
import type { ReactNode } from "react";

import { ContactForm } from "@/components/shell/contact-form";
import { HeroTerminal } from "@/components/shell/hero-terminal";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HubIcon, RocketIcon } from "@/components/ui/icons";
import { columns, container, toneText } from "@/components/ui/layout";
import { SectionLabel } from "@/components/ui/section-label";
import { SectionTitle } from "@/components/ui/section-title";
import { SidePanel } from "@/components/ui/side-panel";
import { Tag } from "@/components/ui/tag";
import { posts } from "@/content/posts";
import { milestones, skillGroups } from "@/content/profile";
import { COMING_SOON_SLOTS, projects } from "@/content/projects";
import { contactDetails, roadmap, site } from "@/content/site";
import { pad } from "@/lib/utils/format";

const stats = [
  { label: "PROJECTS", value: pad(projects.length, 3), tone: "text" },
  { label: "LEARNING", value: "AI/ML", tone: "signal" },
  { label: "V1_LAUNCH", value: site.launchDate, tone: "neuron" },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="border-b border-line">
        <div
          className={`${container} grid grid-cols-1 items-center gap-8 lg:grid-cols-2`}
        >
          <div className="flex min-w-0 flex-col gap-6">
            <SectionLabel
              name="Index.page"
              command={`${site.prompt}:~$ whoami`}
            />
            <h1 className="font-display text-display-lg-mobile text-balance text-signal md:text-display-lg">
              Jawad builds <span className="whitespace-nowrap">full-stack</span>{" "}
              web apps and learns AI in the open.
            </h1>
            <p className="max-w-prose text-body-md text-pretty text-muted md:text-body-lg">
              {site.name} is my portfolio and logbook: the projects I ship,
              notes on web development, and my progress in AI and machine
              learning.
            </p>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link href="/projects" className={buttonStyles()}>
                ./explore_projects
              </Link>
              <Link href="/cv" className={buttonStyles("secondary")}>
                cat cv
              </Link>
              <Link href="/blog" className={buttonStyles("secondary")}>
                ls blog
              </Link>
            </div>
            <dl className="grid grid-cols-3 gap-4 border-t border-line pt-4 font-mono">
              {stats.map(({ label, value, tone }) => (
                <div key={label} className="flex flex-col gap-1">
                  <dt className="text-label-sm text-muted">{label}</dt>
                  <dd
                    className={`text-label-lg sm:text-title-lg ${toneText[tone]}`}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroTerminal />
        </div>
      </section>

      <section className="border-b border-line bg-surface-dim/90">
        <div className={columns}>
          <SidePanel
            label="Modules.layer"
            title="Projects"
            total={projects.length}
            text="Each project is a case study: the problem, the stack, my role and how it works."
          >
            <Link href="/projects" className={buttonStyles("outline", "md")}>
              View all projects
            </Link>
          </SidePanel>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-9">
            {projects.map((project) => (
              <GridCard
                key={project.slug}
                active
                tag={<Tag>{project.tag}</Tag>}
                meta={<span className="text-neuron">{project.status}</span>}
                title={project.name}
                href={`/projects/${project.slug}`}
                text={project.summary}
                date={project.updated}
                action="Inspect"
              />
            ))}
            {Array.from({ length: COMING_SOON_SLOTS }, (_, index) => (
              <GridCard
                key={index}
                tag={<Tag>Empty_Slot</Tag>}
                meta="queued"
                title="Coming soon"
                text="This slot is waiting for the next project."
                date="not started"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-base/90">
        <div className={columns}>
          <SidePanel
            label="Logs.stream"
            title="Blog"
            total={posts.length}
            text="Notes for students and developers on React, debugging and AI/ML."
          >
            <Link href="/blog" className={buttonStyles("outline", "md")}>
              View articles
            </Link>
          </SidePanel>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-9">
            {posts.slice(0, 4).map((post) => (
              <GridCard
                key={post.slug}
                tag={<Tag tone="neuron">#{post.tags[0]}</Tag>}
                meta={`${post.readingMinutes} min read`}
                title={post.title}
                href={`/blog/${post.slug}`}
                date={post.date}
                action="Read more"
              />
            ))}
            {posts.length === 0 ? (
              <Card as="div" className="gap-4 p-4 md:col-span-2 md:p-6">
                <p className="font-mono text-label-md text-muted">
                  <span className="text-signal">{site.prompt}:~$</span> ls blog
                </p>
                <h3 className="font-display text-headline-md text-signal">
                  No posts yet
                </h3>
                <p className="text-body-md text-muted">
                  The first articles arrive with the launch.
                </p>
              </Card>
            ) : null}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-surface-dim/90">
        <div className={columns}>
          <div className="flex flex-col gap-6 lg:col-span-7">
            <SectionTitle label="Experience.log" title="Journey" />
            <ol className="flex flex-col gap-4">
              {milestones.map((item) => (
                <Card
                  key={item.title}
                  as="li"
                  active={item.current}
                  className="gap-2 p-4 md:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Tag tone={item.current ? "solid" : "neuron"}>
                      {item.period}
                    </Tag>
                    <span className="font-mono text-label-sm text-muted">
                      {item.org}
                    </span>
                  </div>
                  <h3
                    className={`font-display text-title-lg ${item.current ? "text-signal" : ""}`}
                  >
                    {item.title}
                  </h3>
                  <p className="text-body-md text-pretty text-muted">
                    {item.body}
                  </p>
                </Card>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-6 lg:col-span-5">
            <SectionTitle label="Stack.matrix" title="Skills" />
            <div className="flex flex-col gap-4">
              {skillGroups.map((group) => (
                <div
                  key={group.title}
                  className="flex flex-col gap-4 rounded-md border border-line/60 bg-surface-low p-4 md:p-6"
                >
                  <h3
                    className={`font-display text-title-lg ${toneText[group.tone]}`}
                  >
                    {group.title}
                  </h3>
                  <ul className="flex flex-wrap gap-1">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="rounded-xs border border-line bg-surface px-2 py-1 font-mono text-label-sm"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-base/90">
        <div className={`${container} flex flex-col gap-8`}>
          <SectionTitle label="Roadmap.pipe" title="Release Pipeline" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {roadmap.map((phase) => {
              const Icon = phase.active ? RocketIcon : HubIcon;
              return (
                <article
                  key={phase.title}
                  className={`flex flex-col gap-4 rounded-md border bg-surface-low p-4 md:p-6 ${
                    phase.active ? "border-signal" : "border-line"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3
                        className={`font-display text-title-lg ${phase.active ? "text-signal" : ""}`}
                      >
                        {phase.title}
                      </h3>
                      <p
                        className={`font-mono text-label-md ${phase.active ? "" : "text-neuron"}`}
                      >
                        {phase.status}
                      </p>
                    </div>
                    <Icon
                      width="24"
                      height="24"
                      className={`shrink-0 ${phase.active ? "text-signal" : "text-neuron"}`}
                    />
                  </div>
                  <p className="text-body-md text-pretty text-muted">
                    {phase.body}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface-dim/90">
        <div className={columns}>
          <div className="flex flex-col gap-6 lg:col-span-5">
            <SectionTitle label="Uplink.ssh" title="Contact" />
            <p className="text-body-lg text-pretty text-muted">
              For work, research, teaching or a question about something I
              wrote.
            </p>
            <dl className="flex flex-col gap-2">
              {contactDetails.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 rounded-md border border-line/60 bg-surface-low p-4 font-mono"
                >
                  <dt className="text-label-sm text-muted">{label}</dt>
                  <dd className="text-label-md text-signal">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}

type GridCardProps = {
  active?: boolean;
  tag: ReactNode;
  meta: ReactNode;
  title: string;
  /** Without a link the card is a plain placeholder. */
  href?: string;
  text?: string;
  date: string;
  action?: string;
};

function GridCard({
  active,
  tag,
  meta,
  title,
  href,
  text,
  date,
  action,
}: GridCardProps) {
  return (
    <Card active={active} className="justify-between">
      <div className="flex flex-1 flex-col gap-2 p-4 md:gap-4 md:p-6">
        <div className="flex items-center justify-between gap-2">
          {tag}
          <span className="font-mono text-label-sm text-faint">{meta}</span>
        </div>
        <h3
          className={`font-display text-headline-md text-balance ${href ? "text-signal" : ""}`}
        >
          {href ? (
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-md"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {text ? (
          <p className="text-body-md text-pretty text-muted">{text}</p>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line/40 bg-surface/60 px-4 py-2 font-mono text-label-sm text-muted md:px-6 md:py-4">
        <span className="py-[5px]">{date}</span>
        {action ? (
          <span
            aria-hidden="true"
            className={`rounded-sm border px-4 py-1 transition-colors group-hover/card:border-signal group-hover/card:bg-signal group-hover/card:text-on-signal ${
              active
                ? "border-signal bg-signal text-on-signal"
                : "border-line bg-surface-high"
            }`}
          >
            {action}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
