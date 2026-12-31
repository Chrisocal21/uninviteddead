/** The second place: the real land around Rockport, Washington, up the highway from Concrete. x runs east, z runs south, (0, 0) is its own middle. */
import data from './rockport.json';
import traced from './rockport-traced.json';
import { town, type Years } from './age';
import { clutterOf } from './clutter';
import { overgrownOf, sprungUp } from './overgrown';
import { bramblesOf } from './brambles';
import { branchesOf } from './fallen';
import { TOWNS } from './places';
import type { PlanName } from './plans';
import { paving, plotOf } from './plots';
import { REAL, backOf, bridgeEnds, bridgesOf, plotAt, pts, roadsOf, under, type Area } from './square';
import { trace, type TracedFile } from './traced';
import { TOWN_LOTS } from './frontage';
import { tradesOf } from './trades';
import survey from './survey-heights.json';
import { fitSurveyRoof, type Survey } from './survey';

/** Houses that stand open. The rest are closed up. */
export const OPEN_AT: { x: number; z: number; plan: PlanName }[] = [{ x: 77, z: -12, plan: 'house' }, { x: 40, z: 23, plan: 'house' }, { x: -46, z: -71, plan: 'house' }];
const VIEWS = [
  { name: 'Main Street', pos: { x: 47, z: -93, h: 1.7 }, look: { x: -5, z: 0, h: 2 } },
  { name: 'The Big River', pos: { x: 60, z: 168, h: 1.7 }, look: { x: 190, z: 190, h: 0 } },
  { name: 'The Campground', pos: { x: -163, z: 143, h: 1.7 }, look: { x: -263, z: 195, h: 1 } },
  { name: 'Old Forest', pos: { x: -420, z: -470, h: 1.7 }, look: { x: -470, z: -530, h: 6 } },
  { name: 'The Bridge', pos: { x: 289, z: -40, h: 1.7 }, look: { x: 312, z: 90, h: 1 } },
  { name: 'The Highway', pos: { x: -640, z: -231, h: 1.7 }, look: { x: -540, z: -254, h: 1 } },
];
const surveyData: Survey = survey.rockport;
const buildings = trace(data.buildings.map((b) => ({ ...b, points: pts(b.points) })), traced as TracedFile), roads = roadsOf(data), bridges = bridgesOf(data, surveyData.decks), outlines = buildings.map((b) => b.points);
const plots = buildings.map((b, i) => plotOf(b, b.id, roads, outlines.filter((_, k) => k !== i))), open = OPEN_AT.map(({ x, z, plan }) => ({ plot: plotAt(plots, x, z), plan }));
plots.forEach((q, i) => {
  const building = buildings[i], roof = surveyData.roofs[building.id];
  if (roof && !open.some((o) => o.plot === i)) fitSurveyRoof(q, building, roof);
});
const walks = paving(plots, roads);
const trades = tradesOf(plots, [], 1892), garages = [...trades].flatMap(([i, t]) => (t === 'auto' || t === 'gas' || t === 'saws' ? [i] : []));
const clutter = clutterOf(plots, roads, bridges.map(under), VIEWS.map((v) => ({ x: v.pos.x, z: v.pos.z, r: 4 })), open.map((o) => backOf(plots, o)), walks, new Set(garages));
const lots = [...TOWN_LOTS.rockport, ...(clutter.parking ?? [])];

const years: Years[] = plots.map(() => ({ age: town.age, fate: 'quiet' })), backs = open.map((o) => backOf(plots, o));

export const AREA: Area = {
  kit: [],
  plots, bridges, open, clutter, trades, years,
  layout: {
    ...REAL, size: TOWNS.rockport.size, ...(town.age > 0 ? { overgrown: overgrownOf(plots, years), planted: [...sprungUp(plots, roads, walks, clutter.items, years, backs), ...bramblesOf(plots, roads, walks, clutter.items, years, backs, new Set(open.map((o) => o.plot))), ...branchesOf(plots, roads, walks, clutter.items, years, backs)], washed: [{ a: { x: 117.9, z: 66.8 }, b: { x: 123.4, z: 76.4 }, from: 1.3, to: 3.4 }] } : {}), real: { base: '/assets/map/rockport/', version: 1, river: data.river as [number, number, number][] }, seed: 40177,
    roads, walks, lots, bridgeEnds: bridges.flatMap(bridgeEnds), pads: plots.map((q) => ({ points: q.p, floor: q.floor })), clear: [...outlines, ...bridges.map(under), ...lots], viewpoints: VIEWS,
  },
};
