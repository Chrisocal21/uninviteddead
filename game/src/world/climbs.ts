/** Solid things low enough to climb: you bump into their sides, and stand on their tops. Pure rules, no drawing. */
import { sdPolygon } from '../land/valley/geom';
import type { Pt } from '../land/valley/types';
import { walls } from './solid';

export type Climb = { points: Pt[]; y0: number; y1: number; /** A step of a stair: you walk up it, and it only stops you where it is too high for one step. */ stair?: true };
/** How far a foot can hang over an edge (m), and how high a body is that has to fit under something. */
const TOE = 0.12, TALL = 1.8, SKIN = 0.05, /** A body is wider than one step is deep, so it has to clear the next two (m). */ STRIDE = 0.45, over = (c: Climb) => (c.stair ? STRIDE : SKIN);
/** Things are looked up by squares this wide, from no further off than `EDGE` (m). */
const CELL = 8, EDGE = 2;
export function climbs(all: Climb[]) {
  const list = all.map((c) => { const x = c.points.reduce((s, p) => s + p.x, 0) / c.points.length, z = c.points.reduce((s, p) => s + p.z, 0) / c.points.length; return { ...c, x, z, r: Math.max(...c.points.map((p) => Math.hypot(p.x - x, p.z - z))), out: walls([c.points]) }; });
  const cells = new Map<string, typeof list>(), cell = (v: number) => Math.floor(v / CELL), none: typeof list = [];
  for (const c of list) for (let j = cell(c.z - c.r - EDGE); j <= cell(c.z + c.r + EDGE); j++) for (let i = cell(c.x - c.r - EDGE); i <= cell(c.x + c.r + EDGE); i++) { const k = `${i},${j}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(c); }
  const near = (x: number, z: number, r: number) => (cells.get(`${cell(x)},${cell(z)}`) ?? none).filter((c) => Math.hypot(c.x - x, c.z - z) < c.r + r);
  return {
    push(x: number, z: number, r: number, feet = -Infinity): Pt | null {
      let p: Pt = { x, z }, moved = false;
      for (const c of near(x, z, r + 0.5)) if (feet < c.y1 - over(c) && feet + TALL > c.y0) { const q = c.out(p.x, p.z, r); if (q) { p = q; moved = true; } }
      return moved ? p : null;
    },
    /** This one is gone: the outline it was made of. */
    drop(points: Pt[]) { for (const l of cells.values()) { const i = l.findIndex((c) => c.points === points); if (i >= 0) l.splice(i, 1); } },
    /** The highest top here that is no higher than `most`, or -Infinity. */
    topAt(x: number, z: number, most: number): number {
      let y = -Infinity;
      for (const c of near(x, z, TOE)) if (c.y1 <= most + over(c) && c.y1 > y && sdPolygon({ x, z }, c.points) < TOE) y = c.y1;
      return y;
    },
  };
}
