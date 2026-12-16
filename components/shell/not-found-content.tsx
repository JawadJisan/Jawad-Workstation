import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";
import { columns } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { Tag } from "@/components/ui/tag";
import { Window } from "@/components/ui/window";
import { commandLinks, navItems, site } from "@/content/site";

import { Cursor } from "./cursor";

/** The 404 page without header and footer. */
export function NotFoundContent() {
  return (
    <section className="flex flex-1 items-center">
      <div className={`${columns} lg:items-center`}>
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-6">
          <PageIntro
            eyebrow={
              <p className="flex flex-wrap items-center gap-2 font-mono text-label-md text-muted">
                <Tag tone="neuron">EXIT_CODE 127</Tag>
                bash: command not found
              </p>
            }
            title="404 // command not found"
            text={`This page does not exist on ${site.name}. Jump to one that does:`}
          />
          <ul className="flex flex-wrap gap-1">
            {navItems.map(({ label, href }, index) => (
              <li key={href} className="flex">
                <Link
                  href={href}
                  className={buttonStyles(
                    index === 0 ? "primary" : "quiet",
                    "xs",
                  )}
                >
                  cd {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 lg:col-span-6">
          <Window accent title="recovery_shell // tty0" status="ERR_404">
            <div className="relative isolate flex min-h-56 flex-col gap-1 p-4 font-mono text-label-md text-muted md:p-6">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 scanlines"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 glow"
              />
              <p>
                {site.prompt}:~${" "}
                <span className="text-text">cd ./unknown_page</span>
              </p>
              <p className="text-neuron">
                bash: cd: ./unknown_page: No such file or directory
              </p>
              <p>
                {site.prompt}:~$ <span className="text-text">help</span>
              </p>
              <ul aria-label="Commands" className="flex flex-wrap gap-x-4">
                {commandLinks.map(({ command, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-signal underline-offset-4 hover:underline"
                    >
                      {command}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <p
              aria-hidden="true"
              className="flex items-center gap-2 border-t border-line bg-surface px-4 py-4 font-mono text-label-md text-signal md:px-6"
            >
              ~$ <Cursor className="h-3.5 w-2" />
            </p>
          </Window>
        </div>
      </div>
    </section>
  );
}
