/** What you do with food before it goes on the fire: cut, grind, crush, mix. You stand at a prep table, and everything you carry goes through at once. Pure rules, no drawing. The table is in `build/furnish.ts`, and what moves on it is in `prepView.ts`. */
import { told, type ItemId, type Pack } from '../loot/loot';
import type { Deed } from '../player/deeds';

export type Prep = { /** Where on the table. */ at: 'board' | 'grinder' | 'mortar' | 'bowl'; needs: Partial<Record<ItemId, number>>; gives: { id: ItemId; n: number }; /** What the hand does. */ how: Deed; /** How long the first takes, and every other one (s). */ first: number; each: number };
/** The table, and where everything on it is: from its left end and its back (m). */
export const TABLE = { long: 1.4, high: 0.9, deep: 0.66, grinder: { x: 1.13, z: 0.3, up: 0.2 }, tray: { x: 0.965, z: 0.3 }, mortar: { x: 0.15, z: 0.47, up: 0.088 }, bowl: { x: 0.27, z: 0.2, up: 0.085 }, board: { x: 0.62, z: 0.36, long: 0.44, deep: 0.32, up: 0.024 } } as const;
/** In the order you do them. */
export const PREPS = {
  cut: { at: 'board', needs: { raw: 1 }, gives: { id: 'cubes', n: 1 }, how: 'slice', first: 2.2, each: 0.4 },
  grind: { at: 'grinder', needs: { cubes: 1 }, gives: { id: 'ground', n: 1 }, how: 'crank', first: 2.6, each: 0.45 },
  crush: { at: 'mortar', needs: { nettle: 1, chopped: 1 }, gives: { id: 'rub', n: 2 }, how: 'pound', first: 2.2, each: 0.4 },
  mix: { at: 'bowl', needs: { ground: 1, rub: 1 }, gives: { id: 'patty', n: 2 }, how: 'knead', first: 2.6, each: 0.45 },
} as const satisfies Record<string, Prep>;
export type PrepId = keyof typeof PREPS;
export const PREP_IDS = Object.keys(PREPS) as PrepId[];
export const prep = (id: PrepId): Prep => PREPS[id];
/** No batch takes longer than this (s): it is a job for a minute, not for an evening. */
export const LONGEST = 6;
export const secsFor = (id: PrepId, n: number): number => Math.min(LONGEST, prep(id).first + prep(id).each * (n - 1));

const meatOf = (p: Pick<Pack, 'count'>) => p.count('raw') + p.count('cubes') + p.count('ground');
/** How often you still have to crush for the meat you have. Without any meat, once. */
const crushes = (p: Pick<Pack, 'count'>) => (meatOf(p) ? Math.ceil(Math.max(0, meatOf(p) - p.count('rub')) / PREPS.crush.gives.n) : 1);
/** The onions that go under the knife along with the meat: only as many as the meat needs, so they are not all gone. */
const onions = (p: Pick<Pack, 'count'>) => Math.min(p.count('onion'), Math.max(0, crushes(p) - p.count('chopped')));
/** How often it can be done with what you carry. */
export function batch(id: PrepId, p: Pick<Pack, 'count'>): number {
  if (id === 'cut') return p.count('raw') + onions(p);
  const n = Math.min(...(Object.entries(prep(id).needs) as [ItemId, number][]).map(([i, k]) => Math.floor(p.count(i) / k))); return id === 'crush' ? Math.min(n, crushes(p)) : n;
}
const count = (n: number, one: string, more: string) => (n > 1 ? `${n} ${more}` : one);
/** "cut up 4 pieces of meat and 2 onions". */
export function sayPrep(id: PrepId, p: Pick<Pack, 'count'>): string {
  const n = batch(id, p), meat = p.count('raw'), o = onions(p); if (id === 'cut') return `cut up ${[meat && count(meat, 'the meat', 'pieces of meat'), o && count(o, 'an onion', 'onions')].filter(Boolean).join(' and ')}`;
  if (id === 'grind') return `grind ${count(n, 'the meat', 'pieces of meat')}`;
  return id === 'crush' ? `crush ${count(n, 'a nettle', 'nettles')} and ${count(n, 'an onion', 'onions')}` : `mix it and shape ${n * PREPS.mix.gives.n} patties`;
}
/** What is still missing for the next step, in words. */
export function wanting(p: Pick<Pack, 'count'>): string {
  const green = [!p.count('nettle') && 'nettles', !p.count('onion') && !p.count('chopped') && 'onions'].filter(Boolean).join(' and ');
  return !meatOf(p) ? `It takes raw meat${p.count('rub') ? '' : ', nettles and onions'}` : `For the seasoning it takes ${green || 'nettles and onions'}`;
}
/** Turns `n` times what it needs into what it gives, as far as there is room. How often it did. */
function turn(p: Pack, needs: Partial<Record<ItemId, number>>, gives: { id: ItemId; n: number }, n: number): number {
  const all = Object.entries(needs) as [ItemId, number][]; let times = 0;
  for (; times < n && all.every(([i, k]) => p.count(i) >= k); times++) {
    for (const [i, k] of all) p.spend(i, k); const over = p.add({ ...gives });
    if (over) { p.spend(gives.id, gives.n - over); for (const [i, k] of all) p.add({ id: i, n: k }); break; }
  }
  return times;
}
/** All of it at once. What came of it, in words. Nothing is lost when there is no room. */
export function prepare(id: PrepId, p: Pack): { made: number; say: string } {
  const n = batch(id, p), { needs, gives } = prep(id), o = id === 'cut' ? onions(p) : 0; if (n < 1) return { made: 0, say: 'Something is missing' };
  const made = turn(p, needs, gives, n - o) * gives.n, also = o ? turn(p, { onion: 1 }, { id: 'chopped', n: 1 }, o) : 0;
  return { made: made + also, say: made + also ? `Ready: ${[made && told({ id: gives.id, n: made }), also && told({ id: 'chopped', n: also })].filter(Boolean).join(', ')}` : 'Your pack is full' };
}
