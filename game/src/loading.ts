/** How far the loading bar is. Pure rules, no drawing (`loadingBar.ts` draws it). */

/** Everything loading does, in order, with what the bar says meanwhile. */
export const STEPS = {
  start: 'Opening the map', shape: 'Reading the land', erode: 'Wearing down the hills', carve: 'Filling the rivers', biomes: 'Marking out the woods', scatter: 'Planting the woods', plants: 'Growing the trees',
  textures: 'Laying the ground', trees: 'Painting the far trees', town: 'Putting up the town', streets: 'Leaving things in the streets', doors: 'Hanging the doors', things: 'Filling the shelves', camp: 'Getting out the tools',
  people: 'Waking the neighbors', animals: 'Letting the animals out', trucks: 'Parking the trucks', horde: 'Waking the dead', pictures: 'Packing your bag', light: 'Waiting for the light', rest: 'Loading the guns', last: 'Looking around once more',
} as const;
export type Step = keyof typeof STEPS;
export type Times = Record<Step, number>;
const ORDER = Object.keys(STEPS) as Step[];

/** Seconds each step takes (the finished game on a laptop's small chip, Dec 30, 2026): the first visit, which makes the land, and later ones, which find it in the browser's cache. The parts of the town and of who lives there are a guess until this computer has measured them itself. */
export const FIRST: Times = { start: 1.2, shape: 0.1, erode: 0.1, carve: 2, biomes: 1.2, scatter: 4.2, plants: 0.6, textures: 1.5, trees: 0.9, town: 3.6, streets: 1.9, doors: 1.4, things: 0.9, camp: 1.3, people: 1.7, animals: 0.6, trucks: 0.5, horde: 1.2, pictures: 0.7, light: 0.1, rest: 7.9, last: 0.6 };
export const AGAIN: Times = { start: 2, shape: 0, erode: 0, carve: 0, biomes: 0, scatter: 0, plants: 0, textures: 2.8, trees: 0.6, town: 2.2, streets: 1.2, doors: 0.8, things: 0.6, camp: 0.8, people: 1, animals: 0.3, trucks: 0.3, horde: 0.7, pictures: 0.4, light: 0.1, rest: 4.5, last: 0.5 };

/** What an earlier visit measured, if it can be trusted. */
export const readTimes = (saved: unknown): Times | null => {
  const t = saved as Partial<Times> | null;
  return t && ORDER.every((s) => Number.isFinite(t[s]) && t[s]! >= 0) && ORDER.some((s) => t[s]! > 0) ? (t as Times) : null;
};

/** What this visit says about the next, which finds the land made. */
export const nextTimes = (spent: Times): Times => (spent.shape + spent.erode + spent.scatter > 0 ? { ...spent, start: AGAIN.start, shape: 0, erode: 0, carve: 0, biomes: 0, scatter: 0, plants: 0 } : spent);

/** How far a step has come when it was to take `seconds` and has taken `t`: at an even pace at first. If it takes longer it goes on ever more slowly, so the bar never stands still and never says a step is over before it is. */
export const pace = (t: number, seconds: number): number => { const k = t / seconds; return k < 0.75 ? k : 0.75 + 0.24 * (1 - Math.exp((0.75 - k) / 0.24)); };
/** So long a wait for one step deserves a word (s). */
export const LONG = 9;
/** Every whole percent the bar passes on its way from `from` to `to` (0 to 1), and when (s). It starts at once, so the number on the page is always the one the bar shows. */
export function ticks(from: number, to: number, seconds: number): { t: number; n: number }[] {
  const out = [{ t: 0, n: Math.floor(from * 100 + 1e-6) }], end = seconds * 6, steps = 240; if (to <= from) return out;
  for (let i = 1; i <= steps; i++) { const t = end * (i / steps) ** 2, n = Math.floor((from + (to - from) * pace(t, seconds)) * 100 + 1e-6); if (n > out[out.length - 1].n) out.push({ t, n }); }
  return out;
}

/** A step's share of the bar is its share of the time. */
export class Progress {
  private step = 0;
  private frac = 0;
  constructor(private times: Times) {}

  /** This much of a step is done. The bar should go on to `to` (0 to 1), which takes about `seconds` (`pace`). Null: nothing new, as the bar never goes back. */
  at(step: Step, frac = 0): { from: number; to: number; seconds: number } | null {
    const i = ORDER.indexOf(step);
    if (i < this.step || (i === this.step && frac < this.frac)) return null;
    this.step = i; this.frac = Math.min(1, frac);
    const total = ORDER.reduce((n, s) => n + this.times[s], 0), before = ORDER.slice(0, i).reduce((n, s) => n + this.times[s], 0), mine = this.times[step], left = mine * (1 - this.frac);
    return { from: (before + mine * this.frac) / total, to: (before + mine) / total, seconds: Math.max(0.15, left) };
  }
}
