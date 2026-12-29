/** The portable generator: gas in, a pull on the cord, light and a lot of noise. Pure rules, no drawing (`powerView.ts` draws it). There is one, in the workshop, and you can take it home. */
import type { Pt } from '../land/valley/types';

/** `left`: game hours of gas in it. `held`: somebody carries it. */
export type Generator = { x: number; y: number; z: number; yaw: number; left: number; on: boolean; held: boolean };
/** Game hours one can of gas lasts, and the most it holds. */
export const CAN = 6, TANK = 12;
/** How far off the dead hear it (m): all of them within this come and look. How often they do (s). */
export const LOUD = 45, CALLS = 4;
/** One pull in so many starts it, but never more than this many pulls. */
export const PULLS = 3, LUCK = 0.45;
/** How big it is (m): across, front to back and high. */
export const SIZE = { long: 0.6, deep: 0.42, high: 0.47 };

export const canPour = (g: Generator) => g.left + CAN <= TANK + 1e-6;
export const pour = (g: Generator) => { if (!canPour(g)) return false; g.left += CAN; return true; };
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
/** What to say about the gas in it. */
export const gauge = (g: Generator) => (g.left <= 0 ? 'It is dry' : `Gas for about ${Math.max(1, Math.round(g.left))} more hour${Math.round(g.left) > 1 ? 's' : ''}`);
/** Its corners on the map. */
export const round = (g: Pt & { yaw: number }, spare = 0): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const u = a * (SIZE.long / 2 + spare), v = b * (SIZE.deep / 2 + spare); return { x: g.x + u * Math.cos(g.yaw) + v * Math.sin(g.yaw), z: g.z - u * Math.sin(g.yaw) + v * Math.cos(g.yaw) }; });
/** Out of a save, or null if there is none in it. */
export function generatorOf(v: unknown): Generator | null {
  if (!v || typeof v !== 'object') return null; const g = v as Record<string, unknown>;
  if (![g.x, g.y, g.z, g.yaw, g.left].every((n) => typeof n === 'number' && Number.isFinite(n)) || Math.abs(g.x as number) > 800 || Math.abs(g.z as number) > 800) return null;
  const left = Math.min(TANK, Math.max(0, g.left as number)); return { x: g.x as number, y: g.y as number, z: g.z as number, yaw: g.yaw as number, left, on: g.on === true && left > 0 && g.held !== true, held: g.held === true };
}
