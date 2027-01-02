/** What you build with, and how to add it up. Pure rules, no drawing. */
import type { ItemId } from '../loot/loot';

/** In the order they are told. */
export const STUFF = ['plank', 'nails', 'stones', 'scrap', 'cloth', 'parts'] as const satisfies readonly ItemId[];
/** What only camp things are made of: the build menu does not count it. */
const CAMP = ['branch', 'rope', 'log', 'tarp', 'whole_empty_barrel', 'tallow', 'fiber'] as const satisfies readonly ItemId[], ALL = [...STUFF, ...CAMP] as const;
export type Stuff = (typeof ALL)[number];
export type Cost = Partial<Record<Stuff, number>>;
/** One of it, and more than one. */
const WORDS: Record<Stuff, [string, string]> = { plank: ['plank', 'planks'], nails: ['nail', 'nails'], stones: ['stone', 'stones'], scrap: ['scrap metal', 'scrap metal'], cloth: ['cloth', 'cloth'], parts: ['spare part', 'spare parts'], branch: ['branch', 'branches'], rope: ['rope', 'ropes'], log: ['log', 'logs'], tarp: ['tarp', 'tarps'], whole_empty_barrel: ['empty barrel', 'empty barrels'], tallow: ['tallow', 'tallow'], fiber: ['plant fiber', 'plant fiber'] };
/** Where to get it, for whoever is short of it. */
export const WHERE: Record<Stuff, string> = { plank: 'Take pallets, fences and old furniture apart with a hammer, or saw up a tree', nails: 'In toolboxes and workshops, and out of the furniture you take apart', stones: 'Look down at a rock in the woods, or at the gravel by the river', scrap: 'Take cars, fridges and steel shelves apart with a wrench', cloth: 'Cut up couches and armchairs with a knife, or empty a rack of clothes', parts: 'Out of cars and televisions. It takes a wrench or a screwdriver', branch: 'Off any tree, with your hands', rope: 'Twist it out of plant fiber on the Crafting tab', log: 'Cut a tree down', tarp: 'Each of you brought one', whole_empty_barrel: 'At the swap meet, by the wrecks behind the self storage, and behind the gas station', tallow: 'Melt fat in a pan', fiber: 'Pull up bushes and tall grass' };
export const wordFor = (s: Stuff, n: number) => WORDS[s][n === 1 ? 0 : 1];

/** Each thing in it, and how many: nothing that takes none. */
export const lines = (c: Cost): [Stuff, number][] => ALL.flatMap((s) => (c[s] ? [[s, c[s]!] as [Stuff, number]] : []));
/** "2 planks and 3 nails". */
export function told(c: Cost): string { const all = lines(c).map(([s, n]) => `${n} ${wordFor(s, n)}`); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : (all[0] ?? 'nothing'); }
export const plus = (a: Cost, b: Cost): Cost => { const out: Cost = { ...a }; for (const [s, n] of lines(b)) out[s] = (out[s] ?? 0) + n; return out; };
export const times = (c: Cost, k: number): Cost => Object.fromEntries(lines(c).map(([s, n]) => [s, n * k]));
/** What there is too little of, and how much more it takes. */
export const lacking = (c: Cost, have: Cost): Cost => Object.fromEntries(lines(c).flatMap(([s, n]) => (n > (have[s] ?? 0) ? [[s, n - (have[s] ?? 0)]] : [])));
export const enough = (c: Cost, have: Cost) => lines(c).every(([s, n]) => n <= (have[s] ?? 0));
/** All there is, in several places together. */
export const stockOf = (stores: { count(id: ItemId): number }[]): Record<Stuff, number> => Object.fromEntries(ALL.map((s) => [s, stores.reduce((n, p) => n + p.count(s), 0)])) as Record<Stuff, number>;
/** Takes it out of them, the first one first. False, and nothing taken, if there is not enough. */
export function payFrom(stores: { count(id: ItemId): number; take(id: ItemId): boolean }[], c: Cost): boolean {
  if (!enough(c, stockOf(stores))) return false;
  for (const [s, n] of lines(c)) { let left = n; for (const p of stores) while (left > 0 && p.take(s)) left--; }
  return true;
}
