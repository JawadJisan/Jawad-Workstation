/** Drafts show up in `pnpm dev` only, never in a production build. */
const showDrafts = process.env.NODE_ENV === "development";

export function withoutDrafts<Item extends { draft: boolean }>(
  items: readonly Item[],
): Item[] {
  return items.filter((item) => showDrafts || !item.draft);
}
