import { describe, expect, it } from 'vitest';
import { craft, canCraft, lacks, RECIPES } from '../src/camp/craft';
import { Needs } from '../src/life/needs';
import { ITEM_IDS, ITEMS, Pack, Pockets, item, type ItemId, type Stack } from '../src/loot/loot';
import { FORGOTTEN, LEFT, SOLD, bare, goodsIn } from '../src/loot/shops';
import { ANCHORS } from '../src/player/anchors';
import { carPlaces } from '../src/world/clutter';
import { CLUTTER, CONCRETE, OPEN, PLOTS } from '../src/world/concrete';
import { STOCK } from '../src/world/goods';
import { insideOf, roomPlaces } from '../src/world/inside';
import type { Stock } from '../src/world/lay';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0));
const shelf = (stock: Stock) => goodsIn('grocery', { fit: 'gondola', stock, spot: 'shelf' })!;
/** One such shelf looked through 600 times, each time in a new game. */
const looks = (stock: Stock) => Array.from({ length: 600 }, (_, i) => new Pockets(luck(900 + i * 7919)).in('shelf', 0, 0, shelf(stock)).filter((s) => s.id in shelf(stock).of));
const share = (all: Stack[][]) => all.filter((s) => s.length).length / all.length;

describe('the shops show the panic', () => {
  it('has as much to find on a shelf as you see on it', () => {
    for (const s of Object.keys(LEFT) as Stock[]) expect(STOCK[s].full, s).toBe(LEFT[s]);
    const seen = (['ammo', 'tins', 'drinks', 'food', 'house', 'hardware', 'seed'] as Stock[]).map((s) => share(looks(s))); for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1] - 0.05);
  });
  it('was stripped of cans, water, medicine and ammo first', () => { for (const s of ['tins', 'drinks', 'drug', 'ammo', 'bread'] as Stock[]) { expect(share(looks(s)), s).toBeLessThan(0.45); expect(share(looks(s)), s).toBeGreaterThan(0.04); } });
  it('has now and then a single can that rolled to the back, never a pile', () => { for (const s of ['tins', 'drinks', 'food'] as Stock[]) for (const got of looks(s)) { expect(got.length).toBeLessThanOrEqual(1); for (const g of got) expect(g.n).toBe(1); } });
  it('still has what nobody thought of, and a good handful of it', () => {
    for (const s of FORGOTTEN) expect(share(looks(s)), s).toBeGreaterThan(0.75);
    const seeds = looks('seed').flat(); expect(seeds.reduce((a, s) => a + s.n, 0) / seeds.length).toBeGreaterThan(3.5);
  });
  it('says that the boxes you see are empty', () => { expect(bare({ what: 'shelf' })).toBe('Only empty boxes left'); expect(bare({ fit: 'spinner', stock: 'seed' })).toBe('Only empty boxes left'); expect(bare({ what: 'dresser' })).toBe('Nothing in here'); expect(bare({})).toBe('Nothing in here'); });
});

describe('fishing line', () => {
  const p = (plan: string) => { const s = insides.find((i) => i.plan === plan)!, places = roomPlaces([s]); let n = 0; for (let r = 0; r < 300; r++) { const pk = new Pockets(luck(500 + r * 7919)); if (places.some(({ place }) => pk.in(place.spot!, 0, 0, goodsIn(s.plan, place)).some((g) => g.id === 'fishline'))) n++; } return n / 300; };
  it('hangs in the sporting goods store and the grocery store, and nowhere else', () => {
    expect(p('sports')).toBeGreaterThan(0.6); expect(p('grocery')).toBeGreaterThan(0.35); expect(Object.entries(SOLD).filter(([, g]) => 'fishline' in g.of).map(([k]) => k).sort()).toEqual(['grocery', 'sports']);
  });
  it('is a new thing at the end of the list, with a place in the hand', () => { expect(ITEM_IDS.indexOf('fishline')).toBe(ITEM_IDS.indexOf('rustWater') + 1); expect(ITEMS.fishline.name).toBe('Fishing line'); expect(ANCHORS.fishline).toBeTruthy(); });
  const pack = (...all: Stack[]) => { const q = new Pack(); for (const s of all) q.add(s); return q; };
  const wood: Stack[] = [{ id: 'branch', n: 2 }, { id: 'nails', n: 1 }];
  it('does for a rod what four plant fiber do', () => {
    const q = pack(...wood, { id: 'fishline', n: 2 }); expect(canCraft(q, 'rod')).toBe(true); expect(craft(q, 'rod').made).toBe(1); expect(q.count('fishline')).toBe(1); expect(q.count('branch')).toBe(0); expect(q.count('rod')).toBe(1);
  });
  it('is used before the fiber, and without it the fiber still does', () => {
    const both = pack(...wood, { id: 'fiber', n: 6 }, { id: 'fishline', n: 1 }); craft(both, 'rod'); expect([both.count('fiber'), both.count('fishline')]).toEqual([6, 0]);
    const old = pack(...wood, { id: 'fiber', n: 6 }); craft(old, 'rod'); expect(old.count('fiber')).toBe(2); expect(RECIPES.rod.needs.fiber).toBe(4);
  });
  it('says so when you have neither', () => { expect(lacks(pack(...wood), 'rod')).toContain('0 of 4 plant fiber or fishing line'); });
});

describe('the first two days', () => {
  /** Somebody new, who opens three places an hour, the nearest first, eats when hungry, and has only what lies in them: no river, no berries, no deer, nothing from the dead. */
  const from = CONCRETE.viewpoints.at(-1)!.pos, planOf = new Map(insides.flatMap((s) => s.blocks.map((b) => [b, s.plan] as const)));
  const places = [...roomPlaces(insides).map(({ place, at }) => ({ at, spot: place.spot!, goods: goodsIn(planOf.get(place)!, place) })), ...carPlaces(CLUTTER.items).map(({ place, at }) => ({ at, spot: place.spot!, goods: undefined }))].sort((a, b) => Math.hypot(a.at.x - from.x, a.at.z - from.z) - Math.hypot(b.at.x - from.x, b.at.z - from.z));
  const live = (seed: number) => {
    const p = new Pockets(luck(seed)), needs = new Needs(), had: ItemId[] = []; let at = 0, least = 100;
    for (let h = 8; h < 54; h++) {
      const asleep = h % 24 >= 22 || h % 24 < 6; needs.pass(1, asleep); least = Math.min(least, needs.food); if (asleep) continue;
      for (let i = 0; i < 3; i++) { const q = places[at++], bare = !had.some((id) => 'feeds' in ITEMS[id]); for (const s of p.in(q.spot, 0, needs.food < 60 && bare ? 1 : 0, q.goods)) for (let n = 0; n < s.n; n++) had.push(s.id); }
      const eat = () => had.filter((id) => 'feeds' in ITEMS[id] && ITEMS[id].kind === 'food').sort((a, b) => (ITEMS[b] as { feeds: number }).feeds - (ITEMS[a] as { feeds: number }).feeds)[0];
      for (let id = eat(); id && needs.food < 65; id = eat()) { needs.take(item(id)); had.splice(had.indexOf(id), 1); }
    }
    return least;
  };
  it('has enough to eat in the places near where you start', () => {
    const all = Array.from({ length: 400 }, (_, i) => live(77 + i * 7919)).sort((a, b) => a - b), starved = all.filter((v) => v <= 0).length / all.length;
    if (process.env.BALANCE) console.log(`least food over two days: worst ${all[0].toFixed(0)}, one in ten ${all[40].toFixed(0)}, middle ${all[200].toFixed(0)}; ran out: ${(starved * 100).toFixed(1)} %`);
    expect(starved).toBeLessThan(0.05); expect(all[200]).toBeGreaterThan(30);
  });
});
