import type { Metadata } from "next";
import Link from "next/link";

import { PostBrowser } from "@/components/shell/post-browser";
import { PostCard } from "@/components/shell/post-card";
import { Card } from "@/components/ui/card";
import { columns, container } from "@/components/ui/layout";
import { PageIntro } from "@/components/ui/page-intro";
import { SectionLabel } from "@/components/ui/section-label";
import { SidePanel } from "@/components/ui/side-panel";
import { Tag } from "@/components/ui/tag";
import { posts, tags } from "@/content/posts";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Notes for students and developers on React, debugging and AI/ML.",
};

export default function BlogPage() {
  return (
    <>
      <section className="border-b border-line">
        <div className={`${container} flex flex-col gap-6`}>
          <PageIntro
            eyebrow={
              <SectionLabel
                name="Logs.stream"
                command={`${site.prompt}:~/blog$ ls`}
              />
            }
            title="Notes for students and developers"
            text="What I learn while I build and teach: React, debugging, and AI and machine learning, explained the way I wish I had read it first."
          />
        </div>
      </section>

      <section className="border-b border-line bg-surface-dim/90">
        <div className={columns}>
          {posts.length > 0 ? (
            <PostBrowser
              items={posts.map((post, index) => ({
                key: post.slug,
                searchText: [post.title, post.summary, ...post.tags].join(" "),
                card: <PostCard post={post} first={index === 0} />,
              }))}
            >
              <nav
                aria-labelledby="blog-tags"
                className="flex flex-col gap-1 font-mono"
              >
                <h3 id="blog-tags" className="text-label-sm text-muted">
                  TAGS
                </h3>
                <ul className="flex flex-wrap gap-1">
                  {tags.map(({ tag }) => (
                    <li key={tag}>
                      <Link
                        href={`/blog/tags/${tag}`}
                        className="block rounded-sm transition-opacity hover:opacity-80"
                      >
                        <Tag tone="neuron">#{tag}</Tag>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </PostBrowser>
          ) : (
            <>
              <SidePanel
                label="Logs.index"
                title="Posts"
                total={0}
                text="Tags and search show up here with the first article."
              />
              <Card as="div" className="gap-4 p-4 md:p-6 lg:col-span-9">
                <p className="font-mono text-label-md text-muted">
                  <span className="text-signal">{site.prompt}:~/blog$</span> ls
                </p>
                <h3 className="font-display text-headline-md text-signal">
                  No posts yet
                </h3>
                <p className="text-body-md text-muted">
                  The first articles arrive with the launch.
                </p>
              </Card>
            </>
          )}
        </div>
      </section>
    </>
  );
}
