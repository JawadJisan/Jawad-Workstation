/**
 * Remark plugin for posts and case studies. It:
 * - gives every `##` heading an id and a number ("01"),
 * - passes a code fence's title (```ts title) to the code window,
 * - adds `outline` and `readingMinutes` to the frontmatter.
 */

const WORDS_PER_MINUTE = 200;

/** Text of a node and its children, without code blocks. */
function textOf(node) {
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

/** Keeps letters of every script, so Bangla headings get readable ids too. */
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

export default function remarkOutline() {
  return (tree) => {
    const outline = [];
    const usedIds = new Set();
    let words = 0;

    for (const node of tree.children) {
      const text = textOf(node);
      words += text.split(/\s+/).filter(Boolean).length;

      if (node.type === "heading" && node.depth === 2) {
        const number = String(outline.length + 1).padStart(2, "0");
        let id = slugify(text) || `section-${number}`;
        if (usedIds.has(id)) id = `${id}-${number}`;
        usedIds.add(id);
        outline.push({ id, number, title: text });
        node.data = { hProperties: { id, "data-number": number } };
      }

      if (node.type === "code" && node.meta) {
        node.data = { hProperties: { "data-title": node.meta } };
      }
    }

    const frontmatter = tree.children.find((node) => node.type === "yaml");
    if (!frontmatter) return;
    const readingMinutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
    // JSON is valid YAML, so the values can be appended as they are.
    frontmatter.value += `\nreadingMinutes: ${readingMinutes}\noutline: ${JSON.stringify(outline)}`;
  };
}
