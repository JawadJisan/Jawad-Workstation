import type { Metadata } from "next";
import Link from "next/link";

import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this site stores about visitors, and for how long.",
};

/** Update together with the code: these are promises to visitors. */
const sections = [
  {
    title: "Contact form",
    rows: [
      {
        label: "STORED",
        value: "Your name, email address, topic and message",
      },
      {
        label: "WHY",
        value: "So I can read your message and reply",
      },
      {
        label: "HOW LONG",
        value:
          "12 months on this site. A copy arrives in my mailbox, where I delete it by hand",
      },
    ],
  },
  {
    title: "Spam protection",
    rows: [
      {
        label: "STORED",
        value:
          "A code made from your IP address, only when you send a message. Not the address itself",
      },
      {
        label: "WHY",
        value: "To limit how many messages one visitor can send",
      },
      {
        label: "HOW LONG",
        value: "As long as the message it came with",
      },
    ],
  },
  {
    title: "Visitor statistics",
    rows: [
      {
        label: "COUNTED",
        value:
          "Pages viewed, the site you came from, country, region and city, browser, system and device type",
      },
      {
        label: "COOKIES",
        value: "None",
      },
      {
        label: "RECOGNIZED",
        value: "Only for 24 hours, through a code that is then thrown away",
      },
    ],
  },
  {
    title: "Your way through the site",
    rows: [
      {
        label: "REMEMBERED",
        value:
          "Which pages you opened and which way you went, to draw the map at the end of each page",
      },
      {
        label: "WHERE",
        value: "Only in this browser tab. It is never sent to me",
      },
      { label: "HOW LONG", value: "Until you close the tab" },
    ],
  },
  {
    title: "Services that handle data",
    rows: [
      {
        label: "VERCEL",
        value: "Runs the site and the statistics, and sees your IP address",
      },
      { label: "NEON", value: "Database with the messages, in the USA" },
      { label: "RESEND", value: "Emails your message to me" },
      { label: "UPSTASH", value: "Counts messages to stop spam" },
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-4`}>
          <PageIntro
            eyebrow={
              <SectionLabel
                name="Privacy.md"
                command={`${site.prompt}:~$ cat privacy.md`}
              />
            }
            title="What this site stores"
            text="No ads, no cookies, and nothing is sold. You can read everything here without telling me who you are."
          />
        </div>
      </section>

      <section className="border-b border-line bg-surface-dim/90">
        <div
          className={`${container} grid grid-cols-1 items-start gap-6 md:grid-cols-2`}
        >
          {sections.map(({ title, rows }) => (
            <div
              key={title}
              className="flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface-lowest/95 p-4 md:p-6"
            >
              <h2 className="text-headline-sm font-display text-text">
                {title}
              </h2>
              <dl className="flex flex-col gap-3">
                {rows.map(({ label, value }) => (
                  <div key={label} className="flex flex-col gap-1">
                    <dt className="font-mono text-label-sm text-neuron">
                      {label}
                    </dt>
                    <dd className="text-body-md text-pretty text-text">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <p className="max-w-prose text-body-md text-pretty text-muted md:col-span-2">
            Want your message deleted sooner, or want to know what I have stored
            about you?{" "}
            <Link href="/contact" className="text-signal underline">
              Write to me
            </Link>
            . This page was last changed on 16 December 2026.
          </p>
        </div>
      </section>
    </>
  );
}
