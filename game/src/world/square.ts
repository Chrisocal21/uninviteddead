/** What every place is made from: the file bake.py wrote for it, as streets, buildings and bridges. */
import type { Site } from './grounds';
import type { BridgeEnd, Pt, Road } from '../land/valley/types';
import type { TradeName } from './trades';
import type { Years } from './age';
import type { Clutter } from './clutter';
import type { Layout } from '../land/valley/types';
import { sdPolygon } from '../land/valley/geom';
import { PLANS, type PlanName } from './plans';
import { along, type Plot } from './plots';

export type Bridge = { half: number; paint: number; a: { x: number; z: number; y: number }; b: { x: number; z: number; y: number } };
export type Open = { plot: number; plan: PlanName };
/** One place, ready to be built. */
export type Area = { layout: Layout; plots: Plot[]; bridges: Bridge[]; open: Open[]; /** What each shop is, by plot. */ trades: Map<number, TradeName | null>; clutter: Clutter; /** The buildings made of the building kit, by plot. */ kit: number[]; /** How old each building is and what it tells, by plot (`age.ts`). */ years: Years[]; /** How many of each there were before the land grew. The ones after these stand on the new land round it, and are clean so far. */ first?: { plots: number; roads: number; walks: number; items: number }; /** Big pieces of their own (`grounds.ts`). */ sites?: Site[] };
type Baked = { roads: { kind: string; half: number; paint: number; points: number[][] }[]; bridges: { half: number; paint: number; a: number[]; b: number[] }[] };

export const pts = (list: number[][]): Pt[] => list.map(([x, z]) => ({ x, z }));
const end = ([x, z, y]: number[]) => ({ x, z, y });
export const roadsOf = (data: Baked): Road[] => data.roads.map((r, i) => ({ name: `road ${i}`, kind: r.kind as 'paved' | 'gravel', half: r.half, paint: r.paint, points: pts(r.points) }));
export const bridgesOf = (data: Baked, surveyed: readonly (number[] | null)[] = []): Bridge[] => data.bridges.map((span, i) => {
  const a = end(span.a), b = end(span.b), fitting = surveyed[i];
  if (fitting?.length === 2 && fitting.every(Number.isFinite)) [a.y, b.y] = fitting;
  return { half: span.half, paint: span.paint, a, b };
});
export const bridgeEnds = ({ half, a, b }: Bridge): BridgeEnd[] => {
  const length = Math.hypot(b.x - a.x, b.z - a.z), x = (b.x - a.x) / length, z = (b.z - a.z) / length, pitch = (b.y - a.y) / length;
  return [{ ...a, half, nx: -x, nz: -z, pitch: -pitch }, { ...b, half, nx: x, nz: z, pitch }];
};
/** The ground under a bridge, where no tree can grow up through the deck. */
export const under = ({ half, a, b }: Bridge): Pt[] => {
  const L = Math.hypot(b.x - a.x, b.z - a.z), nx = (-(b.z - a.z) / L) * half, nz = ((b.x - a.x) / L) * half;
  return [{ x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz }, { x: b.x - nx, z: b.z - nz }, { x: a.x - nx, z: a.z - nz }];
};
export const plotAt = (plots: Plot[], x: number, z: number) => plots.findIndex((q) => sdPolygon({ x, z }, q.p) < 0);
/** The way out at the back of a building you can go into, which stays clear. */
export const backOf = (plots: Plot[], o: Open) => {
  const q = plots[o.plot], n = q.sides.length, b = q.sides[(q.front + 2) % n], way = PLANS[o.plan](q.sides[q.front].L, q.sides[(q.front + 1) % n].L, q.door).back, t = b.L - (way.from + way.to) / 2;
  return { from: along(b, t, 0.1), to: along(b, t, 4) };
};
/** What all real land has in common for the land's maker. */
export const REAL = { floor: 0, rim: 0, base: 'meadow', unmown: true, ridges: [], areas: [], lake: { outline: [], depth: 0, level: 0 }, river: { points: [], width0: 0, width1: 0, depth: 0 } } satisfies Partial<Layout>;
