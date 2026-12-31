/** Things you make in your hands, from the pack page. Pure rules. What stands on the ground (fires, bedrolls, boxes) has its own rules. */
import { ITEMS, told, type ItemId, type Pack, type Stack } from '../loot/loot';
import { has, pay, soFar, type Need } from './camping';

export type Recipe = { label: string; needs: Need; /** Any one of these will do as well. */ any?: { of: readonly ItemId[]; name: string }; /** This one does for all of that one, and it is used first. */ instead?: Partial<Record<ItemId, ItemId>>; /** You need to have it, and you keep it. */ tool?: ItemId; gives: Stack; /** Makes as many as you have the makings for. */ all?: true; /** Only at a crafting table. */ table?: true };
export const RECIPES = {
  planks: { label: 'Planks', needs: { log: 1 }, tool: 'hatchet', gives: { id: 'plank', n: 2 }, all: true },
  bandage: { label: 'Bandages', needs: {}, any: { of: ['shirt', 'jeans', 'jacket'], name: 'a shirt, jeans or jacket' }, gives: { id: 'bandage', n: 2 } },
  rod: { label: 'Fishing rod', needs: { branch: 2, fiber: 4, nails: 1 }, instead: { fiber: 'fishline' }, gives: { id: 'rod', n: 1 }, table: true },
  bait: { label: 'Poisoned bait', needs: { raw: 1, baneberry: 2 }, gives: { id: 'bait', n: 1 }, table: true },
} as const satisfies Record<string, Recipe>;
export type RecipeId = keyof typeof RECIPES;
export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];
/** The two tables you can make, out of what you bring home. They stand in front of you afterwards. */
export const TABLES = {
  prep: { label: 'Prep table', needs: { plank: 4, nails: 6, scrap: 3, stones: 1 } }, craft_table: { label: 'Crafting table', needs: { plank: 6, nails: 10, scrap: 5, parts: 2 } },
} as const satisfies Record<string, { label: string; needs: Need }>;
export type TableId = keyof typeof TABLES;
export const TABLE_IDS = Object.keys(TABLES) as TableId[];
/** One of these, or one from another list (`gun/parts.ts`). */
type Which = RecipeId | Recipe;
const of = (r: Which): Recipe => (typeof r === 'string' ? RECIPES[r] : r);

/** What it takes out of this pack: the short way where you have what that takes. */
export const needsOf = (p: Pack, r: Recipe): Need => Object.fromEntries((Object.entries(r.needs) as [ItemId, number][]).map(([id, n]) => { const o = r.instead?.[id]; return o && p.count(o) ? [o, 1] : [id, n]; }));
const cloth = (p: Pack, r: Recipe) => r.any?.of.find((i) => p.count(i)) ?? null;
export const canCraft = (p: Pack, id: Which) => { const r = of(id); return has(p, needsOf(p, r)) && (!r.any || cloth(p, r) !== null) && (!r.tool || hasTool(p, r.tool)); };
/** A fire axe cuts whatever a hatchet does. */
export const hasTool = (p: Pack, id: ItemId) => p.count(id) > 0 || (id === 'hatchet' && p.count('fireaxe') > 0);
/** What it takes, and what there is of it. */
export const lacks = (p: Pack, id: Which): string => { const r = of(id), own = Object.entries(needsOf(p, r)).map(([i, n]) => { const o = r.instead?.[i as ItemId]; return `${soFar(p, { [i]: n })}${o ? ` or ${ITEMS[o].name.toLowerCase()}` : ''}`; }).join(', '); return [own, r.any && (cloth(p, r) ? `One ${ITEMS[cloth(p, r)!].name.toLowerCase()}` : `Takes ${r.any.name}`), r.tool && !hasTool(p, r.tool) && `and a ${ITEMS[r.tool].name.toLowerCase()}`].filter(Boolean).join(', '); };
/** Makes it. What came of it, in words. Nothing is lost when there is no room. */
export function craft(p: Pack, id: Which): { made: number; say: string } {
  const r = of(id); if (!canCraft(p, id)) return { made: 0, say: `${r.label}: ${lacks(p, id)}` };
  let made = 0;
  do {
    const one = cloth(p, r), needs = needsOf(p, r); pay(p, needs); if (one) p.take(one);
    const over = p.add(r.gives);
    if (over) { p.spend(r.gives.id, r.gives.n - over); for (const [i, n] of Object.entries(needs) as [ItemId, number][]) p.add({ id: i, n }); if (one) p.add({ id: one, n: 1 }); break; }
    made += r.gives.n;
  } while (r.all && canCraft(p, id));
  return { made, say: made ? `Made: ${told({ id: r.gives.id, n: made })}` : 'Your pack is full' };
}
