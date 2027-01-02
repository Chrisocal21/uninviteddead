/** Grills in the backyards, and the propane tank that hangs on some of them. A tank is one night of light (`life/power.ts`). Pure rules, no drawing (`grillsView.ts` draws them). */
import { mulberry32 } from '../land/util/rng';
import type { Pt } from '../land/valley/types';
import { sdPolygon } from '../land/valley/geom';
import { along, type Plot } from './plots';

export type Grill = Pt & { yaw: number; /** Whose yard. */ plot: number; /** Nobody had come for the tank yet. */ tank: boolean };
/** One home in so many had one that is still there, and how many of those still have a tank on. */
const OFTEN = 0.24, FULL = 0.72;
/** How big it is (m): across, front to back and high. */
export const GRILL = { long: 1.24, deep: 0.56, high: 1.14 };
/** Its key in a save: by the yard, so it is the same one however the rest changes. */
export const grillKey = (g: Pick<Grill, 'plot'>) => `tank:${g.plot}`;
/** Is there still a tank on it? */
export const hooked = (g: Grill, taken: { has(key: string): boolean }) => g.tank && !taken.has(grillKey(g));
/** The grate lies under its lid until somebody takes it: it fits over a campfire. */
export const grateKey = (g: Pick<Grill, 'plot'>) => `grate:${g.plot}`;
/** `free`: there is room to stand there, on open ground. */
export function grillsOf(plots: Plot[], free: (x: number, z: number) => boolean): Grill[] {
  return plots.flatMap((q, i) => {
    const rnd = mulberry32(q.seed ^ 0x6b1d); if (q.kind !== 'house' || rnd() > OFTEN) return [];
    const tank = rnd() < FULL, n = q.sides.length, back = q.sides[(q.front + 2) % n], near = plots.filter((o) => Math.hypot(o.p[0].x - q.p[0].x, o.p[0].z - q.p[0].z) < 60), start = rnd();
    for (let k = 0; k < 8; k++) for (const out of [1.15, 2.1]) {
      const p = along(back, back.L * (0.12 + 0.76 * ((start + k * 0.381) % 1)), out); if (near.some((o) => sdPolygon(p, o.p) < 0.75) || !free(p.x, p.z)) continue;
      return [{ x: p.x, z: p.z, yaw: Math.atan2(-back.uz, back.ux) + (rnd() - 0.5) * 0.5, plot: i, tank }];
    }
    return [];
  });
}
/** Its four corners on the map. */
export const grillRound = (g: Grill): Pt[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const u = (a * GRILL.long) / 2, v = (b * GRILL.deep) / 2; return { x: g.x + u * Math.cos(g.yaw) + v * Math.sin(g.yaw), z: g.z - u * Math.sin(g.yaw) + v * Math.cos(g.yaw) }; });
