import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleSidebar } from "@/components/shell/article-sidebar";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { CopyButton } from "@/components/shell/copy-button";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LinkIcon } from "@/components/ui/icons";
import { columns, container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { Tag } from "@/components/ui/tag";
import { posts } from "@/content/posts";
import { NO_ENTRIES, site } from "@/content/site";

type Props = PageProps<"/blog/[slug]">;

// The whole page depends on the address, so there is no shared part to show
// first. The pages are static files, which keeps navigation quick anyway.
export const instant = false;

export function generateStaticParams() {
  // The build needs at least one entry. This one leads to the 404 page.
  if (posts.length === 0) return [{ slug: NO_ENTRIES }];
  return posts.map(({ slug }) => ({ slug }));
}

async function findPost(params: Props["params"]) {
  const { slug } = await params;
  return posts.find((post) => post.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await findPost(params);
  return { title: post.title, description: post.summary };
}

export default async function PostPage({ params }: Props) {
  const post = await findPost(params);
  const { Content } = post;
  const older = posts.at(posts.indexOf(post) + 1);

  return (
    <>
      <div
        aria-hidden="true"
        className="sticky top-[47px] z-20 h-0.5 origin-left reading-progress bg-signal md:top-[61px]"
      />
      <Breadcrumbs
        parent={{ label: "~/blog", href: "/blog" }}
        trail={[`${post.slug}.mdx`]}
      >
        <CopyButton className={buttonStyles("secondary", "xs")}>
          <LinkIcon width="15" height="15" />
          copy_permalink()
        </CopyButton>
      </Breadcrumbs>

      <section className="border-b border-line">
        <div lang={post.lang} className={`${container} flex flex-col gap-6`}>
          <PageIntro
            eyebrow={
              <div className="flex flex-wrap items-center gap-2 font-mono text-label-sm text-muted">
                {post.draft ? <Tag tone="solid">DRAFT</Tag> : null}
                {post.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/blog/tags/${tag}`}
                    className="rounded-sm transition-opacity hover:opacity-80"
                  >
                    <Tag tone="neuron">#{tag}</Tag>
                  </Link>
                ))}
                <span lang="en">
                  <time dateTime={post.date}>{post.date}</time> •{" "}
                  {post.readingMinutes} MIN READ
                </span>
              </div>
            }
            title={post.title}
            text={post.summary}
          />
        </div>
      </section>

      <section className="bg-surface-dim/90">
        <div className={columns}>
          <div className="flex min-w-0 flex-col gap-8 lg:col-span-8">
            <article lang={post.lang} className="flex min-w-0 flex-col gap-4">
              <Content />
            </article>
            <nav
              aria-label="More posts"
              className="grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2"
            >
              {older ? (
                <MoreCard
                  href={`/blog/${older.slug}`}
                  label="← OLDER_POST"
                  title={older.title}
                />
              ) : null}
              <MoreCard
                end
                href="/blog"
                label="INDEX →"
                title="Browse all posts"
              />
            </nav>
          </div>
          <ArticleSidebar
            title="CONTENTS"
            status={`${post.readingMinutes} MIN`}
            outline={post.outline}
            rows={[
              { label: "AUTHOR", value: site.prompt, tone: "signal" },
              { label: "PUBLISHED", value: post.date },
            ]}
            footer={
              <Link href="/blog" className={buttonStyles("primary", "sm")}>
                ← All Posts
              </Link>
            }
          />
        </div>
      </section>
    </>
  );
}

type MoreCardProps = {
  href: string;
  label: string;
  title: string;
  /** Put the card in the right column and highlight it. */
  end?: boolean;
};

function MoreCard({ href, label, title, end }: MoreCardProps) {
  return (
    <Card
      as="div"
      className={`gap-1 p-4 ${end ? "sm:col-start-2 sm:items-end sm:text-right" : ""}`}
    >
      <span
        aria-hidden="true"
        className={`font-mono text-label-sm ${end ? "text-signal" : "text-muted"}`}
      >
        {label}
      </span>
      <Link
        href={href}
        className={`font-display text-title-lg after:absolute after:inset-0 after:rounded-md ${end ? "text-signal" : ""}`}
      >
        {title}
      </Link>
    </Card>
  );
}
