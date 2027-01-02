import { describe, expect, it } from 'vitest';
import { BOOKS, BOOK_IDS, GOODS, MOST, POT, PARTS, PART_NAMES, RECIPES, RECIPE_IDS, burnsAt, cardIn, dishesOf, gather, goodsOf, goodText, knownAtFirst, portions, putOn, recipesOf, stageAt, takeOff, type Part, type Recipe, type RecipeId } from '../src/camp/recipes';
import { Needs, STRONG, WARM } from '../src/life/needs';
import { Pack, item, type ItemId } from '../src/loot/loot';
import { worth } from '../src/menu/cooking';
import { mulberry32 } from '../src/land/util/rng';
import { MEALS } from '../src/player/meal';
import { restore } from '../src/save/save';

const pack = (...s: [ItemId, number][]) => { const p = new Pack(); for (const [id, n] of s) p.add({ id, n }); return p; }, AT = { x: 3, y: 1, z: -4 };
/** What it is worth to eat what goes in as it is. */
const plain = (r: Recipe) => Object.entries(r.needs).reduce((n, [part, k]) => n + k! * Math.min(...PARTS[part as Part].map((i) => (i === 'water' || i === 'river' ? 0 : item(i).feeds ?? 0))), 0);
describe('the recipe book', () => {
  it('gives each its own meal that can be eaten, and the book says which of them you know from the start', () => {
    const MEALS_ = RECIPE_IDS.filter((r) => r !== 'boiled' && r !== 'tallow'), taught = BOOK_IDS.flatMap((b) => [...BOOKS[b].teaches]); expect(knownAtFirst().filter((r) => (taught as string[]).includes(r))).toEqual([]); expect([...knownAtFirst(), ...taught]).toHaveLength(RECIPE_IDS.length); const all = MEALS_.map((r) => RECIPES[r].makes); expect(all.filter((m, i) => all.indexOf(m) !== i), 'a bag of stew mix makes a stew as well').toEqual(['stew']);
    for (const id of [...all, 'scorched', 'burnt'] as ItemId[]) { expect(item(id).feeds, id).toBeGreaterThan(0); expect(MEALS[id as keyof typeof MEALS], id).toBeTruthy(); }
  });
  it('says for every part what it is called and where to find it, and uses only things the game has', () => { for (const [part, of] of Object.entries(PARTS)) { expect(PART_NAMES[part as Part].from.length).toBeGreaterThan(8); for (const id of of) expect(item(id).name).toBeTruthy(); } });
  it('makes every meal worth more than what went into it, and a burnt one hardly any', () => { for (const r of RECIPE_IDS.filter((q) => q !== 'coffee' && q !== 'boiled' && q !== 'tallow')) { const { feeds = 0, wets = 0 } = item(RECIPES[r].makes); expect(feeds + wets, r).toBeGreaterThan(plain(RECIPES[r])); expect(feeds, r).toBeGreaterThanOrEqual(item('burnt').feeds! * 2); } expect(item('scorched').feeds!).toBeGreaterThan(item('burnt').feeds!); });
  it('says what a good meal does in plain words', () => { for (const r of RECIPE_IDS) { const { buff, also } = RECIPES[r] as Recipe, all = [buff, also].filter((b) => !!b); expect(goodText(RECIPES[r])).toBe(all.map((b) => `${GOODS[b.what].name} for ${b.hours} hours: ${GOODS[b.what].does}`).join('. ')); expect(goodsOf(RECIPES[r].makes)).toEqual(all); } expect(goodsOf('beans')).toEqual([]); expect(worth('stew')).toMatch(/food and \d+ water/); });
});
describe('cooking', () => {
  it('boils broth out of cooked meat or any vegetable, in river water too, and the stew stays the better meal', () => {
    expect(gather('broth', pack(['raw', 3], ['water', 1])).short).toEqual({ roast: 1 }); expect(gather('broth', pack(['cooked', 1], ['river', 1])).short).toEqual({});
    for (const id of ['nettle', 'lettuce', 'corn', 'tomato'] as const) expect(portions('vegBroth', pack([id, 2], ['river', 1])), id).toBe(1);
    const all = (id: ItemId) => item(id).feeds! + item(id).wets!; for (const id of ['broth', 'vegBroth'] as const) { expect(item(id).wets!).toBeGreaterThanOrEqual(40); expect(all(id)).toBeLessThan(all('stew')); expect(item(id).feeds!).toBeLessThan(item('stew').feeds!); }
    const d = putOn(AT, 'broth', 1, pack(['cooked', 1], ['river', 1]))!; d.secs = RECIPES.broth.secs * 1.1; expect(takeOff(d)).toEqual([{ id: 'broth', n: 1, mix: ':cooked' }, { id: 'bottle', n: 1 }]);
  });
  it('takes the right things, and never counts one twice', () => {
    expect(portions('hash', pack(['raw', 1], ['potato', 1], ['onion', 1]))).toBe(1);
    expect(gather('stew', pack(['raw', 1], ['carrot', 1], ['water', 1])).short).toEqual({ green: 1 });
    expect(gather('beanSoup', pack(['beans', 1], ['potato', 1], ['river', 1])).short).toEqual({});
    expect(gather('stew', pack(['fish', 1], ['cooked', 1], ['carrot', 2], ['river', 1], ['water', 1])).use.map((s) => s.id).sort()).toEqual(['carrot', 'fish', 'river']);
  });
  it('cooks for up to four at once', () => {
    const p = pack(['raw', 9], ['potato', 3], ['onion', 3]); expect(portions('hash', p)).toBe(3); expect(portions('steak', p)).toBe(MOST);
    const d = putOn(AT, 'hash', 2, p)!; expect([p.count('raw'), p.count('potato'), p.count('onion')]).toEqual([7, 1, 1]); expect(putOn(AT, 'hash', 2, p)).toBeNull(); expect(p.count('raw')).toBe(7); d.secs = RECIPES.hash.secs; expect(takeOff(d)).toEqual([{ id: 'hash', n: 2 }]);
  });
  it('goes from raw to burnt, and a pot waits longer than a pan', () => {
    const s = RECIPES.steak.secs; expect([0, 0.8, 1.2, 2, 2.5].map((k) => stageAt('steak', s * k))).toEqual(['raw', 'nearly', 'done', 'charred', 'burnt']);
    expect(stageAt('stew', RECIPES.stew.secs * 2)).toBe('done'); expect(burnsAt('stew')).toBeGreaterThan(burnsAt('steak'));
    for (const r of RECIPE_IDS) expect(((burnsAt(r) - 1) / 2) * RECIPES[r].secs, r).toBeGreaterThan(5); // long enough to get back to it
  });
  it('stays on until it is done, and gives the bottles and cans back', () => {
    const p = pack(['raw', 1], ['beans', 1], ['tomato', 1]), d = putOn(AT, 'chili', 1, p)!; expect(takeOff(d)).toBeNull(); d.secs = RECIPES.chili.secs * 1.1; expect(takeOff(d)![0]).toEqual({ id: 'chili', n: 1 }); expect(takeOff(d)!.length).toBe(2);
    const stew = putOn(AT, 'stew', 1, pack(['raw', 1], ['carrot', 2], ['river', 1]))!; stew.secs = 1e4; expect(takeOff(stew)).toEqual([{ id: 'burnt', n: 1 }, { id: 'bottle', n: 1 }]);
  });
});
describe('what a meal does for you', () => {
  it('keeps hunger away for as long as it says, awake or asleep', () => { const n = new Needs(); n.food = 50; n.good({ what: 'full', hours: 6 }); n.pass(4); expect(n.food).toBe(50); expect(n.full).toBeCloseTo(2); n.pass(4); expect(n.food).toBeLessThan(50); expect(n.full).toBe(0); const plainly = new Needs(); plainly.food = 50; plainly.pass(2); expect(n.food).toBeCloseTo(plainly.food); });
  it('heals sooner and faster when warm, and two meals do not add up', () => { const n = new Needs(), was = n.mends, waits = n.waits; n.good({ what: 'warm', hours: 3 }); expect(n.mends).toBeCloseTo(was * WARM.mends); expect(n.waits).toBeLessThan(waits); n.good({ what: 'warm', hours: 1 }); expect(n.warm).toBe(3); expect(STRONG).toBeGreaterThan(1.2); });
});
describe('recipe cards', () => {
  it('turn up in kitchens, sooner the longer you found none, and never twice', () => {
    const known = new Set<RecipeId>(knownAtFirst()); const rnd = mulberry32(12); let kitchens = 0, dry = 0;
    while (known.size < RECIPE_IDS.length && kitchens < 200) { kitchens++; const card = cardIn(known, dry, rnd); if (card) { expect(known.has(card)).toBe(false); known.add(card); dry = 0; } else dry++; }
    expect(known.size).toBe(RECIPE_IDS.length); expect(kitchens).toBeLessThan(50); expect(cardIn(known, 99, () => 0)).toBeNull(); expect(cardIn(new Set(knownAtFirst()), 9, () => 0.99)).toBeTruthy();
  });
});
describe('in a save', () => {
  const old = { v: 1, hours: 30, home: { x: 1, z: 2, yaw: 0 }, fires: [], pack: [] };
  it('loads an older one, with the first recipes and nothing on the fire', () => { const s = restore(old)!; expect(s.dishes).toBeUndefined(); expect(recipesOf(s.recipes)).toEqual(knownAtFirst()); expect(s.goods).toBeUndefined(); });
  it('keeps a dish, the recipes and what a meal still does, and drops what makes no sense', () => {
    const d = { ...AT, id: 'stew', n: 2, secs: 7, used: [{ id: 'raw', n: 2 }] }, s = restore({ ...old, dishes: [d, { ...d, id: 'gold' }, { ...d, secs: 'x' }, null], recipes: ['chili', 'gold'], goods: { full: 3, warm: -1, strong: 'x' } })!;
    expect(s.dishes).toEqual([d]); expect([...s.recipes!].sort()).toEqual([...knownAtFirst(), 'chili'].sort()); expect(s.goods).toEqual({ full: 3, warm: 0, strong: 0, awake: 0 }); expect(dishesOf([{ ...d, n: 99 }])[0].n).toBe(POT); expect(dishesOf('x')).toEqual([]);
  });
});
