/** The first square mile: the real land around Concrete, Washington. x runs east, z runs south, (0, 0) is the middle. */
import type { Layout, Pt, Road } from '../land/valley/types';
import { sdPolygon } from '../land/valley/geom';
import data from './places.json';
import traced from './traced.json';
import { trace, type Building, type TracedFile } from './traced';
import { OPEN_AT } from './open';
import { clutterOf } from './clutter';
import { PLANS, type PlanName } from './plans';
import { along, paving, plotOf } from './plots';

export type { Building };
export type Bridge = { half: number; paint: number; a: { x: number; z: number; y: number }; b: { x: number; z: number; y: number } };

const pts = (list: number[][]): Pt[] => list.map(([x, z]) => ({ x, z }));
const end = ([x, z, y]: number[]) => ({ x, z, y });
export const BUILDINGS: Building[] = trace(data.buildings.map((b) => ({ ...b, points: pts(b.points) })), traced as TracedFile);
export const BRIDGES: Bridge[] = data.bridges.map((b) => ({ half: b.half, paint: b.paint, a: end(b.a), b: end(b.b) }));

/** The ground under a bridge, where no tree can grow up through the deck. */
const under = ({ half, a, b }: Bridge): Pt[] => {
  const L = Math.hypot(b.x - a.x, b.z - a.z), nx = (-(b.z - a.z) / L) * half, nz = ((b.x - a.x) / L) * half;
  return [{ x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz }, { x: b.x - nx, z: b.z - nz }, { x: a.x - nx, z: a.z - nz }];
};

const ROADS: Road[] = data.roads.map((r, i) => ({ name: `road ${i}`, kind: r.kind as 'paved' | 'gravel', half: r.half, paint: r.paint, points: pts(r.points) }));
const OUTLINES = BUILDINGS.map((b) => b.points);
/** What stands on each outline. */
export const PLOTS = BUILDINGS.map((b, i) => plotOf(b, b.id, ROADS, OUTLINES.filter((_, k) => k !== i)));

/** The plot of the shop you can go into, and which of its walls faces Main Street (the one furthest south). */
const plotAt = (x: number, z: number) => PLOTS.findIndex((q) => sdPolygon({ x, z }, q.p) < 0);
export const SHOP_AT = plotAt(OPEN_AT[0].x, OPEN_AT[0].z);
const SHOP_SIDE = PLOTS[SHOP_AT].sides.reduce((best, s, i, all) => (s.a.z + s.c.z > all[best].a.z + all[best].c.z ? i : best), 0);

PLOTS[SHOP_AT].front = SHOP_SIDE; PLOTS[SHOP_AT].door = PLOTS[SHOP_AT].sides[SHOP_SIDE].L / 2;

/** Every building you can go into: its plot, and how it is laid out. */
export const OPEN: { plot: number; plan: PlanName }[] = OPEN_AT.map(({ x, z, plan }) => ({ plot: plotAt(x, z), plan }));

const VIEWS = [
  { name: 'Main Street', pos: { x: -130, z: 148, h: 1.7 }, look: { x: 60, z: 146, h: 3 } },
  { name: 'The River', pos: { x: 118, z: -128, h: 1.7 }, look: { x: 96, z: -260, h: 1 } },
  { name: 'Deep Woods', pos: { x: -420, z: -260, h: 1.7 }, look: { x: -470, z: -330, h: 4 } },
  { name: 'The Power Line', pos: { x: -190, z: -588, h: 1.7 }, look: { x: 60, z: -540, h: 0 } },
  { name: 'The Big River', pos: { x: 560, z: 672, h: 1.7 }, look: { x: 760, z: 740, h: 0 } },
  { name: 'The Old Bridge', pos: { x: 98, z: -18, h: 1.7 }, look: { x: 188, z: -58, h: 5 } },
];
/** What people left in the streets. Main Street's roadblock and the places you start from stay clear. */
export const CLUTTER = clutterOf(PLOTS, ROADS, BRIDGES.map(under), [{ x: -114, z: 147, r: 11 }, ...VIEWS.map((v) => ({ x: v.pos.x, z: v.pos.z, r: 4 }))], OPEN.map((o) => {
  const q = PLOTS[o.plot], n = q.sides.length, b = q.sides[(q.front + 2) % n], way = PLANS[o.plan](q.sides[q.front].L, q.sides[(q.front + 1) % n].L, q.door).back, t = b.L - (way.from + way.to) / 2;
  return { from: along(b, t, 0.1), to: along(b, t, 4) };
}));

export const CONCRETE: Layout = {
  real: { base: '/assets/map/', version: 6, river: data.river as [number, number, number][] },
  seed: 98237, size: 1600, floor: 0, rim: 0, base: 'meadow', unmown: true,
  ridges: [], areas: [], lake: { outline: [], depth: 0, level: 0 }, river: { points: [], width0: 0, width1: 0, depth: 0 },
  roads: ROADS, walks: paving(PLOTS, ROADS),
  clear: [...BUILDINGS.map((b) => b.points), ...BRIDGES.map(under)],
  // the number keys go to these. The last is where the game starts.
  viewpoints: VIEWS,
};
