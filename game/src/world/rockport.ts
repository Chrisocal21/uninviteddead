/** The second place: the real land around Rockport, Washington, up the highway from Concrete. x runs east, z runs south, (0, 0) is its own middle. */
import data from './rockport.json';
import { clutterOf } from './clutter';
import type { PlanName } from './plans';
import { paving, plotOf } from './plots';
import { REAL, backOf, bridgesOf, plotAt, pts, roadsOf, under, type Area } from './square';

/** Houses that stand open. The rest are closed up. */
const OPEN_AT: { x: number; z: number; plan: PlanName }[] = [{ x: 77, z: -12, plan: 'house' }, { x: 40, z: 23, plan: 'house' }, { x: -46, z: -71, plan: 'house' }];
const VIEWS = [
  { name: 'Main Street', pos: { x: 47, z: -93, h: 1.7 }, look: { x: -5, z: 0, h: 2 } },
  { name: 'The Big River', pos: { x: 60, z: 168, h: 1.7 }, look: { x: 190, z: 190, h: 0 } },
  { name: 'The Campground', pos: { x: -163, z: 143, h: 1.7 }, look: { x: -263, z: 195, h: 1 } },
  { name: 'Old Forest', pos: { x: -420, z: -470, h: 1.7 }, look: { x: -470, z: -530, h: 6 } },
  { name: 'The Bridge', pos: { x: 289, z: -40, h: 1.7 }, look: { x: 312, z: 90, h: 1 } },
  { name: 'The Highway', pos: { x: -640, z: -231, h: 1.7 }, look: { x: -540, z: -254, h: 1 } },
];
const buildings = data.buildings.map((b, id) => ({ ...b, id, points: pts(b.points) })), roads = roadsOf(data), bridges = bridgesOf(data), outlines = buildings.map((b) => b.points);
const plots = buildings.map((b, i) => plotOf(b, b.id, roads, outlines.filter((_, k) => k !== i))), open = OPEN_AT.map(({ x, z, plan }) => ({ plot: plotAt(plots, x, z), plan }));

export const AREA: Area = {
  kit: [],
  plots, bridges, open, clutter: clutterOf(plots, roads, bridges.map(under), VIEWS.map((v) => ({ x: v.pos.x, z: v.pos.z, r: 4 })), open.map((o) => backOf(plots, o))),
  layout: {
    ...REAL, real: { base: '/assets/map/rockport/', version: 1, river: data.river as [number, number, number][] }, seed: 40177,
    roads, walks: paving(plots, roads), clear: [...outlines, ...bridges.map(under)], viewpoints: VIEWS,
  },
};
