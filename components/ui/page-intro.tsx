import type { ReactNode } from "react";

type PageIntroProps = {
  /** The line above the title: a SectionLabel or a row of tags. */
  eyebrow: ReactNode;
  title: ReactNode;
  text: string;
};

/** Eyebrow, page title and opening paragraph at the top of a page. */
export function PageIntro({ eyebrow, title, text }: PageIntroProps) {
  return (
    <>
      {eyebrow}
      <h1 className="font-display text-display-lg-mobile text-balance break-words text-signal md:text-display-lg">
        {title}
      </h1>
      <p className="max-w-prose text-body-md text-pretty text-muted md:text-body-lg">
        {text}
      </p>
    </>
  );
}
