import type { NeuronGraph } from "./graph";

/**
 * The order in which a signal reaches the cells when the page opens: for each
 * cell, how many hops it is away from the start.
 *
 * This is a breadth-first search. The queue hands out the cells in the order
 * they were found, so every cell gets its shortest distance, and `hops` doubles
 * as the list of visited cells, so none is reached twice. Signals normally flow
 * one way, but here they follow connections both ways, or some cells would stay
 * dark. Cells without any path to the start begin a wave of their own.
 *
 * O(cells + connections).
 */
export function wakeOrder(graph: NeuronGraph): Map<number, number> {
  const hops = new Map<number, number>();
  for (const { id: start } of graph.cells()) {
    if (hops.has(start)) continue;
    hops.set(start, 0);
    const queue = [start];
    // `for of` also visits what is added to the list while it runs.
    for (const id of queue) {
      const next = hops.get(id)! + 1;
      for (const neighbour of [...graph.targets(id), ...graph.sources(id)]) {
        if (hops.has(neighbour)) continue;
        hops.set(neighbour, next);
        queue.push(neighbour);
      }
    }
  }
  return hops;
}
