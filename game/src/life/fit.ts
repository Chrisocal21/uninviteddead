/**
 * How fit you are. It moves slowly, over days: up when you eat, drink and move about, down when you go hungry or thirsty or are sick. It is about breath and legs, never about weight.
 * Pure rules. In the middle nothing is any different from how the game was before there was this.
 */
/** Where everybody begins, out of 100. */
export const FIT = 50;
/** Running costs this many times as much, and your breath comes back this many times as fast. */
export const runsFit = (fit: number) => 1.35 - 0.7 * (fit / 100), restsFit = (fit: number) => 0.7 + 0.6 * (fit / 100);
export type Living = { hours: number; food: number; water: number; sick: boolean; /** Running since the last time (s). */ ran: number; asleep: boolean };
/** What an hour does: well fed; low on something; with nothing left of it; sick. And a second of running, on a full stomach. */
const WELL = 0.12, LOW = -0.35, NOTHING = -1.1, SICK = -1, RUN = 0.03, /** The most that running can do in an hour. */ MOST = 0.9;
export function fitter(fit: number, l: Living): number {
  const least = Math.min(l.food, l.water), rate = (least <= 0 ? NOTHING : least < 20 ? LOW : least >= 40 ? WELL : 0) * (l.asleep ? 0.5 : 1) + (l.sick ? SICK : 0), up = least >= 20 && !l.sick ? Math.min(l.ran * RUN, MOST * Math.max(l.hours, 0.02)) : 0;
  return Math.min(100, Math.max(0, fit + (rate * l.hours + up) * (rate + up > 0 ? 1 - Math.max(0, fit - 60) / 60 : 1))); // the last bit is the hardest
}
export const SHAPES = ['Worn out', 'Out of shape', 'Holding up', 'In good shape', 'Fit as ever'] as const;
export const shapeOf = (fit: number) => (fit < 20 ? 0 : fit < 40 ? 1 : fit < 62 ? 2 : fit < 82 ? 3 : 4);
/** What it says when you get from one to the next. */
export const shapeText = (from: number, to: number): string => (to > from ? `${SHAPES[to]}: you run longer and get your breath back sooner` : `${SHAPES[to]}: you tire sooner. Eat, drink and rest`);
