import { describe, expect, it } from 'vitest';
import { PARTS, RECIPES, RECIPE_IDS, WORTH, canCook, gather, stageAt } from '../src/camp/recipes';
import { Pack, item } from '../src/loot/loot';

const pack = (...s: [Parameters<Pack['count']>[0], number][]) => { const p = new Pack(16); for (const [id, n] of s) p.add({ id, n }); return p; };
describe('the recipe book', () => {
  it('has about a dozen, half of them known from the start, and only things the game has', () => { expect(RECIPE_IDS.length).toBe(12); expect(RECIPE_IDS.filter((r) => RECIPES[r].known)).toHaveLength(6); for (const all of Object.values(PARTS)) for (const id of all) expect(item(id).name).toBeTruthy(); });
  it('makes every meal worth more than what went into it, eaten as it is', () => { for (const r of RECIPE_IDS) { const { needs, feeds, wets } = RECIPES[r], raw = Object.entries(needs).reduce((n, [part, k]) => n + k * Math.min(...PARTS[part as keyof typeof PARTS].map((i) => (i === 'water' || i === 'river' ? 0 : item(i).feeds ?? 0))), 0); expect(feeds + wets, r).toBeGreaterThan(raw); } });
  it('takes the right things, and never counts one twice', () => {
    expect(canCook('hash', pack(['raw', 1], ['potato', 1], ['onion', 1]))).toBe(true);
    const soup = gather('stew', pack(['raw', 1], ['carrot', 1], ['water', 1])); expect(soup.short).toEqual({ green: 1 });
    expect(gather('beanSoup', pack(['beans', 1], ['potato', 1], ['river', 1])).short).toEqual({});
  });
  it('goes from raw to burnt, and a pot waits longer than the flames', () => {
    const s = RECIPES.steak.secs; expect([0, 0.8, 1.2, 1.6, 2.5].map((k) => stageAt('steak', s * k))).toEqual(['raw', 'nearly', 'done', 'charred', 'burnt']);
    expect(stageAt('stew', RECIPES.stew.secs * 1.6)).toBe('done'); expect(WORTH.done).toBeGreaterThan(WORTH.charred);
  });
});
