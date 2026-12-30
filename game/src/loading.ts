/** How far the loading bar is. Pure rules, no drawing (`loadingBar.ts` draws it). */

/** Everything loading does, in order, with what the bar says meanwhile. */
export const STEPS = {
  start: 'Opening the map', shape: 'Reading the land', erode: 'Wearing down the hills', carve: 'Filling the rivers', biomes: 'Marking out the woods', scatter: 'Planting the woods', plants: 'Growing the trees',
  textures: 'Laying the ground', trees: 'Painting the far trees', town: 'Putting up the town', people: 'Waking the neighbors', light: 'Waiting for the light', rest: 'Loading the guns',
} as const;
export type Step = keyof typeof STEPS;
export type Times = Record<Step, number>;
const ORDER = Object.keys(STEPS) as Step[];

/** Seconds each step takes (the finished game on a laptop's small chip, Dec 30, 2026): the first visit, which makes the land, and later ones, which find it in the browser's cache. */
export const FIRST: Times = { start: 1.2, shape: 0.1, erode: 0.1, carve: 2, biomes: 1.2, scatter: 4.2, plants: 0.6, textures: 1.5, trees: 0.9, town: 9.1, people: 4.7, light: 0.1, rest: 8.5 };
export const AGAIN: Times = { start: 2, shape: 0, erode: 0, carve: 0, biomes: 0, scatter: 0, plants: 0, textures: 2.8, trees: 0.6, town: 5.6, people: 2.7, light: 0.1, rest: 5 };

/** What an earlier visit measured, if it can be trusted. */
export const readTimes = (saved: unknown): Times | null => {
  const t = saved as Partial<Times> | null;
  return t && ORDER.every((s) => Number.isFinite(t[s]) && t[s]! >= 0) && ORDER.some((s) => t[s]! > 0) ? (t as Times) : null;
};

/** A step's share of the bar is its share of the time. */
export class Progress {
  private step = 0;
  private frac = 0;
  constructor(private times: Times) {}

  /** This much of a step is done. The bar should glide to `to` (0 to 1) over `seconds`; it stops short of the step's end until the next begins. Null: nothing new, as the bar never goes back. */
  at(step: Step, frac = 0): { from: number; to: number; seconds: number } | null {
    const i = ORDER.indexOf(step);
    if (i < this.step || (i === this.step && frac < this.frac)) return null;
    this.step = i; this.frac = Math.min(1, frac);
    const total = ORDER.reduce((n, s) => n + this.times[s], 0), before = ORDER.slice(0, i).reduce((n, s) => n + this.times[s], 0), mine = this.times[step], left = mine * (1 - this.frac);
    return { from: (before + mine * this.frac) / total, to: (before + mine * this.frac + left * 0.95) / total, seconds: Math.max(0.15, left) };
  }
}
