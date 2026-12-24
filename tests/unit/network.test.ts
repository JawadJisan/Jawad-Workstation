import { describe, expect, it } from "vitest";

import { growArbor } from "@/components/network/arbor";
import { FlightPath, NEAR } from "@/components/network/flight-path";
import {
  glyphs,
  type Letter,
  letterNetwork,
} from "@/components/network/glyphs";
import { NeuronGraph } from "@/components/network/graph";
import { SpatialGrid } from "@/components/network/grid";
import { connectNearby, seedNetwork } from "@/components/network/layout";
import { seeded } from "@/components/network/random";
import { REST, Simulation } from "@/components/network/simulate";
import { wakeOrder } from "@/components/network/wake";
import { site } from "@/content/site";
import { partnersOf, toolGroups } from "@/content/tools";

const at = (x: number, y = 0) => ({ x, y, depth: 1 as const, seed: 1 });

/** Runs until nothing is flying. Fails when that takes longer than `limit`. */
function settle(simulation: Simulation, limit = 60_000) {
  let time = 0;
  while (simulation.pulses.length) {
    simulation.step(16);
    time += 16;
    if (time > limit) throw new Error("The signal never died out.");
  }
}

describe("NeuronGraph", () => {
  it("keeps connections one-way", () => {
    const graph = new NeuronGraph();
    const [a, b] = [graph.add(at(0)), graph.add(at(10))];
    expect(graph.connect(a.id, b.id)).toBe(true);
    expect([...graph.targets(a.id)]).toEqual([b.id]);
    expect([...graph.sources(b.id)]).toEqual([a.id]);
    expect(graph.isConnected(b.id, a.id)).toBe(false);
  });

  it("refuses loops to itself, repeats and unknown cells", () => {
    const graph = new NeuronGraph();
    const [a, b] = [graph.add(at(0)), graph.add(at(10))];
    graph.connect(a.id, b.id);
    expect(graph.connect(a.id, b.id)).toBe(false);
    expect(graph.connect(a.id, a.id)).toBe(false);
    expect(graph.connect(a.id, 99)).toBe(false);
    expect(graph.connect(99, a.id)).toBe(false);
    expect([...graph.connections()]).toHaveLength(1);
  });

  it("takes both directions away with a cell and never reuses its id", () => {
    const graph = new NeuronGraph();
    const [a, b, c] = [graph.add(at(0)), graph.add(at(1)), graph.add(at(2))];
    graph.connect(a.id, b.id);
    graph.connect(b.id, c.id);
    expect(graph.remove(b.id)).toBe(true);
    expect(graph.remove(b.id)).toBe(false);
    expect([...graph.connections()]).toEqual([]);
    expect(graph.targets(a.id).size + graph.sources(c.id).size).toBe(0);
    expect(graph.add(at(3)).id).toBe(3);
  });
});

describe("SpatialGrid", () => {
  it("finds the same nearest item as checking all of them", () => {
    const random = seeded(4);
    const place = () => random() * 1000 - 200;
    const grid = new SpatialGrid<{ x: number; y: number }>(50);
    const items = Array.from({ length: 300 }, () => ({
      x: place(),
      y: place(),
    }));
    for (const item of items) grid.place(item);
    for (let round = 0; round < 200; round++) {
      const [x, y] = [place(), place()];
      const inReach = items
        .map((item) => ({ item, d: Math.hypot(item.x - x, item.y - y) }))
        .filter(({ d }) => d <= 90)
        .sort((a, b) => a.d - b.d);
      expect(grid.nearest(x, y, 90)).toBe(inReach[0]?.item);
      expect([...grid.within(x, y, 90)]).toHaveLength(inReach.length);
    }
  });

  it("follows an item that moves and forgets one that is removed", () => {
    const grid = new SpatialGrid<{ x: number; y: number }>(10);
    const item = { x: 5, y: 5 };
    grid.place(item);
    item.x = 95;
    grid.place(item);
    expect(grid.nearest(5, 5, 8)).toBeUndefined();
    expect(grid.nearest(95, 5, 8)).toBe(item);
    grid.remove(item);
    expect(grid.nearest(95, 5, 8)).toBeUndefined();
  });
});

describe("Simulation", () => {
  /** Each cell sends to the next, and the last one to the first. */
  function circle(length: number) {
    const graph = new NeuronGraph();
    const cells = Array.from({ length }, (_, i) => graph.add(at(i * 400)));
    cells.forEach((cell, i) =>
      graph.connect(cell.id, cells[(i + 1) % length].id),
    );
    return { graph, cells, simulation: new Simulation(graph) };
  }

  it("passes a signal on after a delay", () => {
    const { cells, simulation } = circle(3);
    simulation.fire(cells[0].id);
    expect(simulation.fired).toBe(1);
    simulation.step(100);
    expect(simulation.fired).toBe(1);
    simulation.step(1400);
    expect(simulation.fired).toBe(2);
    expect(simulation.glowOf(cells[1].id)).toBeGreaterThan(0.5);
  });

  it("dies out in a circle, although the cells recover in time", () => {
    const { cells, simulation } = circle(5);
    simulation.fire(cells[0].id);
    settle(simulation);
    // More than one round, and never more than the decay allows.
    expect(simulation.fired).toBeGreaterThan(5);
    expect(simulation.fired).toBeLessThanOrEqual(9);
  });

  it("dies out when every cell is connected to every other", () => {
    const graph = new NeuronGraph();
    const cells = Array.from({ length: 25 }, (_, i) => graph.add(at(i * 40)));
    for (const a of cells) for (const b of cells) graph.connect(a.id, b.id);
    const simulation = new Simulation(graph);
    simulation.fire(cells[0].id);
    settle(simulation);
  });

  it("lets a cell rest before it fires again", () => {
    const { cells, simulation } = circle(3);
    expect(simulation.fire(cells[0].id)).toBe(true);
    expect(simulation.fire(cells[0].id)).toBe(false);
    simulation.step(REST);
    expect(simulation.fire(cells[0].id)).toBe(true);
  });

  it("collects charge, leaks it, and fires past the threshold", () => {
    const { cells, simulation } = circle(3);
    simulation.excite(cells[0].id, 0.6);
    simulation.step(3000);
    simulation.excite(cells[0].id, 0.6);
    expect(simulation.fired).toBe(0);
    simulation.excite(cells[0].id, 0.6);
    expect(simulation.fired).toBe(1);
  });

  it("drops a signal when its cell is removed on the way", () => {
    const { graph, cells, simulation } = circle(3);
    simulation.fire(cells[0].id);
    graph.remove(cells[1].id);
    simulation.step(2000);
    expect(simulation.pulses).toHaveLength(0);
    expect(simulation.fired).toBe(1);
  });
});

describe("the first layout", () => {
  const size = { width: 1440, height: 900 };

  it("is the same for the same seed", () => {
    const places = (seed: number) =>
      [...seedNetwork(size, 44, seed).cells()].map(({ x, y }) => [x, y]);
    expect(places(1)).toEqual(places(1));
    expect(places(1)).not.toEqual(places(2));
  });

  it("connects a grown cell in both directions", () => {
    const graph = seedNetwork(size, 44, 1);
    const cell = graph.add({ ...at(900, 600), grown: true });
    connectNearby(graph, cell);
    expect(graph.targets(cell.id).size).toBe(2);
    expect(graph.sources(cell.id).size).toBe(1);
  });
});

it("fibres stay inside the picture and always look the same", () => {
  for (let seed = 1; seed < 200; seed++) {
    const { segments } = growArbor(seed);
    expect(segments.length).toBeGreaterThan(20);
    expect(segments.length).toBeLessThan(1500);
    for (const { x2, y2 } of segments)
      expect(Math.hypot(x2, y2)).toBeLessThanOrEqual(0.98);
  }
  expect(growArbor(5)).toEqual(growArbor(5));
});

describe("wakeOrder", () => {
  it("counts the hops, and follows connections both ways", () => {
    const graph = new NeuronGraph();
    const [a, b, c, d] = [0, 10, 20, 30].map((x) => graph.add(at(x)));
    graph.connect(a.id, b.id);
    graph.connect(c.id, b.id);
    graph.connect(c.id, d.id);
    expect([...wakeOrder(graph)]).toEqual([
      [a.id, 0],
      [b.id, 1],
      [c.id, 2],
      [d.id, 3],
    ]);
  });

  it("reaches every cell, also without a connection", () => {
    const size = { width: 1440, height: 900 };
    const graph = seedNetwork(size, 40, 7, { width: 1440, text: [] });
    graph.add(at(5000));
    expect(wakeOrder(graph).size).toBe(graph.size);
  });
});

describe("FlightPath", () => {
  it("flies on forever with the same cells", () => {
    const path = new FlightPath(5, 3);
    const before = [...path.cells];
    for (let step = 0; step < 5000; step++) path.step(0.003);
    expect(path.cells).toEqual(before);
    for (const { z } of path.cells) {
      expect(z).toBeGreaterThan(NEAR);
      expect(z).toBeLessThanOrEqual(1);
    }
  });

  it("hides a cell while it jumps from the front to the back", () => {
    expect(FlightPath.opacity(NEAR)).toBe(0);
    expect(FlightPath.opacity(1)).toBe(0);
    expect(FlightPath.opacity(0.4)).toBe(1);
  });
});

describe("letters", () => {
  it("has every letter of the name, drawn in one piece", () => {
    for (const letter of site.fullName.toUpperCase().replace(" ", "")) {
      expect(Object.keys(glyphs)).toContain(letter);
      const { cells, links } = letterNetwork(letter as Letter);
      const key = ({ x, y }: { x: number; y: number }) => `${x} ${y}`;
      const reached = new Set([key(cells[0])]);
      for (let round = 0; round < cells.length; round++)
        for (const [from, to] of links)
          if (reached.has(key(from)) || reached.has(key(to)))
            reached.add(key(from)).add(key(to));
      expect(reached.size).toBe(cells.length);
    }
  });
});

describe("tools", () => {
  const names = toolGroups.flatMap(({ tools }) =>
    tools.map(({ name }) => name),
  );

  it("only names partners that are in the list", () => {
    expect(new Set(names).size).toBe(names.length);
    for (const { tools } of toolGroups)
      for (const { worksWith } of tools)
        for (const partner of worksWith) expect(names).toContain(partner);
  });

  it("connects both ways, and leaves no tool alone", () => {
    for (const name of names) {
      const partners = partnersOf(name);
      expect(partners.length).toBeGreaterThan(0);
      expect(partners).not.toContain(name);
      for (const partner of partners)
        expect(partnersOf(partner)).toContain(name);
    }
  });
});
