/** What the crafting table makes, and that nobody gets rich by making things back and forth. */
import { describe, expect, it } from 'vitest';
import { furn } from '../src/build/furnish';
import { RECIPES, RECIPE_IDS, SAID, STANDS, STAND_IDS, TABLES, TABLE_IDS, canCraft, craft, lacks, type Recipe, type RecipeId, type Stand } from '../src/camp/craft';
import { PREPS, PREP_IDS } from '../src/camp/prep';
import { MADE } from '../src/gun/parts';
import { ITEMS, Pack, item, type ItemId } from '../src/loot/loot';

const all = RECIPE_IDS.map((id) => ({ id, ...(RECIPES[id] as Recipe) })), atTable = all.filter((r) => r.table), fill = (r: Recipe, but?: ItemId) => { const p = new Pack(); for (const [i, n] of Object.entries(r.needs) as [ItemId, number][]) if (i !== but) p.add({ id: i, n }); if (r.any) p.add({ id: r.any.of[0], n: 1 }); if (r.tool && r.tool !== but) p.add({ id: r.tool, n: 1 }); return p; };
/** What one is worth against the others. A price list like this one can only exist when no chain of recipes gives back more than it took. */
const WORTH: Partial<Record<ItemId, number>> = { nails: 1, scrap: 10, can: 2, parts: 9, cloth: 3, fiber: 1, branch: 2, log: 16, plank: 8, bandage: 12, rope: 3, rag: 12, rough: 24, shirt: 24, jeans: 24, jacket: 24, boots: 10, gloves: 10, stones: 2, river: 1, raw: 20, fish: 20, baneberry: 2, nettle: 3, fishline: 4, sap: 2, drywood: 2, rawhide: 9, dryPelt: 5, bones: 5, yarrow: 3, lettuce: 3, tomato: 3, onion: 3, salad: 9, yarrowWrap: 15, salt: 2, saltBlock: 40, pepper: 2, herbs: 2, campSalt: 1, dryVeg: 2, stewMix: 2, ground: 20, fat: 6, sausage: 13, tallow: 6, dried: 15, saltJerky: 15, dryBerries: 4, cubes: 20, salted: 22, parched: 3, trailMix: 7, pemmican: 12 };
const cost = (needs: Partial<Record<ItemId, number>>) => (Object.entries(needs) as [ItemId, number][]).reduce((s, [i, n]) => { expect(WORTH[i], `${i} has no price`).toBeGreaterThan(0); return s + WORTH[i]! * n; }, 0);

describe('the crafting table', () => {
  it('is worth building: it makes at least ten things, and your hands keep what you need to stay alive', () => {
    expect(atTable.length + STAND_IDS.filter((id) => !(STANDS[id] as Stand).hand).length).toBeGreaterThanOrEqual(10);
    for (const id of ['planks', 'rope', 'rags', 'rough'] as const) expect(RECIPES[id]).not.toHaveProperty('table');
  });
  it('leaves guns, ammo, truck parts and first aid kits to the special benches', () => { for (const r of all) expect(['gun', 'handgun', 'ammo', 'part', 'mod'], r.id).not.toContain(item(r.gives.id).kind); expect(all.map((r) => r.gives.id)).not.toContain('kit'); });
  it('makes only what can be found as well, so nothing here is a must', () => { for (const id of ['hatchet', 'crowbar', 'wrench', 'screwdriver', 'nails', 'scrap', 'bandage', 'fertilizer'] as const) expect(Object.hasOwn(ITEMS, id)).toBe(true); expect(furn('barrel').does).toBe('stove'); });
  it('makes each one out of just what it says, and keeps the tool', () => {
    for (const r of all) { const p = fill(r); expect(canCraft(p, r.id), r.id).toBe(true); expect(craft(p, r.id).made, r.id).toBe(r.gives.n); const left = p.stacks.filter((s) => s.id !== r.gives.id).map((s) => s.id); expect(left, r.id).toEqual(r.tool ? [r.tool] : []); expect(p.count(r.gives.id), r.id).toBe(r.gives.n); }
  });
  it('says what is missing, one thing at a time', () => {
    for (const r of atTable) for (const i of Object.keys(r.needs) as ItemId[]) { const p = fill(r, i); expect(canCraft(p, r.id), `${r.id} without ${i}`).toBe(false); expect(lacks(p, r.id).toLowerCase(), r.id).toContain(ITEMS[i].name.toLowerCase()); }
    for (const r of atTable) if (r.tool) { const p = fill(r, r.tool); expect(canCraft(p, r.id), r.id).toBe(false); expect(lacks(p, r.id), r.id).toContain('hammer'); }
  });
  it('gives nothing for free: no way round through the recipes comes out ahead', () => {
    for (const r of all) expect(WORTH[r.gives.id] === undefined ? 0 : WORTH[r.gives.id]! * r.gives.n, r.id).toBeLessThanOrEqual(cost(r.needs) + (r.any ? Math.min(...r.any.of.map((i) => WORTH[i]!)) : 0));
    // what weapon parts and food take, they never give back
    const back = new Set<ItemId>([...all.map((r) => r.gives.id), ...PREP_IDS.map((q) => PREPS[q].gives.id)]); for (const [id, r] of Object.entries(MADE)) { expect(back.has(id as ItemId), id).toBe(false); expect(cost(r!.needs) + (r!.any ? 1 : 0), id).toBeGreaterThan(0); }
    for (const r of all) if (!(r.gives.id in WORTH)) for (const q of all) { expect(Object.keys(q.needs), `${q.id} out of ${r.gives.id}`).not.toContain(r.gives.id); }
  });
  it('gives back just what went in when you take it apart', () => { for (const id of Object.keys(STANDS) as (keyof typeof STANDS)[]) expect(furn(id).cost).toEqual(STANDS[id].needs); for (const id of TABLE_IDS) expect(furn(id).cost).toEqual(TABLES[id].needs); });
  it('never costs more than a good search brings home', () => { for (const r of atTable) { for (const [i, n] of Object.entries(r.needs) as [ItemId, number][]) expect(n, `${r.id}: ${i}`).toBeLessThanOrEqual(6); } });
  it('has a place and a few plain words for each', () => { for (const id of RECIPE_IDS as RecipeId[]) { const { group, about } = SAID[id]; expect(group.length, id).toBeGreaterThan(3); expect(about.length, id).toBeGreaterThan(20); expect(about.length, id).toBeLessThan(130); expect(about.endsWith('.'), id).toBe(true); } expect(new Set(all.map((r) => r.label)).size).toBe(all.length); });
});
