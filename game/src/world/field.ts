/**
 * The school's field, across Main Street from the school: the one flat open ground in town (it falls half a metre over its whole length). In 2019 everybody was told to go there, and all the arrows point to it.
 * The real football field lies just west of our square, so ours stands where the town has its ball field.
 */
import type { Pt } from '../land/valley/types';

/** The middle of it, which way it lies (its long side along x at 0), how long and wide it is with the track round it, and how round that is at its ends (m). */
export const FIELD = { x: -235, z: 109, yaw: 0, long: 92, wide: 56, round: 24, /** How wide the track is. */ track: 4.6 };
/** The way in from Main Street, where the arrows end. */
export const FIELD_GATE: Pt = { x: -217, z: 141.5 };
/** How far a spot is out of the field (below 0: in it), to the outer edge of the track (`inner`: to its inner edge). */
export function outOfField(x: number, z: number, inner = false): number {
  const cut = inner ? FIELD.track : 0, c = Math.cos(FIELD.yaw), s = Math.sin(FIELD.yaw), dx = x - FIELD.x, dz = z - FIELD.z, r = FIELD.round - cut, u = Math.abs(dx * c - dz * s) - FIELD.long / 2 + cut + r, v = Math.abs(dx * s + dz * c) - FIELD.wide / 2 + cut + r;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
}
