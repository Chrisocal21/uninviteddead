/** The steps in front of the doors, as something to stand on: drawn in `fronts.ts`, and here how high they are under a foot. Used to be only a picture, and you walked through them. Pure rules, no drawing. */
import type { Climb } from './climbs';

/** How deep the top one is, the others, and how high the pipe beside them stands (m). */
export const LAND = 1.1, TREAD = 0.3, RAIL = 0.88;
/** (x, z): on the wall, in front of the middle of the door. (nx, nz): away from the wall. `y`: the door's floor. `w`: how wide. `drop`: how far down the ground is. `n`: how many. `from`: how far out the top one begins. No `n`: a plain slope, `long` from the wall to the ground. */
export type Stoop = { x: number; z: number; nx: number; nz: number; y: number; w: number; drop: number; n: number; from: number; rail: boolean; long?: number };
/** A door high over a slope gets steeper ones, never so steep that nobody can walk up. */
export const countFor = (drop: number) => Math.min(20, Math.max(1, Math.min(12, Math.ceil(drop / 0.2)), Math.ceil(drop / 0.27)));
/** How far down they have to go where the ground falls away from the door: to where the last one stands. `groundAt`: how high the ground is over the door's floor, so far out. */
export function dropFor(drop: number, from: number, groundAt: (out: number) => number): number { for (let i = 0; i < 6; i++) { const low = -groundAt(from + LAND + (countFor(drop) - 1) * TREAD); if (low <= drop + 0.05 || low > drop + 1.5) break; drop = low; } return drop; }
/** How far out the last one ends. */
export const reachOf = (s: Pick<Stoop, 'n' | 'from' | 'long'>) => s.long ?? s.from + LAND + (s.n - 1) * TREAD;
/** How high it is over the door's floor, so far out: a slope over the edges, so a foot does not catch on them. */
const heightAt = (s: Stoop, out: number) => (s.long ? -0.03 - (s.drop * Math.max(0, out)) / s.long : -0.02 - Math.min(s.drop, (Math.max(0, out - s.from - LAND) / TREAD) * (s.drop / s.n)));
const CELL = 8;

export function stoopsOf(all: readonly Stoop[]): { at(x: number, z: number): number; rails: Climb[] } {
  const cells = new Map<string, Stoop[]>(), cell = (v: number) => Math.floor(v / CELL), none: Stoop[] = [];
  for (const s of all) { const r = reachOf(s) + TREAD + s.w; for (let j = cell(s.z - r); j <= cell(s.z + r); j++) for (let i = cell(s.x - r); i <= cell(s.x + r); i++) { const k = `${i},${j}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(s); } }
  return {
    at(x, z) {
      let y = -Infinity;
      for (const s of cells.get(`${cell(x)},${cell(z)}`) ?? none) { const dx = x - s.x, dz = z - s.z, out = dx * s.nx + dz * s.nz; if (out < -0.05 || out > reachOf(s) + (s.long ? 0 : TREAD) || Math.abs(dx * s.nz - dz * s.nx) > s.w / 2) continue; y = Math.max(y, s.y + heightAt(s, out)); }
      return y;
    },
    /** The pipes beside them, in pieces that come down with the steps. */
    rails: all.filter((s) => s.rail).flatMap((s) => {
      const top = s.from + LAND, end = reachOf(s) + TREAD * 0.5, cuts = [Math.max(0.06, s.from + 0.1), top]; for (let o = top + 2 * TREAD; o < end; o += 2 * TREAD) cuts.push(o); cuts.push(end);
      return [-1, 1].flatMap((k) => cuts.slice(1).map((to, i): Climb => { const u = k * (s.w / 2 - 0.05), at = (o: number, v: number) => ({ x: s.x + s.nx * o + s.nz * v, z: s.z + s.nz * o - s.nx * v }); return { points: [at(cuts[i], u - 0.03), at(to, u - 0.03), at(to, u + 0.03), at(cuts[i], u + 0.03)], y0: s.y - s.drop - 0.3, y1: s.y + RAIL + heightAt(s, cuts[i]) }; }));
    }),
  };
}
