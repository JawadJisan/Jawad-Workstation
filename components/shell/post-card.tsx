import Link from "next/link";

import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import type { Post } from "@/content/posts";

/** One post in a list. The first card in a list is drawn as the active one. */
export function PostCard({ post, first }: { post: Post; first?: boolean }) {
  return (
    <Card active={first} className="gap-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ul className="flex flex-wrap gap-1">
          {post.draft ? (
            <li>
              <Tag tone="solid">DRAFT</Tag>
            </li>
          ) : null}
          {post.lang === "bn" ? (
            <li>
              <Tag tone="signal">bn</Tag>
            </li>
          ) : null}
          {post.tags.map((tag) => (
            <li key={tag}>
              <Tag tone="neuron">#{tag}</Tag>
            </li>
          ))}
        </ul>
        <span className="font-mono text-label-sm text-muted">
          {post.readingMinutes} MIN READ
        </span>
      </div>
      <h3
        lang={post.lang}
        className={`font-display text-headline-md text-balance ${first ? "text-signal" : ""}`}
      >
        <Link
          href={`/blog/${post.slug}`}
          className="after:absolute after:inset-0 after:rounded-md"
        >
          {post.title}
        </Link>
      </h3>
      <p lang={post.lang} className="text-body-md text-pretty text-muted">
        {post.summary}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/40 pt-2 font-mono text-label-sm">
        <time dateTime={post.date} className="text-muted">
          {post.date}
        </time>
        <span aria-hidden="true" className="text-signal">
          Read more →
        </span>
      </div>
    </Card>
  );
}
