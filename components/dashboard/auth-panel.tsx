import type { ReactNode } from "react";

import { container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { Window } from "@/components/ui/window";

/** Title and one framed form, the shape of every login page. */
export function AuthPanel({
  name,
  command,
  title,
  text,
  children,
}: {
  name: string;
  command: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className={`${container} grid items-start gap-8 lg:grid-cols-2`}>
      <div className="flex flex-col gap-4">
        <PageIntro
          eyebrow={<SectionLabel name={name} command={command} />}
          title={title}
          text={text}
        />
      </div>
      <Window title="auth_gate" accent>
        <div className="flex flex-col gap-6 p-4 md:p-6">{children}</div>
      </Window>
    </div>
  );
}
