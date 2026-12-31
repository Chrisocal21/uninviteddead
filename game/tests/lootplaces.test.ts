import { describe, expect, it } from 'vitest';
import { couldHold } from '../src/friend/trips';
import { FED, CROPS, feed, jobAt, left, pass, plant, water, type Bed } from '../src/farm/garden';
import { ITEMS, Pockets, type ItemId } from '../src/loot/loot';
import { PILE, SOLD, browsed, goodsIn, shelfName } from '../src/loot/shops';
import { OPEN, PLOTS } from '../src/world/concrete';
import { insideOf, roomPlaces, type Block } from '../src/world/inside';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), shops = insides.filter((s) => s.plan !== 'house');
/** Everything in one shop, over many games: how often each thing turned up in a game. */
const find = (plan: string, runs = 300) => {
  const s = insides.find((i) => i.plan === plan)!, places = roomPlaces([s]), all: Partial<Record<ItemId, number>> = {}, games: number[] = [];
  for (let r = 0; r < runs; r++) { const p = new Pockets(luck(500 + r * 7919)), got = new Set<ItemId>(); for (const { place } of places) for (const { id } of p.in(place.spot!, 0, 0, goodsIn(s.plan, place))) got.add(id); for (const id of got) all[id] = (all[id] ?? 0) + 1; games.push(got.size); }
  return { of: (id: ItemId) => (all[id] ?? 0) / runs, kinds: games.reduce((a, b) => a + b, 0) / runs, seeds: 0 };
};

describe('what a place sold is what you find in it', () => {
  it('has its own goods in every shop you can go into, and none in a home', () => {
    for (const s of shops) expect(SOLD[s.plan], s.plan).toBeTruthy();
    const home = insides.find((s) => s.plan === 'house')!; for (const b of home.blocks) if (b.spot) expect(goodsIn('house', b)).toBeUndefined();
    for (const g of Object.values(SOLD)) for (const id of Object.keys(g.of)) expect(ITEMS[id as ItemId], id).toBeTruthy();
  });
  it('sends you to the feed store for seeds and to the drugstore for medicine', () => {
    const p = (plan: string, ...ids: ItemId[]) => { const f = find(plan); return ids.reduce((m, id) => Math.max(m, f.of(id)), 0); };
    expect(p('feed', 'fertilizer')).toBeGreaterThan(0.35); expect(p('feed', 'cornSeed', 'carrotSeed')).toBeGreaterThan(0.4); expect(p('drugs', 'bandage')).toBeGreaterThan(0.6); expect(p('hardware', 'nails')).toBeGreaterThan(0.8);
    expect(p('auto', 'parts')).toBeGreaterThan(0.7); expect(p('sports', 'shells')).toBeGreaterThan(0.35); expect(p('shoes', 'boots')).toBeGreaterThan(0.8); expect(p('grocery', 'beans')).toBeGreaterThan(0.6);
    expect(p('drugs', 'cornSeed', 'nails')).toBeLessThan(0.1); expect(p('bank', 'fertilizer')).toBe(0);
  });
  it('is worth the walk: a few different things in nearly every shop', () => { for (const s of shops) if (!['barber', 'bank', 'laundry', 'books'].includes(s.plan)) expect(find(s.plan, 120).kinds, s.plan).toBeGreaterThan(2); });
  it('lets you look through the racks with something for sale on them, by their own name', () => {
    const feedStore = insides.find((s) => s.plan === 'feed')!, racks = feedStore.blocks.filter((b) => b.stock === 'seed'); expect(racks.length).toBeGreaterThan(2);
    for (const b of racks) { expect(b.spot).toBe('shelf'); expect(shelfName(b)).toBe('the seed packets'); expect(Object.keys(goodsIn('feed', b)!.of).every((id) => id.endsWith('Seed'))).toBe(true); }
    const b = (o: Partial<Block>) => o as Block; expect(browsed(b({ fit: 'rack' }))).toBe(false); expect(browsed(b({ fit: 'pallet', stock: 'boxes' }))).toBe(false); expect(browsed(b({ fit: 'clothes' }))).toBe(true); expect(browsed(b({ fit: 'rack', stock: 'seed', spot: 'till' }))).toBe(false);
  });
  it('keeps every place where it was, so what an old save has emptied stays empty', () => {
    for (const s of insides) { const places = roomPlaces([s]).map(({ place: b }) => `${b.spot}:${s.at(b.x0, b.d0).x.toFixed(1)},${s.at(b.x0, b.d0).z.toFixed(1)}`); expect(new Set(places).size, s.plan).toBe(places.length); }
  });
  it('gives handfuls, and never more than a pack can hold in one place by much', () => { for (const [id, [a, b]] of Object.entries(PILE)) { expect(a, id).toBeGreaterThan(0); expect(b, id).toBeGreaterThanOrEqual(a); expect(b, id).toBeLessThanOrEqual(30); } });
  it('lets the companion know where to go', () => {
    const seeds = goodsIn('feed', { spot: 'shelf', stock: 'seed', fit: 'rack' })!, pills = goodsIn('drugs', { spot: 'shelf', stock: 'drug', fit: 'gondola' })!;
    expect(couldHold('seeds', 'shelf', undefined, seeds)).toBe(true); expect(couldHold('medicine', 'shelf', undefined, seeds)).toBe(false); expect(couldHold('medicine', 'shelf', undefined, pills)).toBe(true); expect(couldHold('seeds', 'shelf', [], seeds)).toBe(false);
  });
});

describe('fertilizer', () => {
  const bed = (): Bed => ({ x: 0, z: 0, yaw: 0, seed: 1, wet: 0, crop: null, grown: 0 });
  it('goes in once something is planted and watered, once, and the wait is shorter', () => {
    const b = bed(); expect(feed(b)).toBe(false); plant(b, 'corn'); expect(jobAt(b, true)).toBe('water'); water(b); expect(jobAt(b)).toBe('wait'); expect(jobAt(b, true)).toBe('feed');
    const before = left(b); expect(feed(b)).toBe(true); expect(feed(b)).toBe(false); expect(left(b)).toBeLessThan(before); expect(jobAt(b, true)).toBe('wait'); pass(b, 4); expect(b.grown).toBeCloseTo(4 * FED);
    pass(b, 100); water(b); pass(b, 100); expect(b.grown).toBe(CROPS.corn.ripe);
  });
});
