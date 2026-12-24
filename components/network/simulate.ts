import type { NeuronGraph } from "./graph";

/** A signal on its way from one cell to the next. */
export type Pulse = {
  from: number;
  to: number;
  /** From 1, right after a click, down to `WEAKEST`. */
  strength: number;
  startedAt: number;
  duration: number;
};

/** What each hop leaves of a signal. */
export const DECAY = 0.8;
/** A signal below this no longer makes a cell fire. */
export const WEAKEST = 0.2;
/** How long a cell rests after firing, in milliseconds. */
export const REST = 700;
/** Charge at which a cell fires by itself. */
export const THRESHOLD = 1;
/** Milliseconds until an untouched cell has lost about two thirds of its charge. */
const LEAK = 900;
const GLOW_FADE = 520;
const PIXELS_PER_MS = 0.42;

type State = { charge: number; glow: number; restsUntil: number };

/**
 * How signals move, loosely after a "leaky integrate-and-fire" neuron: a cell
 * collects charge, slowly loses it, fires past a threshold and then rests.
 *
 * A signal spreads breadth-first: a cell that fires sends a pulse to all its
 * targets, and each of those fires when its pulse arrives. Two rules make sure
 * that it always dies out, also when connections form a circle:
 *  1. every hop multiplies the strength by DECAY, and below WEAKEST it stops,
 *     so no signal is longer than log(WEAKEST) / log(DECAY), about 7 hops;
 *  2. a resting cell ignores pulses, so two waves can't multiply each other.
 *
 * One step costs O(cells + pulses).
 */
export class Simulation {
  private readonly states = new Map<number, State>();
  private flying: Pulse[] = [];
  private now = 0;
  /** How often a cell has fired since the start. */
  fired = 0;

  constructor(private readonly graph: NeuronGraph) {}

  get pulses(): readonly Pulse[] {
    return this.flying;
  }

  /** How brightly a cell shines, from 0 to 1. */
  glowOf(id: number): number {
    const state = this.states.get(id);
    return state ? Math.min(1, Math.max(state.glow, state.charge * 0.55)) : 0;
  }

  private stateOf(id: number): State {
    let state = this.states.get(id);
    if (!state) {
      state = { charge: 0, glow: 0, restsUntil: 0 };
      this.states.set(id, state);
    }
    return state;
  }

  /** Makes a cell fire. False when it doesn't exist, rests, or the signal is too weak. */
  fire(id: number, strength = 1): boolean {
    const cell = this.graph.get(id);
    if (!cell || strength < WEAKEST) return false;
    const state = this.stateOf(id);
    if (this.now < state.restsUntil) return false;

    state.charge = 0;
    state.glow = Math.max(state.glow, strength);
    state.restsUntil = this.now + REST;
    this.fired += 1;

    const passedOn = strength * DECAY;
    if (passedOn < WEAKEST) return true;
    for (const targetId of this.graph.targets(id)) {
      const target = this.graph.get(targetId)!;
      const distance = Math.hypot(target.x - cell.x, target.y - cell.y);
      this.flying.push({
        from: id,
        to: targetId,
        strength: passedOn,
        startedAt: this.now,
        duration: Math.min(1400, Math.max(220, distance / PIXELS_PER_MS)),
      });
    }
    return true;
  }

  /** Lights a cell up without sending anything on. */
  light(id: number): void {
    if (this.graph.get(id)) this.stateOf(id).glow = 1;
  }

  /** Adds charge, for example while the cursor is near. Enough of it fires the cell. */
  excite(id: number, amount: number): void {
    if (!this.graph.get(id)) return;
    const state = this.stateOf(id);
    if (this.now < state.restsUntil) return;
    state.charge += amount;
    if (state.charge >= THRESHOLD) this.fire(id, 0.6);
  }

  /** Moves time forward by `elapsed` milliseconds. */
  step(elapsed: number): void {
    this.now += elapsed;
    const keptCharge = Math.exp(-elapsed / LEAK);
    const keptGlow = Math.exp(-elapsed / GLOW_FADE);
    for (const [id, state] of this.states) {
      if (!this.graph.get(id)) {
        this.states.delete(id);
        continue;
      }
      state.charge *= keptCharge;
      state.glow *= keptGlow;
    }

    // Collected first: a cell that fires adds new pulses to the list.
    const arrived: Pulse[] = [];
    this.flying = this.flying.filter((pulse) => {
      if (!this.graph.isConnected(pulse.from, pulse.to)) return false;
      if (this.now - pulse.startedAt < pulse.duration) return true;
      arrived.push(pulse);
      return false;
    });
    for (const { to, strength } of arrived) this.fire(to, strength);
  }

  /** How far a pulse has come, from 0 to 1. */
  progress(pulse: Pulse): number {
    return Math.min(1, (this.now - pulse.startedAt) / pulse.duration);
  }

  /** Stops every signal at once. */
  calm(): void {
    this.flying = [];
    this.states.clear();
  }
}
