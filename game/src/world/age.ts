/**
 * How old everything is: one number, `age`, from 0 (the way it was in 2019) to 1 (eighteen years later). Pure rules, no drawing.
 * The clean version of a thing is always there. What the years did to it lies on top and follows from its age: rust, moss, what is bent, what is missing. The same thing at the same age always looks the same.
 *
 * How to age something: ask `luck` for its number, with where it stands and a word for the question, and then `happened` (yes or no, for a share of them) or `since` (little by little).
 * Never roll dice in a row for it: then one new thing would change all the others after it.
 */
import type { Road } from '../land/valley/types';
import { along, street, type Plot } from './plots';

export const NEW = 0, NOW = 1;
/** A house somebody looked after for long: whole windows, a roof that holds. */
export const KEPT = 0.35;
/** The whole town's: what stands at no house has this one. `?age=0` shows the clean town (only in the copy we work on). Set before anything is built. */
export const town = { age: NOW, /** Young alders in the yards (`alders.ts`). Not decided yet, so only with `?alders=1` in the copy we work on. */ alders: false };

/** A number from 0 to 1 for one thing and one question about it, always the same. */
export function luck(x: number, z: number, about: string): number {
  let h = 2166136261; const eat = (n: number) => { for (let k = 0; k < 4; k++) h = Math.imul(h ^ ((n >>> (k * 8)) & 255), 16777619); };
  eat(Math.round(x * 100)); eat(Math.round(z * 100)); for (let i = 0; i < about.length; i++) h = Math.imul(h ^ about.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Did it happen to this one? `share`: to how many of them it has after all eighteen years (0 to 1). What has happened stays that way when it gets older. */
export const happened = (age: number, lot: number, share: number) => lot < share * age;
/** How far it has gone: 0 until the age `from`, all of it (1) at `to`. */
export const since = (age: number, from = 0, to = NOW) => Math.min(1, Math.max(0, (age - from) / (to - from)));

/**
 * What a building tells, so that not everything happens to the same one, and most of them are quiet. `kept`: good enough to live in. `green`: grown over. `fallen`: something came down, hangs or is gone.
 * `people`: what somebody left behind or wrote.
 */
export const FATES = ['kept', 'quiet', 'green', 'fallen', 'people'] as const;
export type Fate = (typeof FATES)[number];
export type Years = { age: number; fate: Fate; /** The building is not there any more, or never was (`ruin.ts`). */ gone?: 'burned' | 'crushed' | 'unbuilt' };
/** Down a street, one house after the other. */
const ROUND: Fate[] = ['green', 'quiet', 'fallen', 'quiet', 'green', 'people', 'quiet', 'quiet'];
/** So many houses in a street for each good one, and no more than this many. */
const EACH = 8, MOST = 2;

/** The age of every building, by plot. `ways`: the ones you can go into, which are kept first. */
export function yearsOf(plots: Plot[], roads: Road[], ways: ReadonlySet<number>, all = town.age): Years[] {
  const out: Years[] = plots.map((q) => ({ age: all * (0.8 + 0.2 * luck(q.p[0].x, q.p[0].z, 'years')), fate: 'quiet' })), streets = new Map<Road, { i: number; at: number }[]>();
  plots.forEach((q, i) => {
    const { road, at } = street(along(q.sides[q.front], q.door, 1.2), roads); let far = 0, best = Infinity, run = 0;
    for (let k = 1; k < road.points.length; k++) { const a = road.points[k - 1], b = road.points[k], L = Math.hypot(b.x - a.x, b.z - a.z), d = Math.hypot(at.x - a.x, at.z - a.z) + Math.hypot(at.x - b.x, at.z - b.z) - L; if (d < best) { best = d; far = run + Math.hypot(at.x - a.x, at.z - a.z); } run += L; }
    streets.set(road, [...(streets.get(road) ?? []), { i, at: far }]);
  });
  const lot = (i: number, about: string) => luck(plots[i].p[0].x, plots[i].p[0].z, about);
  for (const list of streets.values()) {
    const row = list.sort((a, b) => a.at - b.at || a.i - b.i).map((v) => v.i), homes = row.filter((i) => plots[i].kind === 'house');
    const good = [...homes].sort((a, b) => Number(ways.has(b)) - Number(ways.has(a)) || lot(a, 'kept') - lot(b, 'kept')).slice(0, homes.length < 3 ? 0 : Math.min(MOST, Math.ceil(homes.length / EACH)));
    let turn = row.length ? Math.floor(lot(row[0], 'round') * ROUND.length) : 0;
    for (const i of row) {
      if (good.includes(i)) { out[i] = { age: all * KEPT, fate: 'kept' }; continue; }
      const fate = ROUND[turn++ % ROUND.length], lived = plots[i].kind === 'house' || plots[i].kind === 'other'; out[i].fate = fate === 'green' && !lived ? 'quiet' : fate;
    }
  }
  return out;
}
