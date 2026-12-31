/** Poisoned bait: meat with baneberries in it. The dead kneel down to it as to any dead animal, and what has eaten for a while stays down. Pure rules. */
import { FURTHEST } from '../world/places';

/** So many of the dead one lump is enough for, how long each has to be at it (s), and how many lumps lie about at once. */
export const SERVES = 3, EATS = 7, LUMPS = 8;
export type Bait = { x: number; y: number; z: number; left: number };
/** From a save, and only what makes sense. `half`: from the middle of its place to the edge (m). */
export function baitsOf(v: unknown, half = FURTHEST): Bait[] {
  return (Array.isArray(v) ? v : []).flatMap((b): Bait[] => { const { x, y, z, left } = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>; return [x, y, z, left].every((n) => typeof n === 'number' && Number.isFinite(n)) && Math.abs(x as number) <= half && Math.abs(z as number) <= half && (left as number) >= 1 ? [{ x: x as number, y: y as number, z: z as number, left: Math.min(SERVES, Math.floor(left as number)) }] : []; }).slice(-LUMPS);
}
