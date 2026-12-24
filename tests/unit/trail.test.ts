import { describe, expect, it } from "vitest";

import {
  EMPTY_TRAIL,
  follow,
  pageOf,
  parseTrail,
  STRONGEST,
  suggest,
  type Trail,
  wayBetween,
  wayTo,
} from "@/components/shell/trail";
import { navItems } from "@/content/site";
import { mapFibres, mapOrder, mapPages } from "@/content/site-map";
import { glideStart } from "@/lib/utils/glide";

const walk = (...pages: (string | null)[]) =>
  pages.reduce<Trail>(follow, EMPTY_TRAIL);

describe("the map", () => {
  const pages = mapPages.map(({ href }) => href);

  it("has a cell for every page of the navigation, and the CV", () => {
    for (const { href } of navItems) expect(pages).toContain(href);
    expect(pages).toContain("/cv");
  });

  it("can reach every cell, and suggests each one", () => {
    for (const page of pages)
      expect(wayTo(mapFibres, "/", page).at(-1)).toBe(page);
    expect([...mapOrder].sort()).toEqual([...pages].sort());
  });
});

describe("pageOf", () => {
  it("counts a page below another one as that page", () => {
    expect(pageOf("/")).toBe("/");
    expect(pageOf("/projects/uniconnect")).toBe("/projects");
  });

  it("knows no cell for pages that are not on the map", () => {
    expect(pageOf("/privacy")).toBeNull();
    expect(pageOf("/nothing-here")).toBeNull();
  });
});

describe("follow", () => {
  it("remembers pages once and counts ways in both directions", () => {
    const trail = walk("/", "/about", "/", "/projects");
    expect(trail.seen).toEqual(["/", "/about", "/projects"]);
    expect(trail.ways).toEqual({ "/|/about": 2, "/|/projects": 1 });
    expect(trail.here).toBe("/projects");
  });

  it("returns the same trail when the page stays the same", () => {
    const trail = walk("/");
    expect(follow(trail, "/")).toBe(trail);
  });

  it("goes on from the last known page after one that is not on the map", () => {
    const trail = walk("/", null);
    expect(trail.here).toBeNull();
    expect(follow(trail, "/cv").ways).toEqual({ "/|/cv": 1 });
  });

  it("stops at the strongest connection", () => {
    const back = Array.from({ length: 20 }, (_, i) => (i % 2 ? "/" : "/cv"));
    expect(walk(...back).ways["/|/cv"]).toBe(STRONGEST);
  });
});

describe("suggest", () => {
  it("starts with the projects and ends with writing to Jawad", () => {
    expect(suggest(walk("/"))).toBe("/projects");
    const rest = mapOrder.filter((page) => page !== "/contact");
    expect(suggest(walk(...rest))).toBe("/contact");
    expect(suggest(walk(...mapOrder))).toBeNull();
  });
});

describe("wayTo", () => {
  const ways = [
    ["a", "b"],
    ["b", "c"],
    ["c", "d"],
    ["a", "d"],
  ] as const;

  it("takes the shortest way, also against the direction of a fibre", () => {
    expect(wayTo(ways, "a", "c")).toHaveLength(3);
    expect(wayTo(ways, "d", "a")).toEqual(["d", "a"]);
    expect(wayTo(ways, "a", "a")).toEqual(["a"]);
  });

  it("is empty when there is no way", () => {
    expect(wayTo(ways, "a", "z")).toEqual([]);
  });
});

describe("parseTrail", () => {
  it("reads back what was stored", () => {
    const trail = walk("/", "/about", "/projects");
    const read = parseTrail(JSON.stringify(trail));
    expect(read).toEqual({ ...trail, here: null });
  });

  it("starts anew when there is nothing or nonsense", () => {
    for (const stored of [null, "", "{", "null", "7", '"text"'])
      expect(parseTrail(stored)).toEqual(EMPTY_TRAIL);
  });

  it("drops what cannot be true", () => {
    const stored = {
      last: "/evil",
      seen: ["/", "/", 5, "/evil"],
      ways: {
        [wayBetween("/", "/cv")]: 999,
        "/cv|/": 1,
        "/|/evil": 1,
        "/|/about": "many",
        "/|/blog": -2,
        "/|/": 1,
      },
    };
    expect(parseTrail(JSON.stringify(stored))).toEqual({
      here: null,
      last: null,
      seen: ["/"],
      ways: { "/|/cv": STRONGEST },
    });
    expect(parseTrail('{"seen":"/","ways":null}')).toEqual(EMPTY_TRAIL);
  });
});

describe("glideStart", () => {
  it("glides all the way when it is near", () => {
    expect(glideStart(0, 1500, 900)).toBe(0);
  });

  it("jumps close to a far goal, from either side", () => {
    expect(glideStart(0, 9000, 900)).toBe(8280);
    expect(glideStart(9000, 0, 900)).toBe(720);
  });
});
