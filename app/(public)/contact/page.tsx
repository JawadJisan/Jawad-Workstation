import type { Metadata } from "next";
import Link from "next/link";

import { ContactForm } from "@/components/shell/contact-form";
import { Card } from "@/components/ui/card";
import { KeyValues } from "@/components/ui/key-values";
import { columns, container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { contactDetails, site } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach Jawad about work, research or teaching.",
};

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-4`}>
          <PageIntro
            eyebrow={
              <SectionLabel
                name="Uplink.ssh"
                command={`${site.prompt}:~$ ssh jawad`}
              />
            }
            title="Open a connection"
            text="Write to me about work, research, teaching, or a question on something you read here."
          />
        </div>
      </section>

      <section className="border-b border-line bg-surface-dim/90">
        <div className={columns}>
          <div className="min-w-0 lg:col-span-7">
            <h2 className="sr-only">Contact form</h2>
            <ContactForm accent />
          </div>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <Card as="div" active className="gap-2 p-4 md:p-6">
              <h2 className="font-mono text-label-sm text-signal">YOUR_DATA</h2>
              <p className="text-body-md text-pretty text-text">
                Your message is stored so I can reply, and deleted after 12
                months. Your IP address is kept only as a code, to limit spam.{" "}
                <Link href="/privacy" className="text-signal underline">
                  More about privacy
                </Link>
              </p>
            </Card>
            <div className="flex flex-col gap-2 rounded-md border border-line bg-surface-lowest/95 p-4 md:p-6">
              <h2 className="font-mono text-label-sm text-neuron">
                DIRECT_ENDPOINTS
              </h2>
              <KeyValues divided rows={contactDetails} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
