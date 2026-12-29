/** The recipe book: what goes in, where it is cooked, how long, and what a good meal does for you. Pure rules, no page. The cooking screen (H.30, step 2) is built on these; the game does not use them yet. */
import type { ItemId, Pack, Stack } from '../loot/loot';

/** Any one of these will do for one part of a dish. The least worth having comes first. */
export const PARTS = {
  meat: ['raw'], fish: ['fish'], flesh: ['fish', 'raw'], root: ['carrot', 'potato', 'onion'], green: ['onion', 'lettuce', 'carrot', 'tomato', 'potato', 'corn'], fruit: ['berries', 'strawberry'], beans: ['beans'], corn: ['corn'], potato: ['potato'], onion: ['onion'], tomato: ['tomato'], crackers: ['crackers'], water: ['river', 'water'],
} as const satisfies Record<string, readonly ItemId[]>;
export type Part = keyof typeof PARTS;
/** Over the flames, or in a pot that hangs over them. */
export type Where = 'fire' | 'pot';
/** Few, and easy to feel. `full`: hunger waits. `rested`: you tire slower. `warm`: wounds mend by themselves. `strong`: you carry more. Hours of the game's clock. */
export type Buff = { what: 'full' | 'rested' | 'warm' | 'strong'; hours: number };
export type Recipe = { name: string; needs: Partial<Record<Part, number>>; where: Where; /** Until it is done (s). */ secs: number; feeds: number; wets: number; buff: Buff | null; /** You know it from the start. */ known: boolean };
export const RECIPES = {
  steak: { name: 'Fire-grilled meat', needs: { meat: 1 }, where: 'fire', secs: 12, feeds: 45, wets: 0, buff: null, known: true },
  trout: { name: 'Grilled fish', needs: { fish: 1 }, where: 'fire', secs: 9, feeds: 35, wets: 0, buff: null, known: true },
  potatoes: { name: 'Potatoes in the coals', needs: { potato: 2 }, where: 'fire', secs: 14, feeds: 36, wets: 0, buff: null, known: true },
  corn: { name: 'Corn on the fire', needs: { corn: 2 }, where: 'fire', secs: 8, feeds: 38, wets: 0, buff: null, known: true },
  stew: { name: 'Camp stew', needs: { flesh: 1, green: 2, water: 1 }, where: 'pot', secs: 20, feeds: 70, wets: 25, buff: { what: 'full', hours: 6 }, known: true },
  berryTea: { name: 'Hot berry tea', needs: { fruit: 2, water: 1 }, where: 'pot', secs: 8, feeds: 12, wets: 55, buff: { what: 'warm', hours: 3 }, known: true },
  hash: { name: 'Meat and potato hash', needs: { meat: 1, potato: 1, onion: 1 }, where: 'fire', secs: 15, feeds: 75, wets: 0, buff: { what: 'strong', hours: 6 }, known: false },
  chowder: { name: 'River chowder', needs: { fish: 1, potato: 1, corn: 1, water: 1 }, where: 'pot', secs: 20, feeds: 78, wets: 28, buff: { what: 'rested', hours: 6 }, known: false },
  chili: { name: 'Bean chili', needs: { meat: 1, beans: 1, tomato: 1 }, where: 'pot', secs: 18, feeds: 95, wets: 10, buff: { what: 'strong', hours: 8 }, known: false },
  beanSoup: { name: 'Bean soup', needs: { beans: 1, root: 1, water: 1 }, where: 'pot', secs: 14, feeds: 58, wets: 30, buff: { what: 'full', hours: 4 }, known: false },
  fishCakes: { name: 'Fish cakes', needs: { fish: 1, crackers: 1, onion: 1 }, where: 'fire', secs: 12, feeds: 66, wets: 0, buff: { what: 'rested', hours: 4 }, known: false },
  cobbler: { name: 'Berry cobbler', needs: { fruit: 3, crackers: 1 }, where: 'pot', secs: 16, feeds: 48, wets: 8, buff: { what: 'warm', hours: 6 }, known: false },
} as const satisfies Record<string, Recipe>;
export type RecipeId = keyof typeof RECIPES;
export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];

/** What comes out of your pack for it, and which parts are short. */
export function gather(id: RecipeId, p: Pick<Pack, 'count'>): { use: Stack[]; short: Partial<Record<Part, number>> } {
  const used = new Map<ItemId, number>(), short: Partial<Record<Part, number>> = {}, needs = Object.entries(RECIPES[id].needs) as [Part, number][];
  for (const [part, n] of needs.sort((a, b) => PARTS[a[0]].length - PARTS[b[0]].length)) { // the choosy ones first, so nothing they need goes into another part
    let left = n;
    for (const i of PARTS[part]) { const take = Math.min(left, p.count(i) - (used.get(i) ?? 0)); if (take > 0) { used.set(i, (used.get(i) ?? 0) + take); left -= take; } }
    if (left) short[part] = left;
  }
  return { use: [...used].map(([i, n]) => ({ id: i, n })), short };
}
export const canCook = (id: RecipeId, p: Pick<Pack, 'count'>) => !Object.keys(gather(id, p).short).length;

/** How it is coming along: take it off while it is `done`. A bit of char is still a meal, and a burnt one is hardly any. */
export type Stage = 'raw' | 'nearly' | 'done' | 'charred' | 'burnt';
export function stageAt(id: RecipeId, secs: number): Stage {
  const k = secs / RECIPES[id].secs, slack = RECIPES[id].where === 'pot' ? 2 : 1; // a pot forgives more
  return k < 0.7 ? 'raw' : k < 1 ? 'nearly' : k < 1 + 0.45 * slack ? 'done' : k < 1 + 0.9 * slack ? 'charred' : 'burnt';
}
/** How much of its good is left in it. The buff only comes with one that is done. */
export const WORTH: Record<Stage, number> = { raw: 0, nearly: 0.7, done: 1, charred: 0.6, burnt: 0.15 };
