import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { PostCard } from "@/components/shell/post-card";
import { columns, container, stickyAside } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { Tag } from "@/components/ui/tag";
import { postsWithTag, tags } from "@/content/posts";
import { NO_ENTRIES, site } from "@/content/site";
import { pad } from "@/lib/utils/format";

type Props = PageProps<"/blog/tags/[tag]">;

// The whole page depends on the address, so there is no shared part to show
// first. The pages are static files, which keeps navigation quick anyway.
export const instant = false;

export function generateStaticParams() {
  // The build needs at least one entry. This one leads to the 404 page.
  if (tags.length === 0) return [{ tag: NO_ENTRIES }];
  return tags.map(({ tag }) => ({ tag }));
}

async function findPosts(params: Props["params"]) {
  const { tag } = await params;
  const matches = postsWithTag(tag);
  if (matches.length === 0) notFound();
  return { current: tag, matches };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { current } = await findPosts(params);
  return {
    title: `#${current}`,
    description: `Posts by Jawad about ${current}.`,
  };
}

export default async function TagPage({ params }: Props) {
  const { current, matches } = await findPosts(params);

  return (
    <>
      <Breadcrumbs
        parent={{ label: "~/blog", href: "/blog" }}
        trail={["tags", `#${current}`]}
      >
        <Tag tone="neuron">{pad(matches.length)} MATCHED</Tag>
      </Breadcrumbs>

      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-4`}>
          <PageIntro
            eyebrow={
              <SectionLabel
                name="Tag.index"
                command={`${site.prompt}:~$ ls blog --tag=${current}`}
              />
            }
            title={`#${current}`}
            text={`Every post tagged ${current}, newest first.`}
          />
        </div>
      </section>

      <section className="border-b border-line bg-surface-dim/90">
        <div className={columns}>
          <aside
            className={`${stickyAside} flex flex-col gap-6 rounded-md border border-line bg-surface-lowest/95 p-4 font-mono md:p-6 lg:order-last lg:col-span-3`}
          >
            <div className="flex flex-col gap-1">
              <p className="text-label-sm text-neuron">
                ALL_TAGS {"//"} {pad(tags.length)}
              </p>
              <h2 className="font-display text-headline-md text-signal">
                Switch tag
              </h2>
            </div>
            <ul className="flex flex-col gap-1 text-label-sm">
              {tags.map(({ tag, total }) => (
                <li key={tag}>
                  <Link
                    href={`/blog/tags/${tag}`}
                    aria-current={tag === current ? "page" : undefined}
                    className="flex justify-between gap-2 rounded-sm border border-line bg-surface px-4 py-1 text-muted transition-colors not-aria-[current=page]:hover:border-signal not-aria-[current=page]:hover:text-signal aria-[current=page]:border-signal aria-[current=page]:bg-signal aria-[current=page]:text-on-signal"
                  >
                    <span className="break-all">#{tag}</span>
                    <span>
                      {pad(total)}
                      <span className="sr-only"> posts</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="border-t border-line pt-2 text-right text-label-sm">
              <Link
                href="/blog"
                className="text-signal underline-offset-4 hover:underline"
              >
                All posts <span aria-hidden="true">→</span>
              </Link>
            </p>
          </aside>
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-9">
            {matches.map((post, index) => (
              <PostCard key={post.slug} post={post} first={index === 0} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
