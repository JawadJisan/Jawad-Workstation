import { describe, expect, it } from "vitest";

import { loadContent } from "@/lib/mdx/load";
import remarkOutline from "@/lib/mdx/remark-outline.mjs";
import { postFrontmatter } from "@/lib/schemas/content";

const text = (value: string) => ({ type: "text", value });
const heading = (depth: number, value: string) => ({
  type: "heading",
  depth,
  children: [text(value)],
});

function outlineOf(...nodes: object[]) {
  const frontmatter = { type: "yaml", value: "title: Test" };
  remarkOutline()({ type: "root", children: [frontmatter, ...nodes] });
  const line = frontmatter.value.split("\n").find((l) => l.startsWith("outl"));
  return {
    frontmatter: frontmatter.value,
    outline: JSON.parse(line!.replace("outline: ", "")),
  };
}

describe("remarkOutline", () => {
  it("numbers the ## headings and skips smaller ones", () => {
    const { outline } = outlineOf(
      heading(2, "What is a hook?"),
      heading(3, "Details"),
      heading(2, "Next"),
    );
    expect(outline).toEqual([
      { id: "what-is-a-hook", number: "01", title: "What is a hook?" },
      { id: "next", number: "02", title: "Next" },
    ]);
  });

  it("keeps ids unique and supports Bangla", () => {
    const { outline } = outlineOf(
      heading(2, "Intro"),
      heading(2, "Intro"),
      heading(2, "ভূমিকা"),
    );
    const ids = outline.map((entry: { id: string }) => entry.id);
    expect(ids).toEqual(["intro", "intro-02", "ভূমিকা"]);
  });

  it("counts reading time without code", () => {
    const words = Array.from({ length: 201 }, () => "word").join(" ");
    const { frontmatter } = outlineOf(
      { type: "paragraph", children: [text(words)] },
      { type: "code", value: words.repeat(9) },
    );
    expect(frontmatter).toContain("readingMinutes: 2");
  });
});

describe("post frontmatter", () => {
  const valid = {
    title: "Test",
    summary: "Test",
    date: "2026-12-16",
    lang: "en",
    tags: ["react"],
    readingMinutes: 1,
    outline: [],
  };
  const load = (frontmatter: object) =>
    loadContent(
      { "./posts/my-post.mdx": { default: () => null, frontmatter } },
      postFrontmatter,
    );

  it("takes the slug from the file name", () => {
    expect(load(valid)[0]).toMatchObject({ slug: "my-post", draft: false });
  });

  it("rejects a misspelled draft flag instead of publishing", () => {
    expect(() => load({ ...valid, darft: true })).toThrow(/my-post\.mdx/);
  });
});
