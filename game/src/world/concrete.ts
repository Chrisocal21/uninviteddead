/** The first square mile: the real land around Concrete, Washington. x runs east, z runs south, (0, 0) is the middle. */
import type { Layout } from '../land/valley/types';
import data from './places.json';
import traced from './traced.json';
import { trace, type Building, type TracedFile } from './traced';
import { OPEN_AT } from './open';
import { fits } from '../build/house';
import { clutterOf } from './clutter';
import { paving, plotOf } from './plots';
import { TOWN_LOTS } from './frontage';
import survey from './survey-heights.json';
import { fitSurveyRoof, type Survey } from './survey';
import { backOf, bridgeEnds, bridgesOf, plotAt, pts, roadsOf, under, type Area, type Open } from './square';

export type { Building };
export const BUILDINGS: Building[] = trace(data.buildings.map((b) => ({ ...b, points: pts(b.points) })), traced as TracedFile);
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

/** Every building you can go into: its plot, and how it is laid out. */
export const OPEN: Open[] = OPEN_AT.map(({ x, z, plan }) => ({ plot: plotAt(PLOTS, x, z), plan }));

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
export const CLUTTER = clutterOf(PLOTS, ROADS, BRIDGES.map(under), [{ x: -114, z: 147, r: 11 }, ...VIEWS.map((v) => ({ x: v.pos.x, z: v.pos.z, r: 4 }))], OPEN.map((o) => backOf(PLOTS, o)), WALKS);
const LOTS = [...TOWN_LOTS.concrete, ...(CLUTTER.parking ?? [])];

export const CONCRETE: Layout = {
  real: { base: '/assets/map/', version: 6, river: data.river as [number, number, number][] },
  seed: 98237, size: 1600, floor: 0, rim: 0, base: 'meadow', unmown: true,
  ridges: [], areas: [], lake: { outline: [], depth: 0, level: 0 }, river: { points: [], width0: 0, width1: 0, depth: 0 },
  roads: ROADS, walks: WALKS, lots: LOTS, bridgeEnds: BRIDGES.flatMap(bridgeEnds), pads: PLOTS.map((q) => ({ points: q.p, floor: q.floor })),
  clear: [...OUTLINES, ...BRIDGES.map(under), ...LOTS],
  // the number keys go to these. The last is where the game starts.
  viewpoints: VIEWS,
};
/** Made of the same pieces as whatever you build, with rooms to go into: the houses around the first one, south of the river road. That one comes first. */
const FIRST = plotAt(PLOTS, -30.5, 355), FROM = PLOTS[FIRST].p[0], ROUND = 100;
export const KIT = [FIRST, ...PLOTS.flatMap((q, i) => (i !== FIRST && q.kind === 'house' && fits(q) && !OPEN.some((o) => o.plot === i) && Math.hypot(q.p[0].x - FROM.x, q.p[0].z - FROM.z) < ROUND ? [i] : []))];
PLOTS.forEach((q, i) => {
  const building = BUILDINGS[i], roof = surveyData.roofs[building.id];
  if (roof && !KIT.includes(i) && !OPEN.some((o) => o.plot === i)) fitSurveyRoof(q, building, roof);
});
export const AREA: Area = { layout: CONCRETE, plots: PLOTS, bridges: BRIDGES, open: OPEN, clutter: CLUTTER, kit: KIT };
