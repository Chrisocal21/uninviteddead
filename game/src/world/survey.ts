/** USGS Western Washington 3DEP (2016), distributed by NOAA Digital Coast, public domain. */
import type { Plot } from './plots';
import type { Building } from './traced';

export type Survey = { roofs: Record<string, number[]>; decks: (number[] | null)[] };

/** How many storeys fit in walls this high. */
export const storeysIn = (height: number, storey: number) => Math.max(1, Math.min(3, Math.floor((height + 0.35) / storey)));
/** The roof as seen from the air, and how high the walls under it go. */
export function roofOver(plot: Plot, building: Building, [eaves, ridge]: number[]) {
  const roof = building.roof ?? (ridge - eaves < 0.65 ? 'flat' : plot.roof);
  return { roof, wallTop: roof === 'flat' ? ridge : eaves };
}
/** Fit the closed exterior to the observed roof. Finished interiors keep their authored dimensions. */
export function fitSurveyRoof(plot: Plot, building: Building, limits: number[]) {
  const ridge = limits[1], { roof, wallTop } = roofOver(plot, building, limits);
  const height = wallTop - plot.floor;
  const minimum = plot.kind === 'shop' ? 3.35 : 2.4;
  if (height < minimum || height > 18 || !Number.isFinite(height) || !Number.isFinite(ridge)) return;
  const floors = building.floors ?? storeysIn(height, plot.storey);
  if (height / floors < minimum) return;
  Object.assign(plot, { roof, floors, storey: height / floors, top: wallTop, roofPeak: ridge });
}
