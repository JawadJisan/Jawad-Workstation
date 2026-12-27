import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps } from "react";

import { Callout, Figure, Note, Notes, Stages } from "@/components/mdx/blocks";
import { CodeWindow } from "@/components/mdx/code-window";

type HeadingProps = ComponentProps<"h2"> & { "data-number"?: string };

function Heading({ "data-number": number, children, ...props }: HeadingProps) {
  return (
    <h2
      {...props}
      className="flex scroll-mt-24 items-center gap-2 border-b border-line pb-1 font-display text-headline-md text-signal not-first:mt-4"
    >
      <span aria-hidden="true" className="font-mono text-label-md text-neuron">
        ##
      </span>
      <span>
        {number}. {children}
      </span>
    </h2>
  );
}

function Anchor({ href = "", ...props }: ComponentProps<"a">) {
  const className =
    "text-neuron underline underline-offset-4 transition-colors hover:text-signal";
  return href.startsWith("/") ? (
    <Link href={href} className={className} {...props} />
  ) : (
    <a href={href} className={className} {...props} />
  );
}

const components: MDXComponents = {
  h2: Heading,
  h3: (props) => <h3 className="font-display text-title-lg" {...props} />,
  p: (props) => (
    <p
      className="text-body-md leading-relaxed text-pretty text-muted"
      {...props}
    />
  ),
  a: Anchor,
  ul: (props) => (
    <ul
      className="flex list-disc flex-col gap-1 pl-5 text-body-md text-muted"
      {...props}
    />
  ),
  ol: (props) => (
    <ol
      className="flex list-decimal flex-col gap-1 pl-5 text-body-md text-muted"
      {...props}
    />
  ),
  strong: (props) => <strong className="text-text" {...props} />,
  blockquote: (props) => (
    <blockquote className="border-l-2 border-signal pl-4" {...props} />
  ),
  code: (props) => (
    <code
      className="rounded-xs border border-line bg-surface px-1 font-mono text-[0.875em] text-text"
      {...props}
    />
  ),
  pre: CodeWindow,
  Callout,
  Figure,
  Notes,
  Note,
  Stages,
};

/** Maps Markdown elements to the site's own design. Required by @next/mdx. */
export function useMDXComponents(): MDXComponents {
  return components;
}
