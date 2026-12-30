/**
 * Long outlines that are really rows of shops with walls in common. Where each shop starts, how deep it is and how high it stands were measured off the same laser survey
 * the roofs come from (USGS 3DEP, 2016, public domain). What they sold is made up (`trades.ts`). Pure rules, no drawing.
 */
import type { Pt } from '../land/valley/types';
import type { Building, TracedFile } from './traced';

/** `to`: where it ends, metres along the front (it starts where the one before it ended). `ground`: in front of it; `top` of its walls and `ridge` of its roof (world metres). */
export type Shop = { to: number; deep: number; ground: number; top: number; ridge?: number; floors?: number };
export type Row = { id: number; /** The ends of the front, the western one first. */ a: Pt; b: Pt; /** Which way it goes back from the street: 1 south, -1 north. */ back: 1 | -1; shops: Shop[]; /** Something of its own behind them. */ behind?: Omit<Building, 'id'>[] };
/** Numbers for the new ones: far from the survey's and from those Chris draws. */
export const FIRST = 5000, EACH = 40;

/** The outlines with the rows cut up. The first shop of a row takes the place of the whole one and the others go to the end, so every other building keeps its number. An outline Chris has redrawn stays as he drew it. */
export function rowed(buildings: Building[], rows: Row[], drawn: TracedFile = { v: 1, buildings: [] }): Building[] {
  const out = [...buildings];
  for (const { id, a, b, back, shops, behind = [] } of rows) {
    const at = out.findIndex((o) => o.id === id); if (at < 0 || drawn.buildings.some((t) => t.id === id && (t.points || t.gone))) continue;
    const L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, spot = (t: number, d: number): Pt => ({ x: a.x + ux * t - uz * d * back, z: a.z + uz * t + ux * d * back });
    const parts = shops.map((s, k): Building => {
      const from = k ? shops[k - 1].to : 0;
      return { id: k ? FIRST + id * EACH + k : id, kind: out[at].kind, low: Math.min(out[at].low, s.ground), high: s.ground, points: [spot(from, 0), spot(s.to, 0), spot(s.to, s.deep), spot(from, s.deep)], floors: s.floors ?? 1, roof: s.ridge === undefined ? 'flat' : 'gable', front: spot((from + s.to) / 2, 0), top: s.top, ridge: s.ridge };
    });
    out.push(...parts.slice(1), ...behind.map((o, k) => ({ ...o, id: FIRST + id * EACH + shops.length + k }))); out[at] = parts[0];
  }
  return out;
}
