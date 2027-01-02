/** What a dish remembers of how it was made: whether it was salted or made with tallow or broth, and what you can see in the bowl. It goes with the dish from the pot to your pack and to the other player, as one short word. Pure rules. */
import type { ItemId } from '../loot/loot';
import { EXTRA } from './numbers';

/** What can go into a dish on top of what it takes. */
export type Extra = keyof typeof EXTRA;
const MARKS = { salt: 's', tallow: 't', broth: 'b', hardtack: 'h', onion: 'o', berries: 'f' } as const satisfies Record<Extra, string>;
export const EXTRAS = Object.keys(MARKS) as Extra[];
/** What it looks like cut up in a bowl or a pot: how many pieces of it, its color, how big each is (m, in a pot), and how it is cut. */
export type Look = { n: number; color: string; size: number; is: 'cut' | 'round' | 'leaf' | 'slice' };
const MEAT = (color: string): Look => ({ n: 8, color, size: 0.0145, is: 'cut' }), BERRY = (color: string): Look => ({ n: 11, color, size: 0.0065, is: 'round' });
export const LOOKS: Partial<Record<ItemId, Look>> = {
  cubes: MEAT('#6a3b26'), raw: MEAT('#6a3b26'), cooked: MEAT('#5c3120'), rabbit: MEAT('#a87a58'), roastRabbit: MEAT('#9a6a46'), roastLeg: MEAT('#5c3120'), roastRibs: MEAT('#6a3a22'), dried: { n: 9, color: '#4a2417', size: 0.012, is: 'slice' }, saltJerky: { n: 9, color: '#5a3020', size: 0.012, is: 'slice' }, fish: MEAT('#e2cfae'), grilled: MEAT('#dcc096'), driedFish: MEAT('#b8905e'),
  carrot: { n: 7, color: '#d9701f', size: 0.0135, is: 'slice' }, potato: { n: 6, color: '#e0cd92', size: 0.0145, is: 'cut' }, onion: { n: 9, color: '#ece2cb', size: 0.0085, is: 'slice' }, tomato: { n: 6, color: '#b53a22', size: 0.013, is: 'cut' }, corn: { n: 18, color: '#dba62f', size: 0.0052, is: 'round' }, oyster: { n: 7, color: '#d9c6a0', size: 0.0125, is: 'slice' }, cattail: { n: 6, color: '#cdb88a', size: 0.012, is: 'slice' },
  beans: { n: 20, color: '#7a4526', size: 0.0078, is: 'round' }, sausage: { n: 7, color: '#8a4632', size: 0.014, is: 'slice' }, friedSausage: { n: 7, color: '#6e3c20', size: 0.014, is: 'slice' }, hardtack: { n: 5, color: '#cfae74', size: 0.016, is: 'cut' }, rub: { n: 7, color: '#4c6230', size: 0.0085, is: 'leaf' },
  nettle: { n: 11, color: '#2f5426', size: 0.0135, is: 'leaf' }, lettuce: { n: 8, color: '#6f9a45', size: 0.0125, is: 'leaf' }, berries: BERRY('#3c2f63'), huckle: BERRY('#c43a24'), strawberry: { n: 6, color: '#b8282c', size: 0.011, is: 'slice' }, dryBerries: BERRY('#4a2438'), dryVeg: { n: 9, color: '#b0622c', size: 0.011, is: 'slice' }, stewMix: { n: 11, color: '#b9793c', size: 0.011, is: 'slice' },
};
const SHOWN = Object.keys(LOOKS) as ItemId[], /** No bowl shows more kinds than this. */ KINDS = 6;
/** One word for it, or nothing if there is nothing to remember. The same things always make the same word, so two alike lie on one pile. */
export function mixOf(extras: Iterable<Extra>, inside: Iterable<ItemId> = []): string | undefined {
  const e = new Set(extras), i = new Set(inside), marks = EXTRAS.filter((x) => e.has(x)).map((x) => MARKS[x]).join(''), all = SHOWN.filter((x) => i.has(x)).slice(0, KINDS); return marks || all.length ? `${marks}:${all.join()}` : undefined;
}
export const extrasOf = (mix: string | undefined): Extra[] => { const marks = mix?.split(':')[0] ?? ''; return EXTRAS.filter((x) => marks.includes(MARKS[x])); };
export const insideOf = (mix: string | undefined): ItemId[] => { const all = (mix?.split(':')[1] ?? '').split(','); return SHOWN.filter((x) => all.includes(x)); };
/** Out of a save or from the other player, and only what makes sense. */
export const readMix = (v: unknown): { mix?: string } => { const mix = typeof v === 'string' && v.length < 120 ? mixOf(extrasOf(v), insideOf(v)) : undefined; return mix ? { mix } : {}; };
/** More went into a pot: you see all of it, but what only half of it was made with it is not made with. */
export const blend = (a: string | undefined, b: string | undefined): string | undefined => { const y = extrasOf(b); return mixOf(extrasOf(a).filter((x) => y.includes(x)), [...insideOf(a), ...insideOf(b)]); };
/** What a broth is called after what went in. Null: as always. */
export function nameOf(id: ItemId, mix: string | undefined): string | null {
  if (id !== 'broth') return null; const all = insideOf(mix), hare = all.includes('roastRabbit'), deer = all.some((i) => i === 'cooked' || i === 'roastLeg' || i === 'roastRibs'); return hare === deer ? null : hare ? 'Rabbit broth' : 'Venison broth';
}
