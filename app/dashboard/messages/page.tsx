import type { Metadata } from "next";

import { setMessageStatus } from "@/actions/messages";
import { ActionButton } from "@/components/dashboard/action-button";
import { Empty, Panel } from "@/components/dashboard/panel";
import { ViewLinks } from "@/components/dashboard/view-links";
import { buttonStyles } from "@/components/ui/button";
import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import type { MessageStatus } from "@/lib/schemas/work";
import { formatTime } from "@/lib/utils/format";
import { requireOwner } from "@/server/auth/owner";
import { listMessages } from "@/server/services/contact";

export const metadata: Metadata = { title: "Messages" };
export const instant = false;

const views = ["open", "archived", "spam"] as const;

/** What can be done with a message, depending on where it is now. */
const steps: Record<MessageStatus, { to: MessageStatus; label: string }[]> = {
  NEW: [
    { to: "READ", label: "mark read" },
    { to: "REPLIED", label: "mark replied" },
    { to: "ARCHIVED", label: "archive" },
    { to: "SPAM", label: "spam" },
  ],
  READ: [
    { to: "REPLIED", label: "mark replied" },
    { to: "ARCHIVED", label: "archive" },
    { to: "SPAM", label: "spam" },
  ],
  REPLIED: [{ to: "ARCHIVED", label: "archive" }],
  ARCHIVED: [{ to: "READ", label: "move back" }],
  SPAM: [{ to: "READ", label: "not spam" }],
};

// The address was typed by a stranger, so "?bcc=..." must not work.
const replyLink = (email: string) =>
  `mailto:${encodeURIComponent(email).replace("%40", "@")}?subject=${encodeURIComponent("Re: your message")}`;

export default async function MessagesPage({
  searchParams,
}: PageProps<"/dashboard/messages">) {
  const owner = await requireOwner();
  const { view: asked } = await searchParams;
  const view = views.find((name) => name === asked) ?? "open";
  const messages = await listMessages(owner, view);

  return (
    <div className={`${container} flex flex-col gap-8`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={
            <SectionLabel name="Messages.inbox" command={`mail --${view}`} />
          }
          title="Messages"
          text="From the contact form. They are deleted after 12 months."
        />
        <ViewLinks
          label="Message views"
          current={view}
          views={views.map((name) => ({
            value: name,
            label: name,
            href: `/dashboard/messages?view=${name}`,
          }))}
        />
      </div>
      {messages.length ? (
        messages.map(({ id, name, email, scope, body, status, createdAt }) => (
          <Panel key={id} title={`FROM: ${name}`}>
            <p className="font-mono text-label-sm break-words text-muted">
              {status} · {scope} · {formatTime(createdAt)} · {email}
            </p>
            <p className="max-w-prose text-body-md break-words whitespace-pre-wrap">
              {body}
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href={replyLink(email)}
                className={buttonStyles("primary", "xs")}
              >
                reply by email
              </a>
              {steps[status].map(({ to, label }) => (
                <ActionButton
                  key={to}
                  action={setMessageStatus.bind(null, { id, status: to })}
                  label={`${label}: message from ${name}`}
                >
                  {label}
                </ActionButton>
              ))}
            </div>
          </Panel>
        ))
      ) : (
        <Empty>No messages here.</Empty>
      )}
    </div>
  );
}
