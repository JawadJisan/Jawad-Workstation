type Feed = {
  title: string;
  description: string;
  url: string;
  items: readonly {
    title: string;
    description: string;
    url: string;
    /** For example 2026-12-31. */
    date: string;
    tags: readonly string[];
  }[];
};

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

const escapeXml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => entities[character]);

/** Builds an RSS 2.0 document. */
export function toRss({ title, description, url, items }: Feed): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${escapeXml(title)}</title>`,
    `<description>${escapeXml(description)}</description>`,
    `<link>${escapeXml(url)}</link>`,
    `<atom:link href="${escapeXml(url)}/rss.xml" rel="self" type="application/rss+xml"/>`,
    ...items.flatMap((item) => [
      "<item>",
      `<title>${escapeXml(item.title)}</title>`,
      `<description>${escapeXml(item.description)}</description>`,
      `<link>${escapeXml(item.url)}</link>`,
      `<guid>${escapeXml(item.url)}</guid>`,
      `<pubDate>${new Date(item.date).toUTCString()}</pubDate>`,
      ...item.tags.map((tag) => `<category>${escapeXml(tag)}</category>`),
      "</item>",
    ]),
    "</channel>",
    "</rss>",
  ].join("\n");
}
