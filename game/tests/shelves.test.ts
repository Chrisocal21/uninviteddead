import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../src/land/util/rng';
import { DRY, Pockets, ofWorth, type Stack } from '../src/loot/loot';
import { isOpen, onShelves, type Shelf } from '../src/loot/shelves';
import { browsed, goodsIn } from '../src/loot/shops';
import { restore } from '../src/save/save';
import { AREA } from '../src/world/concrete';
import { showsAll } from '../src/world/fittings';
import { insideOf } from '../src/world/inside';
import { Kit, hide, unhide } from '../src/world/kit';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { look } from '../src/build/skins';

/** Every building you can walk into, with its open shelves in the order they stand. */
const shops = [AREA, ROCKPORT].flatMap((a) => a.open.map((o) => { const s = insideOf(a.plots[o.plot], o.plan, () => 0); return { s, all: s.blocks.filter((b) => b.spot && showsAll(s, b)) }; })).filter((q) => q.all.length);
const shelves = (q: (typeof shops)[number], n: number | string): Shelf[] => q.all.map((b, i) => ({ key: `${b.spot}:${n}.${i}`, spot: b.spot!, goods: goodsIn(q.s.plan, b) }));
const share = (all: Stack[][], is: (s: Stack[]) => boolean) => all.filter(is).length / all.length;

describe('what is on an open shelf', () => {
  it('has the odds of a shelf you search', () => {
    for (const plenty of [1, 0.6]) {
      const was = Object.assign(new Pockets(mulberry32(5)), { plenty }), all = shops.flatMap((q) => q.all.map((b) => ({ spot: b.spot!, goods: goodsIn(q.s.plan, b) }))), now: Stack[][] = [], then: Stack[][] = [];
      for (let n = 0; n < 150; n++) all.forEach((one, i) => { now.push([...onShelves([{ ...one, key: `${n}/${i}` }], plenty, 7).values()][0]); then.push(was.in(one.spot, 0, 0, one.goods)); });
      expect(now.length).toBeGreaterThan(5000); expect(Math.abs(share(now, (s) => s.length > 0) - share(then, (s) => s.length > 0))).toBeLessThan(0.02); expect(Math.abs(share(now, ofWorth) - share(then, ofWorth))).toBeLessThan(0.02);
    }
  });
  it('gives as much in a whole building as going through all of it did', () => {
    const was = new Pockets(mulberry32(9)), now: Stack[][] = [], then: Stack[][] = [];
    for (let n = 0; n < 150; n++) for (const q of shops) {
      now.push(...onShelves(shelves(q, n), 1, n).values()); let dry = 0;
      for (const { spot, goods } of shelves(q, n)) { let got = was.in(spot, 0, 0, goods); if (!ofWorth(got) && dry >= DRY) got = was.sure(spot, 0, 0, goods); dry = ofWorth(got) ? 0 : dry + 1; then.push(got); }
    }
    expect(Math.abs(share(now, (s) => s.length > 0) - share(then, (s) => s.length > 0))).toBeLessThan(0.02); expect(Math.abs(share(now, ofWorth) - share(then, ofWorth))).toBeLessThan(0.02);
    const bare = share(now, (s) => !s.length); expect(bare).toBeGreaterThan(0.08); expect(bare).toBeLessThan(0.4);
  });
  it('never leaves more than two bare ones in a row', () => {
    for (let n = 0; n < 60; n++) for (const q of shops) { let dry = 0; for (const s of onShelves(shelves(q, n), 0.6, 3).values()) { dry = s.length ? 0 : dry + 1; expect(dry).toBeLessThanOrEqual(DRY); } }
  });
  it('is the same for both players and every time you come back, and another one in another game', () => {
    const all = shops.flatMap((q, i) => shelves(q, i)), one = [...onShelves(all, 1, 'a')]; expect([...onShelves(all, 1, 'a')]).toEqual(one); expect([...onShelves(all, 1, 'b')]).not.toEqual(one);
  });
});

describe('open shelves and closed ones', () => {
  it('knows them apart', () => {
    for (const f of ['gondola', 'rack', 'clothes', 'racks', 'spinner', 'cooler', 'tiers', 'case'] as const) expect(isOpen(f)).toBe(true);
    for (const f of ['panelled', 'bar', 'drawers', 'boxwall', 'pegs', 'freezer', 'steelbench', 'washers'] as const) expect(isOpen(f)).toBe(false); expect(isOpen(null)).toBe(false);
  });
  it('counts every shelf in the shops that has goods to look through', () => {
    for (const a of [AREA, ROCKPORT]) for (const o of a.open) { const s = insideOf(a.plots[o.plot], o.plan, () => 0); for (const b of s.blocks) if (browsed(b) || (b.spot === 'shelf' && b.what !== 'crate' && b.thing !== 'shelves_bins')) expect([o.plan, b.what, b.thing, showsAll(s, b)]).toEqual([o.plan, b.what, b.thing, true]); }
  });
});

describe('goods on a drawing', () => {
  it('go and come back, and nothing else with them', () => {
    const k = new Kit(), l = look('plain'), box = (x: number) => k.box(x, 0, 0, 1, 1, 1, l); box(0); k.ware('goods', () => box(2)).ware('goods', () => box(4)); box(6); k.ware('rest', () => box(8));
    expect(k.wares.map((w) => w.as)).toEqual(['goods', 'rest']); const g = k.geometry(), was = [...g.index!.array], { from, to } = k.wares[0], kept = hide(g, from, to), now = [...g.index!.array];
    expect(new Set(now.slice(from, to)).size).toBe(1); expect([...now.slice(0, from), ...now.slice(to)]).toEqual([...was.slice(0, from), ...was.slice(to)]); unhide(g, from, kept); expect([...g.index!.array]).toEqual(was);
  });
});

describe('the number of a playthrough', () => {
  const old = { hours: 30, home: { x: 1, z: 2 } };
  it('stays with the save, and an old save does without', () => { expect(restore({ ...old, stocked: 4000000001 })!.stocked).toBe(4000000001); expect(restore(old)!.stocked).toBeUndefined(); expect(restore({ ...old, stocked: 'x' })!.stocked).toBeUndefined(); });
});

describe('a long row of shelves', () => {
  const long = (b: { x0: number; x1: number; d0: number; d1: number }) => Math.max(b.x1 - b.x0, b.d1 - b.d0), rows = ['gondola', 'rack', 'racks', 'cooler', 'tiers', 'backbar'];
  it('is looked through a section at a time, so one search never empties an aisle', () => {
    for (const { all } of shops) for (const b of all) if (b.fit && rows.includes(b.fit)) expect(long(b)).toBeLessThan(3.8);
  });
  it('stands without a gap, every section with a name of its own', () => {
    const shop = shops.find((q) => q.s.plan === 'grocery')!, pets = shop.all.filter((b) => b.stock === 'pets').sort((a, b) => a.d0 - b.d0); expect(pets.length).toBeGreaterThan(2);
    for (let i = 1; i < pets.length; i++) expect(pets[i].d0).toBe(pets[i - 1].d1); expect(new Set(pets.map((b) => `${b.x0},${b.d0}`)).size).toBe(pets.length);
  });
  it('shares out what the whole row had', () => {
    const row = { fit: 'rack', stock: 'hardware', spot: 'shelf' } as const, sum = (n?: number) => { let all = 0; const p = new Pockets(mulberry32(3)); for (let i = 0; i < 6000; i++) for (const s of p.in('shelf', 0, 0, goodsIn('hardware', { ...row, parts: n }))) if (s.id === 'nails') all += s.n; return all * (n ?? 1); };
    expect(sum(4) / sum()).toBeGreaterThan(0.4); expect(sum(4) / sum()).toBeLessThan(1.3);
  });
});
