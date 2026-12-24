import { mapOrder, mapPages } from "@/content/site-map";

/**
 * The way of a visitor through the site. "Cells that fire together wire
 * together": a way that is taken more often becomes a stronger connection.
 *
 * It is kept in `sessionStorage`: only in this browser tab, until it is closed.
 * The privacy page says so. It is never sent anywhere.
 */
export type Trail = {
  /** The open page, or null when it is not on the map. */
  readonly here: string | null;
  /** The last page on the map, which is where the next way begins. */
  readonly last: string | null;
  readonly seen: readonly string[];
  /** How often each way was taken, in either direction. */
  readonly ways: Readonly<Record<string, number>>;
};

export const EMPTY_TRAIL: Trail = {
  here: null,
  last: null,
  seen: [],
  ways: {},
};

const KEY = "neural-shell:trail";
/** A connection doesn't get any stronger than this. */
export const STRONGEST = 6;

const known = new Set(mapPages.map(({ href }) => href));

/** The cell that stands for an address: a case study belongs to "Projects". */
export function pageOf(pathname: string): string | null {
  const page = `/${pathname.split("/")[1] ?? ""}`;
  return known.has(page) ? page : null;
}

/** The same name for both directions. */
export const wayBetween = (one: string, other: string) =>
  one < other ? `${one}|${other}` : `${other}|${one}`;

/** The trail after opening a page. The same trail when nothing has changed. */
export function follow(trail: Trail, page: string | null): Trail {
  if (page === trail.here) return trail;
  if (page === null) return { ...trail, here: null };
  const ways = { ...trail.ways };
  if (trail.last && trail.last !== page) {
    const way = wayBetween(trail.last, page);
    ways[way] = Math.min(STRONGEST, (ways[way] ?? 0) + 1);
  }
  const seen = trail.seen.includes(page) ? trail.seen : [...trail.seen, page];
  return { here: page, last: page, seen, ways };
}

/** The first page in `mapOrder` that was not seen yet, or null after the last one. */
export function suggest({ here, seen }: Trail): string | null {
  return mapOrder.find((page) => page !== here && !seen.includes(page)) ?? null;
}

/**
 * The shortest way for a signal, as a list of pages from start to goal.
 *
 * Breadth-first search: pages are looked at in the order they were found, so
 * the first way that reaches the goal is one of the shortest. `cameFrom` marks
 * a page as found and leads back at the end. O(pages + ways).
 */
export function wayTo(
  ways: Iterable<readonly [string, string]>,
  start: string,
  goal: string,
): string[] {
  const neighbours = new Map<string, string[]>();
  const add = (from: string, to: string) => {
    const list = neighbours.get(from);
    if (list) list.push(to);
    else neighbours.set(from, [to]);
  };
  for (const [one, other] of ways) {
    add(one, other);
    add(other, one);
  }
  const cameFrom = new Map<string, string | null>([[start, null]]);
  // `for of` also visits what is added to the map while it runs.
  for (const [page] of cameFrom) {
    if (page === goal) break;
    for (const next of neighbours.get(page) ?? [])
      if (!cameFrom.has(next)) cameFrom.set(next, page);
  }
  if (!cameFrom.has(goal)) return [];
  const way: string[] = [];
  for (let page: string | null = goal; page; page = cameFrom.get(page) ?? null)
    way.push(page);
  return way.reverse();
}

const isPage = (page: unknown): page is string =>
  typeof page === "string" && known.has(page);

/** Reads a stored trail. Anything odd in it is dropped: visitors can edit it. */
export function parseTrail(stored: string | null): Trail {
  let data: unknown;
  try {
    data = JSON.parse(stored ?? "null");
  } catch {
    return EMPTY_TRAIL;
  }
  if (typeof data !== "object" || data === null) return EMPTY_TRAIL;
  const { last, seen, ways } = data as Record<string, unknown>;

  const strengths: Record<string, number> = {};
  for (const [way, times] of Object.entries(ways ?? {})) {
    const [one, other] = way.split("|");
    if (!isPage(one) || !isPage(other) || way !== wayBetween(one, other))
      continue;
    if (one === other || !Number.isInteger(times) || times < 1) continue;
    strengths[way] = Math.min(STRONGEST, times);
  }
  return {
    // The page that is open now will say so itself.
    here: null,
    last: isPage(last) ? last : null,
    seen: Array.isArray(seen) ? [...new Set(seen.filter(isPage))] : [],
    ways: strengths,
  };
}

/* The one trail of this tab, for the links and for the canvas behind them. */

let current: Trail | undefined;
const listeners = new Set<() => void>();

export function getTrail(): Trail {
  if (current) return current;
  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. Then the trail only lives as long as the page.
  }
  return (current = parseTrail(stored));
}

/** Returns the function that stops listening. */
export function onTrail(listen: () => void): () => void {
  listeners.add(listen);
  return () => {
    listeners.delete(listen);
  };
}

export function recordVisit(pathname: string): void {
  const before = getTrail();
  const next = follow(before, pageOf(pathname));
  if (next === before) return;
  current = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // See above.
  }
  for (const listen of listeners) listen();
}
