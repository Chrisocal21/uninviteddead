/** What you do with food before it goes on the fire: cut, grind, crush, mix, and put together. You stand at a prep table, and everything you carry goes through at once. Pure rules, no drawing. The table is in `build/furnish.ts`, and what moves on it is in `prepView.ts`. */
import { told, type ItemId, type Pack } from '../loot/loot';
import { MIXES, PIECES } from './numbers';
import type { Deed } from '../player/deeds';

export type Prep = { /** Where on the table. */ at: 'board' | 'grinder' | 'mortar' | 'bowl'; needs: Partial<Record<ItemId, number>>; gives: { id: ItemId; n: number }; /** What else comes of it. What of this does not fit is gone. */ also?: readonly { id: ItemId; n: number }[]; /** This one does as well, and goes first. */ or?: Partial<Record<ItemId, ItemId>>; /** No more than so many at a time: what goes in is good for other things too. */ few?: number; /** It takes a bottle of water, for all of it together, and you keep the bottle. */ wet?: true; /** What the hand does. */ how: Deed; /** How long the first takes, and every other one (s). */ first: number; each: number };
/** The table, and where everything on it is: from its left end and its back (m). The plain wood table of the camps, with the tools on its near side. */
export const TABLE = { long: 1.74, high: 0.9, deep: 1.06, grinder: { x: 1.42, z: 0.72, up: 0.2 }, tray: { x: 1.255, z: 0.72 }, mortar: { x: 0.24, z: 0.86, up: 0.088 }, bowl: { x: 0.38, z: 0.58, up: 0.085 }, board: { x: 0.8, z: 0.8, long: 0.44, deep: 0.32, up: 0.024 } } as const;
/** In the order you do them. */
export const PREPS = {
  skin: { at: 'board', needs: { hare: 1 }, gives: { id: 'rabbit', n: 1 }, also: [{ id: 'pelt', n: 1 }, { id: 'bones', n: 1 }], how: 'slice', first: 2.6, each: 1 },
  cut: { at: 'board', needs: { raw: 1 }, gives: { id: 'cubes', n: 1 }, how: 'slice', first: 2.2, each: 0.4 },
  grind: { at: 'grinder', needs: { cubes: 1 }, gives: { id: 'ground', n: 1 }, how: 'crank', first: 2.6, each: 0.45 },
  crush: { at: 'mortar', needs: { nettle: 1, chopped: 1 }, gives: { id: 'rub', n: 2 }, how: 'pound', first: 2.2, each: 0.4 },
  mix: { at: 'bowl', needs: { ground: 1, rub: 1 }, gives: { id: 'patty', n: 2 }, how: 'knead', first: 2.6, each: 0.45 },
  thread: { at: 'board', needs: { cubes: 1, chopped: 1, branch: 1 }, gives: { id: 'skewer', n: 2 }, how: 'knead', first: 2.4, each: 0.45 },
  mill: { at: 'mortar', needs: { cattail: 1 }, gives: { id: 'flour', n: 1 }, how: 'pound', first: 2.4, each: 0.4 },
  dough: { at: 'bowl', needs: { flour: 1 }, gives: { id: 'dough', n: 1 }, wet: true, how: 'knead', first: 2.4, each: 0.4 },
  burger: { at: 'board', needs: { patties: 1, bread: 1, chopped: 1 }, gives: { id: 'burger', n: 1 }, how: 'knead', first: 1.8, each: 0.4 },
  chop: { at: 'board', needs: { onion: 1 }, gives: { id: 'chopped', n: 1 }, how: 'slice', first: 1.8, each: 0.4 },
  leg: { at: 'board', needs: { leg: 1 }, gives: { id: 'raw', n: PIECES.leg.steaks }, how: 'slice', first: 2.9, each: 1.4 },
  ribs: { at: 'board', needs: { ribs: 1 }, gives: { id: 'raw', n: PIECES.ribs.steaks }, also: [{ id: 'bones', n: PIECES.ribs.bones }], how: 'slice', first: 2.4, each: 1 },
  joint: { at: 'board', needs: { rabbit: 1 }, gives: { id: 'raw', n: PIECES.rabbit.steaks }, also: [{ id: 'bones', n: PIECES.rabbit.bones }], how: 'slice', first: 2.2, each: 0.9 },
  // at the end, as the other player knows them by their place in this list
  meal: { at: 'mortar', needs: { dryCorn: 1 }, gives: { id: 'cornmeal', n: 1 }, how: 'pound', first: 2.4, each: 0.4 },
  campSalt: { at: 'mortar', needs: { salt: 1, herbs: 1, onion: 1 }, or: { herbs: 'pepper' }, few: 1, gives: { id: 'campSalt', n: MIXES.campSalt }, how: 'pound', first: 2.6, each: 0.4 },
  stewMix: { at: 'bowl', needs: { dryVeg: 2, campSalt: 1 }, few: 1, gives: { id: 'stewMix', n: MIXES.stewMix }, how: 'knead', first: 2.2, each: 0.4 },
  sausage: { at: 'bowl', needs: { ground: 1, fat: 1, campSalt: 1 }, gives: { id: 'sausage', n: MIXES.sausage }, how: 'knead', first: 2.8, each: 0.5 },
  salted: { at: 'board', needs: { cubes: 1, salt: 1 }, gives: { id: 'salted', n: 1 }, how: 'knead', first: 2, each: 0.35 },
} as const satisfies Record<string, Prep>;
/** Any knife cuts meat, the one from a kitchen drawer too, although you would not hit anybody with it. */
export const canCut = (p: Pick<Pack, 'count' | 'blades'>) => p.blades().length > 0 || p.count('knife') > 0;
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
/** What it takes out of this pack. */
export const takes = (id: PrepId, p: Pick<Pack, 'count'>): Partial<Record<ItemId, number>> => Object.fromEntries((Object.entries(prep(id).needs) as [ItemId, number][]).map(([i, n]) => { const o = prep(id).or?.[i]; return [o && p.count(o) >= n ? o : i, n]; }));
/** How often it can be done with what you carry. */
export function batch(id: PrepId, p: Pick<Pack, 'count'>): number {
  if (id === 'cut') return p.count('raw') + onions(p);
  const n = Math.min(prep(id).few ?? Infinity, ...(Object.entries(takes(id, p)) as [ItemId, number][]).map(([i, k]) => Math.floor(p.count(i) / k)));
  if (id === 'chop') return p.count('chopped') || onions(p) ? 0 : Math.min(n, 2); if (prep(id).wet && !p.count('river') && !p.count('water')) return 0;
  return id === 'crush' ? Math.min(n, crushes(p)) : n;
}
const count = (n: number, one: string, more: string) => (n > 1 ? `${n} ${more}` : one);
/** "cut up 4 pieces of meat and 2 onions". */
export function sayPrep(id: PrepId, p: Pick<Pack, 'count'>): string {
  const n = batch(id, p), meat = p.count('raw'), o = onions(p); if (id === 'cut') return `cut up ${[meat && count(meat, 'the steak', 'steaks'), o && count(o, 'an onion', 'onions')].filter(Boolean).join(' and ')}`;
  if (id === 'skin') return `skin ${count(n, 'the rabbit', 'rabbits')}`;
  if (id === 'grind') return `grind ${count(n, 'the meat', 'pieces of meat')}`;
  if (id === 'crush') return `crush ${count(n, 'a nettle', 'nettles')} and ${count(n, 'an onion', 'onions')}`;
  return { mix: `mix it and shape ${n * PREPS.mix.gives.n} patties`, thread: `thread ${n * PREPS.thread.gives.n} skewers`, mill: `crush ${count(n, 'the cattail root', 'cattail roots')} to flour`, dough: `knead dough for ${count(n, 'a flatbread', 'flatbreads')}`, burger: `put ${count(n, 'a burger', 'burgers')} together`, chop: `chop ${count(n, 'an onion', 'onions')}`, leg: `cut ${count(n, 'the leg', 'legs')} into steaks`, ribs: `cut up ${count(n, 'the ribs', 'racks of ribs')}`, joint: `cut up ${count(n, 'the skinned rabbit', 'skinned rabbits')}`, meal: `grind ${count(n, 'the dried corn', 'ears of dried corn')} to cornmeal`, campSalt: `crush ${MIXES.campSalt} portions of camp salt`, stewMix: `mix ${n * MIXES.stewMix} bags of stew mix`, sausage: `make ${n * MIXES.sausage} sausages`, salted: `salt ${count(n, 'the cut meat', 'pieces of cut meat')} for the drying rack` }[id];
}
/** Only a knife and something flat to cut on: a table in a camp, a counter, a desk. The rest needs the tools on a table of your own. */
export const FLAT = PREP_IDS.filter((id) => PREPS[id].at === 'board');
/** What is still missing for the next step, in words. */
export function wanting(p: Pick<Pack, 'count'>): string {
  const green = [!p.count('nettle') && 'nettles', !p.count('onion') && !p.count('chopped') && 'onions'].filter(Boolean).join(' and ');
  return !meatOf(p) ? `It takes raw steaks${p.count('rub') ? '' : ', nettles and onions'}` : `For the seasoning it takes ${green || 'nettles and onions'}`;
}
/** Turns `n` times what it needs into what it gives, as far as there is room. How often it did. */
function turn(p: Pack, needs: Partial<Record<ItemId, number>>, gives: { id: ItemId; n: number }, n: number, also: readonly { id: ItemId; n: number }[] = []): number {
  const all = Object.entries(needs) as [ItemId, number][]; let times = 0;
  for (; times < n && all.every(([i, k]) => p.count(i) >= k); times++) {
    for (const [i, k] of all) p.spend(i, k); const over = p.add({ ...gives });
    if (over) { p.spend(gives.id, gives.n - over); for (const [i, k] of all) p.add({ id: i, n: k }); break; }
    for (const s of also) p.add({ ...s });
  }
  return times;
}
/** All of it at once. What came of it, in words. Nothing is lost when there is no room. */
export function prepare(id: PrepId, p: Pack): { made: number; say: string } {
  const n = batch(id, p), needs = takes(id, p), { gives, wet, also: more = [] } = prep(id), o = id === 'cut' ? onions(p) : 0; if (n < 1) return { made: 0, say: 'Something is missing' };
  const made = turn(p, needs, gives, n - o, more) * gives.n; if (made && wet && p.take(p.count('river') ? 'river' : 'water')) p.add({ id: 'bottle', n: 1 }); const also = o ? turn(p, { onion: 1 }, { id: 'chopped', n: 1 }, o) : 0;
  return { made: made + also, say: made + also ? `Ready: ${[made && told({ id: gives.id, n: made }), also && told({ id: 'chopped', n: also }), ...(made ? more.map((s) => told({ id: s.id, n: (s.n * made) / gives.n })) : [])].filter(Boolean).join(', ')}` : 'Your pack is full' };
}
