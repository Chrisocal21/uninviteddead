/** The portable generator: a propane tank on, a pull on the cord, light and a lot of noise. Pure rules, no drawing (`powerView.ts` draws it). There is one, in the volunteer fire station, and you can take it home. */
import type { Pt } from '../land/valley/types';
import { FURTHEST } from '../world/places';

/** `left`: game hours it still runs. `held`: somebody carries it. `propane`: it runs on tanks alone. One from a save before Dec 31, 2026 has no such mark: it burned gas, still does, and takes a tank as well. */
export type Generator = { x: number; y: number; z: number; yaw: number; left: number; on: boolean; held: boolean; propane?: true };
/** Game hours a can of gas and a propane tank last, and the most there is on it. A tank is about one night. */
export const CAN = 6, BOTTLE = 10, TANK = 12;
export type Fuel = 'propaneTank' | 'gas';
export const FUELS: readonly Fuel[] = ['propaneTank', 'gas'];
const lasts = (f: Fuel) => (f === 'gas' ? CAN : BOTTLE);
/** How far off the dead hear it (m): all of them within this come and look. How often they do (s). */
export const LOUD = 45, CALLS = 4;
/** One pull in so many starts it, but never more than this many pulls. */
export const PULLS = 3, LUCK = 0.45;
/** How big it is (m): across, front to back and high. */
export const SIZE = { long: 0.6, deep: 0.42, high: 0.47 };

export const takes = (g: Generator, f: Fuel) => f === 'propaneTank' || !g.propane;
export const canPour = (g: Generator, f: Fuel) => takes(g, f) && g.left + lasts(f) <= TANK + 1e-6;
export const pour = (g: Generator, f: Fuel) => { if (!canPour(g, f)) return false; g.left += lasts(f); return true; };
/** A pull on the cord, the `n`th since it last ran. */
export function pull(g: Generator, n: number, rnd: () => number = Math.random): 'dry' | 'cough' | 'runs' {
  if (g.left <= 0) return 'dry'; if (n < PULLS && rnd() > LUCK) return 'cough';
  g.on = true; return 'runs';
}
/** Time goes by (game hours). True when it has just run dry. */
export function burn(g: Generator, hours: number): boolean {
  if (!g.on || hours <= 0) return false; g.left = Math.max(0, g.left - hours); if (g.left > 0) return false;
  g.on = false; return true;
}
/** What to say about what is left. */
export const gauge = (g: Generator) => (g.left <= 0 ? 'It is empty' : `Enough for about ${Math.max(1, Math.round(g.left))} more hour${Math.round(g.left) > 1 ? 's' : ''}`);
/** Its corners on the map. */
export const round = (g: Pt & { yaw: number }, spare = 0): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const u = a * (SIZE.long / 2 + spare), v = b * (SIZE.deep / 2 + spare); return { x: g.x + u * Math.cos(g.yaw) + v * Math.sin(g.yaw), z: g.z - u * Math.sin(g.yaw) + v * Math.cos(g.yaw) }; });
/** Out of a save, or null if there is none in it. `half`: from the middle of its place to the edge (m). */
export function generatorOf(v: unknown, half = FURTHEST): Generator | null {
  if (!v || typeof v !== 'object') return null; const g = v as Record<string, unknown>;
  if (![g.x, g.y, g.z, g.yaw, g.left].every((n) => typeof n === 'number' && Number.isFinite(n)) || Math.abs(g.x as number) > half || Math.abs(g.z as number) > half) return null;
  const left = Math.min(TANK, Math.max(0, g.left as number)); return { x: g.x as number, y: g.y as number, z: g.z as number, yaw: g.yaw as number, left, on: g.on === true && left > 0 && g.held !== true, held: g.held === true, ...(g.propane === true ? { propane: true as const } : {}) };
}
