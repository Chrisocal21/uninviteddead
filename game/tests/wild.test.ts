import { describe, expect, it } from 'vitest';
import { baitsOf } from '../src/camp/bait';
import { booksIn } from '../src/camp/counters';
import { BOOKS, BOOK_IDS, RECIPES, RECIPE_IDS, bookKey, gather, knownAtFirst, learned, type RecipeId } from '../src/camp/recipes';
import { HOSTS, WILD, WILD_IDS, cattails, growsBy, on, reach, wildKey, type Growing, type Host } from '../src/camp/wild';
import { FIT, SHAPES, fitter, restsFit, runsFit, shapeOf } from '../src/life/fit';
import { HEAVES, Needs } from '../src/life/needs';
import { ITEMS, ITEM_IDS, Pack, item, type Stack } from '../src/loot/loot';
import { COLD, age, keepsText, named, soon } from '../src/loot/spoil';
import { CONCRETE, OPEN, PLOTS } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';

const flat = () => 2, spots = Array.from({ length: 4000 }, (_, i) => ({ x: (i % 80) * 7.3 - 290, z: Math.floor(i / 80) * 7.7 - 190 }));
const host = (kind: string, p: { x: number; z: number }): Host => ({ ...p, y: 2, kind, high: kind === 'stump' ? 1 : kind === 'log' ? 0.6 : 18, r: 0.3 });

describe('wild food', () => {
  it('grows where it really does: berries on stumps and logs, mushrooms on dead wood, nettles under alders, the bad ones in the shade', () => {
    const at = (kind: string) => new Set(spots.map((p) => on(kind, p)).filter(Boolean));
    expect(at('stump')).toEqual(new Set(['huckle'])); expect(at('log')).toEqual(new Set(['huckle', 'oyster'])); expect(at('snag')).toEqual(new Set(['oyster'])); expect(at('alder')).toEqual(new Set(['nettle'])); expect(at('spruce')).toEqual(new Set(['baneberry'])); expect(at('pine').size).toBe(0);
  });
  it('is always in the same place, near what it grows on, and not on every one', () => {
    for (const kind of HOSTS) { const got = spots.map((p) => growsBy(host(kind, p), flat)); expect(got).toEqual(spots.map((p) => growsBy(host(kind, p), flat))); const some = got.filter((g): g is Growing => !!g); expect(some.length).toBeGreaterThan(60); expect(some.length).toBeLessThan(spots.length * 0.55);
      for (const [i, g] of got.entries()) if (g) { expect(Math.hypot(g.x - spots[i].x, g.z - spots[i].z)).toBeLessThan(1.6); expect(g.y - 2).toBeLessThan(1.4); expect(g.y - 2).toBeGreaterThanOrEqual(0); } }
  });
  it('has cattails only in still, shallow water', () => {
    const here = (d: number, calm: number) => cattails({ x: 10, z: 20 }, 34, () => d, () => calm, flat); expect(here(0.25, 1).length).toBeGreaterThan(20); expect(here(0.25, 0.1)).toEqual([]); expect(here(0, 1)).toEqual([]); expect(here(1.2, 1)).toEqual([]);
    const some = here(0.25, 1), moved = cattails({ x: 16, z: 20 }, 34, () => 0.25, () => 1, flat), keys = new Set(moved.map(wildKey)); expect(some.filter((g) => Math.hypot(g.x - 16, g.z - 20) < 34).every((g) => keys.has(wildKey(g)))).toBe(true);
  });
  it('can be reached from in front of it and not with your back to it', () => { const g: Growing = { what: 'huckle', x: 0, y: 2.8, z: -1.2, yaw: 0, size: 1 }, you = { x: 0, y: 2, z: 0, yaw: 0 }; expect(reach([g], you)).toBe(g); expect(reach([g], { ...you, yaw: Math.PI })).toBeNull(); expect(reach([g], { ...you, z: 2 })).toBeNull(); });
  it('is a real thing in your pack, and every kind goes bad but keeps for a day at least', () => { for (const w of WILD_IDS) { const { id, n, back } = WILD[w]; expect(ITEMS[id]).toBeDefined(); expect(n).toBeGreaterThan(0); expect(back).toBeGreaterThanOrEqual(24); expect(item(id).keeps).toBeGreaterThanOrEqual(24); } expect(item('baneberry').ills).toBeGreaterThan(0); expect(ITEM_IDS.filter((i) => item(i).ills)).toEqual(['baneberry']); });
});

describe('food that goes bad', () => {
  it('starts when you get it, warns you before, and is gone after its time', () => {
    const p: Stack[] = [{ id: 'huckle', n: 3 }, { id: 'beans', n: 2 }]; expect(age(p, 100)).toEqual([]); expect(p[0].by).toBe(148); expect(p[1].by).toBeUndefined(); expect(soon(p, 120)).toEqual([]); expect(soon(p, 142).map((s) => s.id)).toEqual(['huckle']);
    expect(age(p, 148).map((s) => s.id)).toEqual(['huckle']); expect(p.map((s) => s.id)).toEqual(['beans']); expect(named([{ id: 'raw', n: 1 }, { id: 'huckle', n: 1 }])).toBe('raw meat and red huckleberries');
  });
  it('keeps four times as long in the cold', () => { const run = (cold: boolean) => { const p: Stack[] = [{ id: 'raw', n: 1 }]; let h = 0; age(p, 0, 0, cold); while (p.length && h < 999) { h++; age(p, h, 1, cold); } return h; }; expect(run(false)).toBe(48); expect(run(true)).toBeGreaterThanOrEqual(48 * COLD - 1); expect(run(true)).toBeLessThanOrEqual(48 * COLD + 4); expect(keepsText('raw')).toBe('Keeps 2 days, and 4 times as long in a fridge with power'); expect(keepsText('beans')).toBe(''); });
  it('stays as old as it is when it goes into a pack, and two lots of it meet in the middle', () => { const p = new Pack(); p.add({ id: 'huckle', n: 2, by: 100 }); p.add({ id: 'huckle', n: 2, by: 140 }); expect(p.stacks).toEqual([{ id: 'huckle', n: 4, by: 120 }]); p.add({ id: 'beans', n: 1 }); expect(p.stacks[1]).toEqual({ id: 'beans', n: 1 }); });
});

describe('recipe books', () => {
  it('teach real dishes you do not know at first, each dish in one book only', () => { const all = BOOK_IDS.flatMap((b) => [...BOOKS[b].teaches]), first = knownAtFirst(); expect(new Set(all).size).toBe(all.length); for (const r of all) { expect(RECIPES[r]).toBeDefined(); expect(first).not.toContain(r); } expect([...first, ...all].sort()).toEqual([...RECIPE_IDS].sort()); });
  it('lie on a counter in Concrete, in reach, one for each', () => {
    const rooms = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), books = booksIn(rooms); expect(CONCRETE).toBeDefined(); expect(books.map((b) => b.id).sort()).toEqual([...BOOK_IDS].sort());
    for (const b of books) { const s = rooms.find((q) => q.plan === b.id)!, p = s.into(b.x, b.z); expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(s.W); expect(p.d).toBeGreaterThan(0); expect(p.d).toBeLessThan(s.D); expect(b.y - s.floor).toBeGreaterThan(0.6); expect(b.y - s.floor).toBeLessThan(1.3); expect(bookKey(b.id)).toBe(`cookbook:${b.id}`); }
  });
  it('say what is new in them, and that you know it all the second time', () => { const known = new Set<RecipeId>(['chili']); expect(learned('diner', known).fresh).toEqual(['hash', 'venison']); expect(learned('diner', known).say).toContain('You learn: meat and potato hash and venison with huckleberries'); expect(learned('diner', new Set(BOOKS.diner.teaches)).fresh).toEqual([]); });
  it('the new dishes can be cooked with what grows here, and wild greens go into any stew', () => { const p = new Pack(); for (const [id, n] of [['nettle', 2], ['potato', 1], ['river', 1], ['oyster', 2], ['onion', 2], ['cattail', 2], ['raw', 1], ['huckle', 2], ['fish', 1], ['plank', 1]] as const) p.add({ id, n }); for (const r of ['nettleSoup', 'skillet', 'cattailCakes', 'venison', 'plankFish'] as const) expect(gather(r, p).short, r).toEqual({}); expect(gather('stew', p).use.map((u) => u.id)).toContain('nettle'); });
});

describe('being sick, and being fit', () => {
  it('takes food, water and strength out of you, but never the last breath', () => { const n = new Needs(); n.food = 60; n.water = 60; n.energy = 100; n.heave(); expect([n.food, n.water, n.energy]).toEqual([60 - HEAVES.food, 60 - HEAVES.water, 100 - HEAVES.energy]); expect(n.fit).toBeLessThan(FIT); n.energy = 10; n.heave(); expect(n.energy).toBeGreaterThan(0); expect(n.winded).toBe(false); });
  it('changes nothing in the middle, and helps or costs a third at the ends', () => { expect(runsFit(FIT)).toBeCloseTo(1); expect(restsFit(FIT)).toBeCloseTo(1); expect(runsFit(100)).toBeCloseTo(0.65); expect(runsFit(0)).toBeCloseTo(1.35); expect(restsFit(100)).toBeGreaterThan(1.2); });
  it('takes days of good living to get fit, and going hungry or being sick wears you out', () => {
    const live = (days: number, l: Partial<Parameters<typeof fitter>[1]>) => { let f: number = FIT; for (let h = 0; h < days * 24; h++) f = fitter(f, { hours: 1, food: 70, water: 70, sick: false, ran: 0, asleep: h % 24 < 8, ...(h % 24 < 8 ? { ran: 0 } : {}), ...l, ...(h % 24 < 8 ? { ran: 0 } : {}) }); return f; };
    expect(live(1, { ran: 15 })).toBeLessThan(62); expect(shapeOf(live(6, { ran: 15 }))).toBeGreaterThan(shapeOf(FIT)); expect(live(30, { ran: 25 })).toBeLessThanOrEqual(100); expect(live(3, { food: 0 })).toBeLessThan(12); expect(live(1, { sick: true })).toBeLessThan(35); expect(live(2, { food: 30 })).toBeCloseTo(FIT, 0); expect(SHAPES[shapeOf(FIT)]).toBe('Holding up');
  });
  it('old and odd saves have no bait', () => { expect(baitsOf(undefined)).toEqual([]); expect(baitsOf([{ x: 1, y: 2, z: 3, left: 9 }, null, { x: 'a' }, { x: 1, y: 2, z: 3, left: 0 }])).toEqual([{ x: 1, y: 2, z: 3, left: 3 }]); });
});
