/**
 * How far off a deer sees and hears you. From Least Concern's enemies/senses.ts, whose idea came from Popelyshche's
 * `js/entities.js` by maksimsonik07-max (MIT, licenses/popelyshche-LICENSE.txt). Sneaking, standing still, the dark and thick
 * woods all help you; running does not.
 */
export type You = { x: number; z: number; crouching: boolean; running: boolean; moving: boolean };

/** Sees a person walking upright, in daylight, in the open (m). */
export const SIGHT = 34;
/** Closer than this it notices you whatever way it faces (m). */
export const TOUCH = 2.5;

/** `woods` is how thick the forest is round the deer, 0 to 1. */
export function sightRange(you: You, night: boolean, grazing: boolean, woods: number): number {
  return SIGHT * (you.crouching ? 0.45 : you.running ? 1.3 : 1) * (you.moving ? 1 : 0.6) * (night ? 0.65 : 1) * (grazing ? 0.65 : 1) * (1 - 0.35 * woods);
}
/** How far your footsteps carry to a deer (m). */
export const stepNoise = (you: You): number => !you.moving ? 0 : you.crouching ? 3 : you.running ? 26 : 14;
/** Eyes on the sides of its head: it sees all round but for a narrow blind spot behind. Heading `yaw` faces (sin, cos); dx, dz run from the deer to you. */
export const inView = (yaw: number, dx: number, dz: number): boolean => Math.sin(yaw) * dx + Math.cos(yaw) * dz > -0.82 * Math.hypot(dx, dz);
