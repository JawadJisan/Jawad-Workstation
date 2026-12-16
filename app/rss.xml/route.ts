import { posts } from "@/content/posts";
import { site } from "@/content/site";
import { toRss } from "@/lib/utils/rss";
import { siteUrl } from "@/lib/utils/site-url";

export function GET() {
  const feed = toRss({
    title: site.name,
    description: site.description,
    url: siteUrl,
    items: posts.map(({ slug, title, summary, date, tags }) => ({
      title,
      description: summary,
      url: `${siteUrl}/blog/${slug}`,
      date,
      tags,
    })),
  });
  return new Response(feed, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
