import type { Point } from "../stage";

/** How far the head turns to the side, and up or down, in radians. */
export const MOST_YAW = (28 * Math.PI) / 180;
export const MOST_PITCH = (14 * Math.PI) / 180;
/** The cursor has to rest this long before the photo comes back, in milliseconds. */
export const REST = 2200;
/** How long the cursor has to stay on the eyes or the mouth to change the look. */
export const DWELL = 220;
/** How long that look stays after the cursor has left them. */
export const LINGER = 900;

/** On the picture, from 0 to 1. All photos have eyes and mouth in the same place. */
const ZONES = [
  { look: "sunglasses", left: 0.36, right: 0.64, top: 0.31, bottom: 0.405 },
  { look: "smile", left: 0.41, right: 0.59, top: 0.425, bottom: 0.52 },
] as const;

const clamp = (value: number) => Math.min(1, Math.max(-1, value));

/** The part of the way to go in this frame. The same speed at 60 and 144 Hz. */
const part = (elapsed: number, time: number) => 1 - Math.exp(-elapsed / time);

/**
 * What the figure does: where the head turns, where the eyes look, whether it is
 * the sharp photo or cells, and which look the cursor asks for. It knows nothing
 * about drawing, so it can be tested without a screen.
 */
export class Pose {
  /** Radians. Right and up are positive. */
  yaw = 0;
  pitch = 0;
  /** Where the eyes look, from -1 to 1 each way. Faster than the head. */
  readonly gaze: Point = { x: 0, y: 0 };
  /** 1 is the sharp photo, 0 is only cells. */
  solid = 1;

  private last: Point | null = null;
  private still = Infinity;
  private zone: string | null = null;
  private inZone = 0;
  private outside = 0;
  private asked: string | null = null;

  /** `cursor` is a place on the picture: 0 to 1 inside, more or less outside. */
  update(elapsed: number, cursor: Point | null): void {
    const moved =
      cursor && (cursor.x !== this.last?.x || cursor.y !== this.last.y);
    this.still = moved ? 0 : this.still + elapsed;
    this.last = cursor && { ...cursor };
    this.watchZones(elapsed, cursor);

    const awake = this.still <= REST ? cursor : null;
    const goal = awake
      ? { x: clamp((awake.x - 0.5) / 0.6), y: clamp((0.4 - awake.y) / 0.5) }
      : { x: 0, y: 0 };
    const eyes = part(elapsed, 70);
    this.gaze.x += (goal.x - this.gaze.x) * eyes;
    this.gaze.y += (goal.y - this.gaze.y) * eyes;
    const head = part(elapsed, 210);
    this.yaw += (goal.x * MOST_YAW - this.yaw) * head;
    this.pitch += (goal.y * MOST_PITCH - this.pitch) * head;

    // Only a head that looks straight can be the photo: the photo never turns.
    const straight = Math.hypot(this.yaw, this.pitch) < 0.03;
    const solid = !awake && straight ? 1 : 0;
    this.solid += (solid - this.solid) * part(elapsed, solid ? 320 : 130);
    if (Math.abs(solid - this.solid) < 0.004) this.solid = solid;
  }

  private watchZones(elapsed: number, cursor: Point | null) {
    const zone = cursor && zoneAt(cursor);
    // Crossing the face quickly changes nothing, so the looks never flicker.
    this.inZone = zone && zone === this.zone ? this.inZone + elapsed : 0;
    this.outside = zone ? 0 : this.outside + elapsed;
    this.zone = zone;
    if (zone && this.inZone >= DWELL) this.asked = zone;
    if (this.outside >= LINGER) this.asked = null;
  }

  /** The look to show: what the cursor asks for, or else the chosen one. */
  look(chosen: string): string {
    return this.asked ?? chosen;
  }
}

function zoneAt({ x, y }: Point): string | null {
  const zone = ZONES.find(
    ({ left, right, top, bottom }) =>
      x > left && x < right && y > top && y < bottom,
  );
  return zone?.look ?? null;
}
