/** Old tires: what a heap of them is made of, and what of it you bump into. Where the heaps lie is in `clutter.ts`. Pure rules; `tiresView.ts` draws them. */
import type { Pt } from '../land/valley/types';
import type { Climb } from './climbs';
import { sizeOf, type ThingName } from './things';

/** One thing in a heap: the middle of its foot (m; `x` along the wall behind the heap, `z` out from it), how it is turned, and how far it is tipped forward (radians). */
export type Lain = { thing: ThingName; x: number; y: number; z: number; yaw: number; lean: number };
/** The ground a heap takes and a single one: along the wall, out from it, and how high it is (m). */
export const HEAP = [1.95, 1.15, 0.81] as const, LONE = [0.72, 0.72, 0.2] as const;

type Round = { x: number; z: number; r: number; high: number };
const lies = (thing: ThingName, x: number, z: number, yaw = 0): Lain => ({ thing, x, y: 0, z, yaw, lean: 0 });
/** Leans on something round from the side `way`, tipped back by `tip`: its upper edge touches, and the back edge of its foot is on the ground. */
function leans(thing: ThingName, on: Round, way: number, tip: number): Lain {
  const [, high, deep] = sizeOf(thing), c = Math.cos(tip), s = Math.sin(tip), up = Math.min(high * 0.98, (on.high - 0.02) / c), off = on.r + up * s + 0.4 * deep * c;
  return { thing, x: on.x + Math.sin(way) * off, y: 0.42 * deep * s, z: on.z + Math.cos(way) * off, yaw: way, lean: -tip };
}
const pile = (x: number, z: number): Round => ({ x, z, r: 0.345, high: 0.81 }), flat: Round = { x: -0.44, z: -0.16, r: 0.345, high: 0.2 };
/** A stack with a wheel against it and one that rolled off; a stack with a bare rim; one on the ground with a rim on its edge, and another. */
export const HEAPS: readonly (readonly Lain[])[] = [
  [lies('tires', -0.56, -0.2), leans('wheel', pile(-0.56, -0.2), 0.65, 0.22), lies('tire', 0.6, -0.12, 2.1)],
  [lies('tires', 0.1, -0.2, 1.9), leans('rim', pile(0.1, -0.2), 0.85, 0.3)],
  [lies('tire', flat.x, flat.z, 4), leans('rim', flat, 1.1, 1), lies('tire', 0.6, 0.14, 0.7)],
];
/** In a workshop: the stack in the corner of its place, and the wheel against it. */
export const INDOORS: readonly Lain[] = [lies('tires', -0.14, -0.16, 0.5), leans('wheel', pile(-0.14, -0.16), 0.8, 0.2)];
/** What lies there: a heap, by its luck and as in a mirror half of the time, or a single one. */
export function laidOf(kind: 'tires' | 'tire', seed: number): Lain[] {
  return kind === 'tire' ? [lies('tire', 0, 0, seed % 6)] : HEAPS[seed % HEAPS.length].map((t) => (seed % 2 ? t : { ...t, x: -t.x, yaw: -t.yaw }));
}
/** What of it is solid. What lies flat is not: you step over it. `at`: from the heap to the land. */
export function solidTires(laid: readonly Lain[], at: (x: number, z: number) => Pt, y0: number, ground: number): Climb[] {
  return laid.flatMap((t) => {
    const [w, h, d] = sizeOf(t.thing), c = Math.cos(t.yaw), s = Math.sin(t.yaw), top = h * Math.cos(t.lean), back = h * Math.sin(t.lean) - d / 2; if (h < 0.3) return [];
    return [{ points: [[-w / 2, back], [w / 2, back], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => at(t.x + u * c + v * s, t.z - u * s + v * c)), y0, y1: ground + top }];
  });
}
