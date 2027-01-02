/** The first square mile: the real land around Concrete, Washington. x runs east, z runs south, (0, 0) is the middle. */
import type { Layout, Pt, Walk } from '../land/valley/types';
import { sdPolygon } from '../land/valley/geom';
import data from './places.json';
import ring from './ring.json';
import traced from './traced.json';
import { trace, type Building, type TracedFile } from './traced';
import { rowed, type Row } from './rows';
import { OPEN_AT } from './open';
import { BEGAN, GATES, REACHED, TOWNS, halfOf } from './places';
import { yearsOf } from './age';
import { withGone } from './ruin';
import { overgrownOf, sprungUp } from './overgrown';
import { bramblesOf } from './brambles';
import { branchesOf } from './fallen';
import { fits, shapeOf } from '../build/house';
import { clutterOf, corners, make } from './clutter';
import { COLOR_NAMES, MODELS, looksOf, type ColorName, type ModelName } from './cars/models';
import { HOMES, STATION, outlineOf, settled, stepOff } from './homes';
import { CARS_, PIECES, SHEDS } from './west';
import { droppedOf, queueOf } from './queue';
import { yardsOf } from './backyards';
import { grillsOf } from './grills';
import { churchGround, churchHedge, keptFree, markOwn, spotOf } from './own';
import { FIELD_AT, SCHOOL_AT, SCHOOL_LAWN, SCHOOL_LINED, SCHOOL_POLES, SCHOOL_ROUND, SCHOOL_TREES, SCHOOL_UNDER, SCHOOL_WALK, offSchool } from './school';
import { silosWeeds } from './silos';
import { BLOCKS, FILLED, LAYS, mapped, roundOf } from './groundwork';
import { along, paving, plotOf } from './plots';
import { newYards } from '../farm/garden';
import { TOWN_LOTS } from './frontage';
import { RAMP, ambulance, clearRamp } from './station';
import { tradesOf, type Fixed } from './trades';
import survey from './survey-heights.json';
import { edgeTrees } from './edge';
import { fitSurveyRoof, type Survey } from './survey';
import { backOf, bridgeEnds, bridgesOf, plotAt, pts, roadsOf, under, type Area, type Open } from './square';

export type { Building };
/** Both sides of Main Street. */
const ROWS: Row[] = [
  { id: 238, a: { x: -45, z: 156.9 }, b: { x: 82.2, z: 155.8 }, back: 1, shops: [
    { to: 15.1, deep: 37.6, ground: 26.34, top: 31.7 }, { to: 24.8, deep: 37.6, ground: 26.42, top: 32.25 }, { to: 33.4, deep: 20, ground: 26.48, top: 31.55 }, { to: 41.4, deep: 30.5, ground: 26.52, top: 31.65 },
    { to: 50.9, deep: 29, ground: 26.54, top: 33.4, floors: 2 }, { to: 57.9, deep: 29, ground: 26.44, top: 31.55 }, { to: 65.9, deep: 29, ground: 26.36, top: 31.7 }, { to: 72.9, deep: 28.5, ground: 26.3, top: 31.4 }, { to: 81.4, deep: 28, ground: 26.22, top: 32.3 },
    { to: 88.9, deep: 16.9, ground: 26.1, top: 31.2 }, { to: 96.4, deep: 16.9, ground: 26, top: 31 }, { to: 111.5, deep: 25, ground: 25.98, top: 31.85 }, { to: 127.2, deep: 24.9, ground: 25.74, top: 30.1 },
  ] },
  { id: 227, a: { x: -47.3, z: 135.2 }, b: { x: -4.4, z: 136.5 }, back: -1, shops: [
    { to: 4.6, deep: 9.6, ground: 26.08, top: 29.7, ridge: 30.65 }, { to: 20.1, deep: 32, ground: 26.26, top: 31.4, ridge: 34.5 }, { to: 27.6, deep: 25, ground: 26.34, top: 31.4 }, { to: 35.1, deep: 22, ground: 26.38, top: 31.9 }, { to: 42.9, deep: 18.5, ground: 26.46, top: 32.9, ridge: 34.8, floors: 2 },
  ], behind: [{ kind: 'other', low: 26.4, high: 27.1, points: pts([[-11.7, 100.2], [-3.3, 100.4], [-3.8, 117.2], [-12.1, 117]]), roof: 'gable', front: { x: -3.5, z: 109 }, top: 30.2, ridge: 31.3 }] },
];
export const BUILDINGS: Building[] = rowed(trace(data.buildings.map((b) => ({ ...b, points: pts(b.points) })), traced as TracedFile), ROWS, traced as TracedFile);
const surveyData: Survey = survey.concrete;
export const BRIDGES = bridgesOf(data, surveyData.decks);

const ROADS = roadsOf(data);
const OUTLINES = BUILDINGS.map((b) => b.points);
/** What stands on each outline. */
export const PLOTS = BUILDINGS.map((b, i) => plotOf(b, b.id, ROADS, OUTLINES.filter((_, k) => k !== i)));

/** The plot of the shop you can go into, and which of its walls faces Main Street (the one furthest south). */
export const SHOP_AT = plotAt(PLOTS, OPEN_AT[0].x, OPEN_AT[0].z);
const SHOP_SIDE = PLOTS[SHOP_AT].sides.reduce((best, s, i, all) => (s.a.z + s.c.z > all[best].a.z + all[best].c.z ? i : best), 0);

PLOTS[SHOP_AT].front = SHOP_SIDE; PLOTS[SHOP_AT].door = PLOTS[SHOP_AT].sides[SHOP_SIDE].L / 2;

markOwn(PLOTS, (x, z) => plotAt(PLOTS, x, z));

/** Every building you can go into: its plot, and how it is laid out. The ones on the land that came later are added with it, further down. */
export const OPEN: Open[] = OPEN_AT.map(({ x, z, plan }) => ({ plot: plotAt(PLOTS, x, z), plan })).filter((o) => o.plot >= 0);

const VIEWS = [
  { name: 'Main Street', pos: { x: -130, z: 148, h: 1.7 }, look: { x: 60, z: 146, h: 3 } },
  { name: 'The River', pos: { x: 118, z: -128, h: 1.7 }, look: { x: 96, z: -260, h: 1 } },
  { name: 'Deep Woods', pos: { x: -420, z: -260, h: 1.7 }, look: { x: -470, z: -330, h: 4 } },
  { name: 'The Power Line', pos: { x: -190, z: -588, h: 1.7 }, look: { x: 60, z: -540, h: 0 } },
  { name: 'The Big River', pos: { x: 560, z: 672, h: 1.7 }, look: { x: 760, z: 740, h: 0 } },
  { name: 'The Old Bridge', pos: { x: 98, z: -18, h: 1.7 }, look: { x: 188, z: -58, h: 5 } },
];
/** What people left in the streets. Main Street's roadblock and the places you start from stay clear. */
const WALKS = paving(PLOTS, ROADS);
export const CLUTTER = clutterOf(PLOTS, ROADS, BRIDGES.map(under), [{ x: -114, z: 147, r: 11 }, ...VIEWS.map((v) => ({ x: v.pos.x, z: v.pos.z, r: 4 }))], OPEN.map((o) => backOf(PLOTS, o)), WALKS, /* the car parts shop and the saw shop */ new Set([plotAt(PLOTS, 74, 168), plotAt(PLOTS, -36, -138)]), VIEWS[VIEWS.length - 1].pos);
CLUTTER.items.push(ambulance()); // after everything that was there, so that keeps its place
/* The line of cars that never got out: the last of all, round everything that stands there. */ { const line = queueOf(ROADS, CLUTTER.items); CLUTTER.left = droppedOf(ROADS, line, CLUTTER.items); CLUTTER.items.push(...line); }
const LOTS = [...TOWN_LOTS.concrete, ...(CLUTTER.parking ?? [])];

export const CONCRETE: Layout = {
  real: { base: '/assets/map/', version: 7, river: [...data.river, ...ring.river] as [number, number, number][], inner: 2 * BEGAN, filled: [FILLED] },
  seed: 98237, size: TOWNS.concrete.size, floor: 0, rim: 0, base: 'meadow', unmown: true,
  ridges: [], areas: [], lake: { outline: [], depth: 0, level: 0 }, river: { points: [], width0: 0, width1: 0, depth: 0 },
  roads: ROADS, mapped: mapped(), walks: churchGround(WALKS, PLOTS.find((q) => q.own === 'white')!), lots: LOTS, bridgeEnds: BRIDGES.flatMap(bridgeEnds), pads: PLOTS.map((q) => ({ points: q.p, floor: q.floor })),
  clear: [...OUTLINES, ...BRIDGES.map(under), ...LOTS],
  // the number keys go to these. The last is where the game starts.
  viewpoints: VIEWS,
};
/** Made of the same pieces as whatever you build, with rooms to go into: the houses around the first one, south of the river road. That one comes first. */
const FIRST = plotAt(PLOTS, -30.5, 355), FROM = PLOTS[FIRST].p[0], ROUND = 100;
export const KIT = [FIRST, ...PLOTS.flatMap((q, i) => (i !== FIRST && q.kind === 'house' && fits(q) && !OPEN.some((o) => o.plot === i) && Math.hypot(q.p[0].x - FROM.x, q.p[0].z - FROM.z) < ROUND ? [i] : []))];
PLOTS.forEach((q, i) => {
  const building = BUILDINGS[i], roof = surveyData.roofs[building.id];
  if (roof && building.top === undefined && !KIT.includes(i) && !OPEN.some((o) => o.plot === i)) fitSurveyRoof(q, building, roof);
});
/** The shops that are always the same one. */
const SHOPS: Fixed = [{ x: -69, z: 122, trade: 'market' }, { x: 88, z: 121, trade: 'clinic' }, { x: 74, z: 210, trade: 'cafe' }, { x: -36, z: -138, trade: 'saws' },
  { x: -37, z: 170, trade: 'hardware' }, { x: -25, z: 170, trade: 'sports' }, { x: -16, z: 166, trade: 'bakery' }, { x: -8, z: 170, trade: 'barber' }, { x: 1, z: 170, trade: 'theatre' }, { x: 9, z: 170, trade: 'drugs' }, { x: 17, z: 170, trade: 'tavern' },
  { x: 24, z: 170, trade: 'shoes' }, { x: 32, z: 170, trade: 'thrift' }, { x: 40, z: 164, trade: 'bank' }, { x: 48, z: 164, trade: 'books' }, { x: 59, z: 168, trade: 'grocery' }, { x: 74, z: 168, trade: 'auto' },
  { x: -45, z: 131, trade: 'photo' }, { x: -35, z: 120, trade: 'feed' }, { x: -23.5, z: 125, trade: 'laundry' }, { x: -16, z: 125, trade: 'florist' }, { x: -8, z: 125, trade: 'antiques' }, { x: 50, z: 120, trade: 'hall' }];
const TRADES_ = tradesOf(PLOTS, SHOPS, 1909), INTO = [...KIT, ...OPEN.map((o) => o.plot)];
const YEARS = withGone(PLOTS, ROADS, yearsOf(PLOTS, ROADS, new Set(INTO)), new Set([...INTO, ...TRADES_.keys()]), CLUTTER.items);
/** The ways out at the back: of the buildings made room by room, and of the houses made of the kit. */
const BACKS = [...OPEN.map((o) => backOf(PLOTS, o)), ...KIT.flatMap((i) => { const q = PLOTS[i], f = q.sides[q.front], D = q.sides[(q.front + 1) % 4].L, { back, w } = shapeOf(f.L, D, q.floors, q.door); return back === null ? [] : [{ from: along(f, (back + 0.5) * w, -D), to: along(f, (back + 0.5) * w, -D - 3) }]; })];
CONCRETE.overgrown = overgrownOf(PLOTS, YEARS); if (CONCRETE.overgrown) CONCRETE.planted = [...sprungUp(PLOTS, ROADS, WALKS, CLUTTER.items, YEARS, BACKS), ...bramblesOf(PLOTS, ROADS, WALKS, CLUTTER.items, YEARS, BACKS, new Set([...KIT, ...OPEN.map((o) => o.plot)])), ...branchesOf(PLOTS, ROADS, WALKS, CLUTTER.items, YEARS, BACKS)];
/** Where a bank stands steep over a street, the rain has carried earth and gravel down and right across it. The steepest places there are, by the survey's heights. */
if (CONCRETE.overgrown) CONCRETE.washed = [{ a: { x: -494.4, z: 33.9 }, b: { x: -491.2, z: 44.3 }, from: 1.4, to: 3.6 }, { a: { x: -59.5, z: 90.8 }, b: { x: -56, z: 100.1 }, from: 1.3, to: 3.2 }, { a: { x: -38.6, z: 489 }, b: { x: -37.2, z: 480 }, from: 1.2, to: 3.1 }];
/** What stands in the yards. It comes last: it knows which houses tell of people, which are gone, and where the brambles are. */
CLUTTER.left!.push(...yardsOf({ plots: PLOTS, years: YEARS, roads: ROADS, taken: CLUTTER.items, ways: [...BACKS, ...WALKS.filter((w) => w.doorstep !== undefined).map(({ points }) => ({ from: points[0], to: points[points.length - 1] })), ...PLOTS.map((q) => { const s = q.sides[q.front]; return { from: along(s, q.door, 0.1), to: along(s, q.door, 3.4) }; })],
  keep: [...VIEWS.map((v) => ({ x: v.pos.x, z: v.pos.z, r: 4 })), ...newYards().map((y) => ({ x: y.x, z: y.z, r: 5 })), ...(CONCRETE.planted ?? []).filter((v) => v.grows).map((v) => ({ x: v.x, z: v.z, r: 1.3 }))], not: new Set([...KIT, ...YEARS.flatMap((y, i) => (y.gone ? [i] : []))]), grills: new Set(grillsOf(PLOTS, () => true).map((v) => v.plot)) }));
/**
 * The land that came later, round the square the town began with. Everything above is rolled first and just as it was before there was any of this, so each house, car and search spot of an old save is where it was, under its old number.
 * This here is rolled on its own and hung on behind. What stands on it is clean so far: the years have not been over it yet.
 */
/**
 * The volunteer fire station, by the aerial photo: the red roof on the south side of Main Street, between the fenced garden and the old office of the cement works. The register has its number, but an outline
 * that is two metres off. Ours is as long as the real one and a little less deep. One long hall of sheet metal, tan with a red roof, its ridge along the street. Its door is beside the three for the engines, and the yard in front of it and beside it is paved as far as the sidewalk.
 */
/** A spot in each of the hangars, from west to east. */
const HANGARS = [[-880, 1096], [-850, 1101], [-813, 1102], [-773, 1102], [-727, 1102], [-485, 1100]] as const;
const HALL = { n: 293, p: pts([[-818.2, 223.6], [-818.2, 237.4], [-841, 237.4], [-841, 223.6]]), front: { x: -829.6, z: 223.6 }, yard: pts([[-814.5, 211.4], [-814.5, 223.3], [-841.6, 223.3], [-841.6, 237], [-851, 237], [-851, 211.4]]) };
const BEFORE = { plots: PLOTS.length, roads: ROADS.length, walks: CONCRETE.walks!.length, items: CLUTTER.items.length }, LOTS_BEFORE = LOTS.length;
{
  const streets = roadsOf({ roads: ring.roads, bridges: [] }).map((r, i) => ({ ...r, name: `road ${ROADS.length + i}` })), homes: Building[] = ring.buildings.map((b, i) => ({ ...b, kind: b.kind, points: pts(b.points), id: 10000 + i, ...(i === HALL.n ? { points: HALL.p, front: HALL.front } : {}) })), lines = [...OUTLINES, ...homes.map((b) => b.points)], every = [...ROADS, ...streets];
  /** What was there before is in nobody's way: the old streets near the edge, and the old things beside them. */
  const keep = [...ROADS.flatMap((r) => r.points.slice(1).flatMap((b, k) => { const a = r.points[k], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2)); return Array.from({ length: n + 1 }, (_, m) => ({ x: a.x + ((b.x - a.x) * m) / n, z: a.z + ((b.z - a.z) * m) / n, r: r.half + 0.4 })); })), ...CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => ({ x: i.x, z: i.z, r: i.long / 2 + 0.5 })), ...GATES.concrete.map((g) => ({ ...g.arrive, r: 9 }))].filter((k) => Math.max(Math.abs(k.x), Math.abs(k.z)) > 700);
  const plots = homes.map((b) => plotOf(b, b.id, every, lines.filter((o) => o !== b.points))), hall = plots[HALL.n], ours: Open = { plot: HALL.n, plan: 'fire' }; Object.assign(hall, { storey: 4.9, floors: 1, top: hall.floor + 4.9, roof: 'gable', roofPeak: hall.floor + 4.9 + 2.1, door: 4.3 });
  /** The six hangars by the runway: what the register has there are low sheds. They keep their number, outline and door, and stand as high as a hangar. */
  for (const [x, z] of HANGARS) { const q = plots.find((o) => sdPolygon({ x, z }, o.p) < 0)!, T = 4.6; Object.assign(q, { own: 'hangar', storey: T, floors: 1, top: q.floor + T, roof: 'gable', roofPeak: q.floor + T + 1.6 }); }
  const front = hall.sides[hall.front]; for (let x = RAMP.from; x < RAMP.to - 3; x += 3) for (let o = 2; o <= RAMP.out; o += 3) keep.push({ ...along(front, x, o), r: 3.4 }); // nothing stands in the way of the engines
  const walks = paving(plots, streets), all = clutterOf(plots, streets, [], keep, [backOf(plots, ours)], walks, new Set(), undefined, halfOf('concrete'));
  /** An old save may have something of its own standing wherever one could get then: nothing new stands there. */
  const out = (at: Pt[]) => at.every((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > REACHED), items = all.items.filter((i) => out(i.points) && offSchool(i.points)), on = new Set(items), wires = all.wires.filter(([a, b]) => on.has(a) && on.has(b) && offSchool([a, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, b])), parking = (all.parking ?? []).filter(out);
  clearRamp(front, items); YEARS.push(...yearsOf(plots, every, new Set([HALL.n]))); OPEN.push({ ...ours, plot: BEFORE.plots + HALL.n }); TRADES_.set(BEFORE.plots + HALL.n, 'fire'); PLOTS.push(...plots); BUILDINGS.push(...homes); ROADS.push(...streets); CONCRETE.walks!.push(...walks); CLUTTER.items.push(...items); CLUTTER.wires.push(...wires); LOTS.push(...parking, HALL.yard);
  CONCRETE.pads!.push(...plots.map((q) => ({ points: q.p, floor: q.floor }))); CONCRETE.clear!.push(...homes.map((b) => b.points), ...parking, HALL.yard);
  CONCRETE.before = { roads: BEFORE.roads, walks: BEFORE.walks, pads: BEFORE.plots, lots: LOTS_BEFORE, reach: REACHED };
}
/** The high school stands over the road that comes up from Main Street: its lawn, the big trees on the rock beside it, the sidewalk that runs through under it, and the last pole of the street, at the foot of the rock, with a wire across to the other side. */
{ const at = (p: Pt): Pt => ({ x: p.x + SCHOOL_AT.x, z: p.z + SCHOOL_AT.z }); CONCRETE.under = [SCHOOL_UNDER]; CONCRETE.unpainted = [SCHOOL_LINED]; CONCRETE.clear!.push(SCHOOL_ROUND.map(at), ...SCHOOL_LAWN.map((p) => p.map(at))); CONCRETE.walks!.push({ half: 0.8, points: SCHOOL_WALK.map(at), sidewalk: true, curbSide: 1 }); CONCRETE.planted = [...(CONCRETE.planted ?? []), ...SCHOOL_TREES.map((t) => ({ ...at(t), size: t.size, fir: true }))];
  const poles = SCHOOL_POLES.map((p, i) => ({ ...make('pole', at(p), -Math.PI / 2, 7100 + i), road: { x: -p.x, z: 0 } })), [foot, over] = poles, last = CLUTTER.items.filter((i) => i.kind === 'pole' && Math.abs(i.x - foot.x) < 4 && i.z < foot.z).reduce((p, q) => (q.z > p.z ? q : p));
  CLUTTER.items.push(...poles); CLUTTER.wires.push([last, foot], [foot, over]); }
/** What was rolled along the new streets and stands where the runway, a lot or a new building goes now is not there: poles with their wires, boxes, a fence. What stands in the old part of the town, and every car, stays. */
{ const at = [...BLOCKS.map((b) => roundOf(b, 0.6)), ...LAYS.filter((l) => l.as !== 'grass').map((l) => l.round)], off = new Set(CLUTTER.items.slice(BEFORE.items).filter((i) => !i.look && i.kind !== 'paper' && at.some((p) => i.points.some((q) => sdPolygon(q, p) < 0.2) || sdPolygon(i, p) < 0.2)));
  CLUTTER.items = [...CLUTTER.items.slice(0, BEFORE.items), ...CLUTTER.items.slice(BEFORE.items).filter((i) => !off.has(i))]; CLUTTER.wires = CLUTTER.wires.filter(([a, b]) => !off.has(a) && !off.has(b)); }
/** Last of all, when everything that keeps away from them has its place: what grew into a way in to one of the real buildings is not there. */
if (CONCRETE.planted) CONCRETE.planted = CONCRETE.planted.filter((v) => !v.grows || !keptFree(v));
/**
 * The houses at the western edge, where the survey and the aerial photo show them (`homes.ts`): everything above was rolled with the outlines they had before, so nothing else moves. Each keeps its number.
 * Their paths go with them, the short street there is a dirt road now, and what stood where a house or a driveway is now makes room: a car is parked beside it and keeps its old spot for what is in it, anything else is gone.
 */
const DIRT = ROADS[BEFORE.roads + 21], WEST = { x0: -1376, x1: -1215, z0: 440, z1: 772 }, inWest = (p: Pt) => p.x > WEST.x0 && p.x < WEST.x1 && p.z > WEST.z0 && p.z < WEST.z1;
{
  const gone = new Set<Walk>(), paths: Walk[] = [], all = CONCRETE.walks!; Object.assign(DIRT, { kind: 'gravel', half: 2.5, paint: 0, points: [...DIRT.points, { x: -1306.2, z: 722 }] });
  for (const h of [...HOMES, STATION]) {
    const i = BEFORE.plots + h.n, was = PLOTS[i], s = was.sides[was.front], from = along(s, was.door, 0.25), now = settled(h, was); for (const w of all) if (w.points === was.p || (w.doorstep !== undefined && Math.hypot(w.points[0].x - from.x, w.points[0].z - from.z) < 0.3)) gone.add(w);
    PLOTS[i] = now; BUILDINGS[i] = { ...BUILDINGS[i], points: now.p }; CONCRETE.pads![i] = { points: now.p, floor: now.floor }; if (h.path) paths.push({ half: 0.6, points: [stepOff(h), { x: h.path[0], z: h.path[1] }], doorstep: h.ground[1] });
  }
  /** The sidewalks along the dirt road go, as far as they are beside it. */ const beside = (p: Pt) => Math.abs(p.x - DIRT.points[0].x) < 6.5 && p.z > 638.2 && p.z < 735;
  CONCRETE.walks = [...all.filter((w) => !gone.has(w)).flatMap((w): Walk[] => { if (!w.sidewalk || !w.points.some(beside)) return [w]; const runs: Pt[][] = [[]]; for (const p of w.points) if (beside(p)) runs.push([]); else runs.at(-1)!.push(p); return runs.filter((r) => r.length > 2).map((points) => ({ ...w, points })); }), ...paths];
  const lots = LOTS.slice(LOTS_BEFORE).filter((p) => !inWest(p[0])); LOTS.splice(LOTS_BEFORE, LOTS.length, ...lots);
  const full = [...[...HOMES, STATION].flatMap((h) => [PLOTS[BEFORE.plots + h.n].p, ...(h.porches ?? []).map((p) => outlineOf([p.at]).map(([x, z]) => spotOf(h, x, z)))]), ...SHEDS.map((d) => corners(d.x, d.z, d.yaw, d.long, d.wide)), ...PIECES.map((p) => corners(p.x, p.z, p.yaw, p.long, 0.5))], touches = (at: Pt[], m: number) => full.some((p) => at.some((c) => sdPolygon(c, p) < m) || p.some((c) => sdPolygon(c, at) < m)), fresh = CARS_.map((v, i) => make(v.kind, v, v.yaw, 8200 + i));
  /** A car that is in the way now stands on the first of the new spots that is free. Its things are still found under its old one. */
  const items = CLUTTER.items.filter((i) => { if (!inWest(i) || i.kind === 'paper' || !touches(i.points, i.look ? 0.3 : 0.5)) return true; if (!i.look) return false; const k = fresh.shift(); if (!k) return false; Object.assign(i, { saveAt: i.saveAt ?? { x: i.x, z: i.z }, x: k.x, z: k.z, yaw: k.yaw, points: corners(k.x, k.z, k.yaw, i.long, i.wide) }); return true; }), on = new Set(items);
  const looks = items.flatMap((c) => (c.look ? [c.look] : []));
  CLUTTER.items = [...items, ...[...looksOf(fresh)].map(([it, look0]) => { const same = (color: ColorName) => looks.filter((l) => l.model === look0.model && l.color === color).length, /** Never a third one like it. */ look = same(look0.color) < 1 ? look0 : { ...look0, color: COLOR_NAMES.reduce((a, b) => (same(b) < same(a) ? b : a), look0.color) }, { long, wide, high } = MODELS[look.model as ModelName]; looks.push(look); return Object.assign(it, { saveAt: { x: it.x, z: it.z }, look, long, wide, high, points: corners(it.x, it.z, it.yaw, long, wide) }); })]; CLUTTER.wires = CLUTTER.wires.filter(([a, b]) => on.has(a) && on.has(b));
}
/* the last of all, so that nothing else moves */ CONCRETE.planted = [...(CONCRETE.planted ?? []), ...silosWeeds(), ...churchHedge(), ...edgeTrees(CONCRETE.size, ROADS, [...PLOTS.map((q) => q.p), ...LOTS, ...BLOCKS.map((b) => roundOf(b, 0.6)), ...LAYS.map((l) => l.round), ...CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => i.points), ...GATES.concrete.map(({ arrive: { x, z } }) => pts([[x - 6, z - 6], [x + 6, z - 6], [x + 6, z + 6], [x - 6, z + 6]]))])];
export const AREA: Area = { layout: CONCRETE, plots: PLOTS, bridges: BRIDGES, open: OPEN, trades: TRADES_, clutter: CLUTTER, kit: KIT, years: YEARS, first: BEFORE, sites: [{ piece: 'school', ...SCHOOL_AT }, { piece: 'field', ...FIELD_AT }, { piece: 'groundwork' }, { piece: 'west', houses: HOMES.map((h) => PLOTS[BEFORE.plots + h.n].p) }, { piece: 'market', houses: [PLOTS[BEFORE.plots + STATION.n].p] }] };
