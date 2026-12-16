import { expect, it } from "vitest";

import { toRss } from "@/lib/utils/rss";

it("builds a valid feed from text with special characters", () => {
  const xml = toRss({
    title: "neural_shell",
    description: "Notes & posts",
    url: "https://example.com",
    items: [
      {
        title: `<script> & "quotes"`,
        description: "বাংলা",
        url: "https://example.com/blog/a",
        date: "2026-12-31",
        tags: ["mdx"],
      },
    ],
  });

  const feed = new DOMParser().parseFromString(xml, "application/xml");
  expect(feed.querySelector("parsererror")).toBeNull();
  expect(feed.querySelector("item > title")?.textContent).toBe(
    `<script> & "quotes"`,
  );
  expect(feed.querySelector("pubDate")?.textContent).toBe(
    "Thu, 31 Dec 2026 00:00:00 GMT",
  );
});
