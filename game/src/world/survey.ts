/** USGS Western Washington 3DEP (2016), distributed by NOAA Digital Coast, public domain. */
import type { Plot } from './plots';
import type { Building } from './traced';

export type Survey = { roofs: Record<string, number[]>; decks: (number[] | null)[] };

/** Fit the closed exterior to the observed roof. Finished interiors keep their authored dimensions. */
export function fitSurveyRoof(plot: Plot, building: Building, limits: number[]) {
  const [eaves, ridge] = limits;
  const roof = building.roof ?? (ridge - eaves < 0.65 ? 'flat' : plot.roof);
  const wallTop = roof === 'flat' ? ridge : eaves;
  const height = wallTop - plot.floor;
  const minimum = plot.kind === 'shop' ? 3.35 : 2.4;
  if (height < minimum || height > 18 || !Number.isFinite(height) || !Number.isFinite(ridge)) return;
  const floors = building.floors ?? Math.max(1, Math.min(3, Math.floor((height + 0.35) / plot.storey)));
  if (height / floors < minimum) return;
  Object.assign(plot, { roof, floors, storey: height / floors, top: wallTop, roofPeak: ridge });
}
