/** The ambulance beside the road broke down, and this is what they left. Where it lies: pure rules, no drawing (`breakdownView.ts`). */
import type { Pt } from '../land/valley/types';

/**
 * It broke down: the hood is up and one wheel is off (`cars/rigs.ts`). So they rolled whoever was on the stretcher over the sidewalk to the edge of the road, where another ambulance took them, and left everything where it fell.
 * Nobody says so. In the ambulance's own frame: `u` forward, `v` to the right, which is the side of the road (m), and how far it is turned.
 */
export const LEFT = {
  stretcher: { u: -5.95, v: 0.72, turn: 0.52 }, blanket: { u: -4.75, v: -0.35, turn: 0.9 }, bag: { u: -4.55, v: 0.95, turn: -0.5 }, /** What fell out of it. */ things: { u: -5.05, v: 1.3, turn: 0.2 },
  /** Two warning triangles on the curb behind it, for whoever came along. One still stands. */ triangle: { u: -12.3, v: -1.45, turn: 1.1 }, fallen: { u: -9.4, v: -0.1, turn: 0.7 },
} as const;
export type LeftThere = keyof typeof LEFT;
/** Long, wide and high (m). */
export const STRETCHER = [1.95, 0.6, 0.9] as const;
export const leftAt = (it: { x: number; z: number; yaw: number }, what: LeftThere): Pt & { yaw: number } => { const { u, v, turn } = LEFT[what], c = Math.cos(it.yaw), s = Math.sin(it.yaw); return { x: it.x + u * c + v * s, z: it.z - u * s + v * c, yaw: it.yaw + turn }; };
