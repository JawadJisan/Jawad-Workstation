import type { Metadata } from "next";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChoiceChips } from "@/components/ui/choice-chips";
import { KeyValues } from "@/components/ui/key-values";
import { columns, toneText } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { SidePanel } from "@/components/ui/side-panel";
import { Tag } from "@/components/ui/tag";
import { Window } from "@/components/ui/window";
import { milestones } from "@/content/profile";
import { roadmap, site, TODO } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description: "Who Jawad is, what he works on and how he got here.",
};

const focus = [
  {
    label: "01 // BUILD",
    tone: "signal",
    text: "Full-stack web apps with Next.js, React and TypeScript.",
  },
  {
    label: "02 // LEARN",
    tone: "neuron",
    text: "AI and machine learning, with the progress logged in public.",
  },
  {
    label: "03 // TEACH",
    tone: "signal",
    text: "Web development, in class and through notes for students.",
  },
] as const;

const identity = [
  { label: "HANDLE", value: site.prompt, tone: "signal" },
  { label: "FOCUS", value: "Full-stack web • AI/ML" },
  { label: "STACK", value: "Next.js, React, TypeScript", tone: "neuron" },
  { label: "PUBLIC_V1", value: site.launchDate, tone: "signal" },
  { label: "AVAILABILITY", value: TODO },
] as const;

const timeline = [
  ...roadmap.map((phase) => ({
    kind: "release",
    period: phase.status,
    org: "RELEASE",
    title: phase.title,
    body: phase.body,
    current: phase.active,
  })),
  ...milestones.map((item) => ({ ...item, kind: "experience" })),
];

// The filter is plain CSS, so it also works without JavaScript.
const hiddenWhen: Record<string, string> = {
  release: "group-has-[input[value=experience]:checked]/timeline:hidden",
  experience: "group-has-[input[value=release]:checked]/timeline:hidden",
};

const filters = [
  { value: "all", label: `all [${timeline.length}]` },
  { value: "experience", label: `experience [${milestones.length}]` },
  { value: "release", label: `releases [${roadmap.length}]` },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className={columns}>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <PageIntro
              eyebrow={
                <SectionLabel
                  name="About.whoami"
                  command={`${site.prompt}:~$ id`}
                />
              }
              title="Web developer, teacher and AI student."
              text="I'm Jawad. I build full-stack web apps, teach web development and study AI and machine learning. This site is where I keep all of it: finished projects, notes and training logs."
            />
            <ul className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
              {focus.map(({ label, tone, text }) => (
                <li
                  key={label}
                  className="flex flex-col gap-1 rounded-md border border-line/60 bg-surface-low p-4"
                >
                  <span className={`font-mono text-label-sm ${toneText[tone]}`}>
                    {label}
                  </span>
                  <p className="text-body-md text-pretty text-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0 lg:col-span-5">
            <Window
              accent
              title="whoami --verbose"
              status="UID=1000"
              footer={
                <>
                  <Link href="/cv" className={buttonStyles("quiet", "xs")}>
                    cat cv
                  </Link>
                  <Link
                    href="/contact"
                    className={buttonStyles("primary", "sm")}
                  >
                    ./ssh_jawad
                  </Link>
                </>
              }
            >
              <div className="p-4 md:p-6">
                <KeyValues divided size="md" rows={identity} />
              </div>
            </Window>
          </div>
        </div>
      </section>

      <section className="group/timeline bg-surface-dim/90">
        <div className={columns}>
          <SidePanel
            label="Journey.log"
            title="Timeline"
            total={timeline.length}
            unit="entries"
            text="Releases of this site, and the work and study behind it."
          >
            <div className="flex flex-col gap-1">
              <span id="timeline-filter" className="sr-only">
                Filter the timeline
              </span>
              <ChoiceChips
                name="timeline"
                labelledBy="timeline-filter"
                options={filters}
                size="md"
              />
            </div>
          </SidePanel>
          <ol className="flex min-w-0 flex-col gap-4 lg:col-span-9">
            {timeline.map((item, index) => (
              <Card
                key={item.title}
                as="li"
                active={index === 0}
                className={`gap-2 p-4 md:p-6 ${hiddenWhen[item.kind]}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Tag tone={index === 0 ? "solid" : "neuron"}>
                    {item.period}
                  </Tag>
                  <span className="font-mono text-label-sm text-muted">
                    {item.org}
                  </span>
                </div>
                <h3
                  className={`font-display text-headline-md ${index === 0 ? "text-signal" : ""}`}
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
      </section>
    </>
  );
}
