import { LEVELS } from '../src/life/level';
import { describe, expect, it } from 'vitest';
import { Arms } from '../src/gun/rules';
import { USES, Use } from '../src/player/use';
import { WHO } from '../src/zombie/horde';
import { GEAR_IN, SPICE_IN, DRY, ofWorth, ITEMS, KEPT, LIVES, ON_THEM, PLACES, Pack, Pockets, SPOTS, type Kind, type Life, type Spot, type Stack } from '../src/loot/loot';

const luck = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
describe('what the dead have on them', () => {
  const p = new Pockets(luck(7)), N = 20000, usual = (all: Stack[]) => all.filter((s) => ITEMS[s.id].kind !== 'mod') /* weapon parts come on top: `gunparts.test.ts` */, found: string[] = [], kinds: Partial<Record<Kind, number>> = {}; let bare = 0, own = 0, most = 0, many = 0;
  for (let i = 0; i < N; i++) { const life = p.life(), got = usual(p.of(life)); if (!got.some((s) => s.id === 'cloth')) bare++; if (got.some((s) => s.id in ON_THEM[life])) own++; most = Math.max(most, got.length); if (got.length > 2) many++; for (const s of got) { found.push(s.id); kinds[ITEMS[s.id].kind] = (kinds[ITEMS[s.id].kind] ?? 0) + 1; } }
  it('is cloth on every one of them, one useful thing that fits who they were, and now and then more', () => { expect(bare).toBe(0); expect(own).toBe(N); expect(most).toBeLessThanOrEqual(4); expect(many / N).toBeGreaterThan(0.2); expect(many / N).toBeLessThan(0.36); });
  it('is less where there is less to find, but there is always cloth', () => { const q = Object.assign(new Pockets(luck(5)), { plenty: 0.7 }); let own_ = 0; for (let i = 0; i < 5000; i++) { const life = q.life(), got = q.of(life); expect(got.some((s) => s.id === 'cloth')).toBe(true); if (got.some((s) => s.id in ON_THEM[life])) own_++; } expect(own_ / 5000).toBeGreaterThan(0.66); expect(own_ / 5000).toBeLessThan(0.82); });
  it('goes by how they look: the painted face came from a party, and only she could be the nurse', () => { const q = new Pockets(luck(8)); for (let i = 0; i < 300; i++) { expect(q.life(WHO.walker3)).toBe('partygoer'); expect(['nurse', 'partygoer']).not.toContain(q.life(WHO.walker)); expect(['nurse', 'partygoer']).not.toContain(q.life(WHO.walker2)); expect(Object.keys(WHO.walker4)).toContain(q.life(WHO.walker4)); } });
  it('is a weapon only rarely', () => { expect(kinds.handgun! / N).toBeLessThan(0.012); expect(kinds.melee! / N).toBeLessThan(0.035); expect(kinds.handgun).toBeGreaterThan(0); });
  it('hardly repeats itself', () => { let same = 0; const all = found.filter((i) => i !== 'cloth'); for (let i = 1; i < all.length; i++) if (all[i] === all[i - 1]) same++; expect(same / all.length).toBeLessThan(0.06); expect(new Set(found).size).toBe(Object.values(ITEMS).filter((i) => i !== ITEMS.fireaxe && i !== ITEMS.stoneaxe && i !== ITEMS.pickaxe && i !== ITEMS.nettleSeed && i !== ITEMS.yarrowSeed && i !== ITEMS.yarrowWrap && !['crop', 'meat', 'makings', 'gear', 'part', 'mod', 'gun'].includes(i.kind)).length); });
  it('depends on who they were', () => {
    const share = (l: Life, k: Kind) => { const q = new Pockets(luck(3)); let n = 0; for (let i = 0; i < 6000; i++) n += q.of(l).filter((s) => ITEMS[s.id].kind === k).length; return n; };
    expect(share('nurse', 'medic')).toBeGreaterThan(3 * share('neighbor', 'medic')); expect(share('hunter', 'ammo')).toBeGreaterThan(2 * share('worker', 'ammo')); expect(Object.keys(LIVES)).toHaveLength(6);
  });
});
describe('the pack', () => {
  it('stacks, fills up, and says what did not fit', () => { const k = new Pack(); expect(k.add({ id: 'rounds', n: 70 })).toBe(0); expect(k.stacks).toHaveLength(2); for (let i = 0; i < PLACES - 2; i++) expect(k.add({ id: 'bat', n: 1 })).toBe(0); expect(k.add({ id: 'bat', n: 1 })).toBe(1); expect(k.add({ id: 'rounds', n: 5 })).toBe(0); });
  it('picks the right remedy', () => { const k = new Pack(); expect(k.remedy(50)).toBeNull(); for (const id of ['pills', 'kit', 'bandage'] as const) k.add({ id, n: 1 }); expect(k.remedy(15)).toBe('pills'); expect(k.remedy(30)).toBe('bandage'); expect(k.remedy(95)).toBe('kit'); k.take('kit'); expect(k.remedy(95)).toBe('bandage'); });
  it('feeds the guns, and never makes rounds up', () => {
    const k = new Pack(), a = new Arms(k.spare()); k.add({ id: 'rounds', n: 70 }); expect([k.spare().pistol, k.spare().shotgun]).toEqual([70, 0]);
    for (let i = 0; i < 9; i++) { a.update(1, { fire: true }); } a.update(1, { reload: true }); a.update(3, {});
    expect(a.ammo.pistol).toBe(12); expect(k.count('rounds')).toBe(61); expect(k.stacks.map((s) => s.n)).toEqual([60, 1]);
    for (let i = 0; i < 200; i++) a.update(3, { fire: true }); expect([a.ammo.pistol, k.count('rounds'), a.shots]).toEqual([0, 0, 82]); expect(k.stacks).toHaveLength(0);
    a.update(1, { pick: 'shotgun' }); a.update(1, { fire: true }); a.update(1, { reload: true }); expect(a.reloading).toBeNull();
  });
  it('knows when you are short', () => { const k = new Pack(); expect(k.short()).toBe(1); k.add({ id: 'rounds', n: 20 }); expect(k.short()).toBeCloseTo(0.5); k.add({ id: 'shells', n: 10 }); expect(k.short()).toBe(0); });
});
describe('running short', () => {
  it('makes a kitchen kinder when you are hungry, and says nothing about a medicine cabinet', () => {
    const fed = (spot: Spot, empty: number) => { const p = new Pockets(luck(5)); let n = 0; for (let i = 0; i < 4000; i++) if (p.in(spot, 0, empty).some((s) => ITEMS[s.id].kind === 'food')) n++; return n / 4000; };
    for (const s of ['cupboard', 'fridge'] as const) { expect(fed(s, 1)).toBeGreaterThan(fed(s, 0) * 1.3); expect(fed(s, 1)).toBeLessThan(0.85); }
    expect(fed('medicine', 1)).toBe(0);
  });
  it('makes rounds likelier, but still far from sure', () => { const with_ = (short: number) => { const p = new Pockets(luck(11)); let n = 0; for (let i = 0; i < 8000; i++) if (p.of(p.life(), short).some((s) => ITEMS[s.id].kind === 'ammo')) n++; return n / 8000; }; expect(with_(1)).toBeGreaterThan(with_(0) * 1.6); expect(with_(1)).toBeLessThan(0.25); });
});
describe('things done with your hands', () => {
  it('takes longer to cut up an animal than to search one, and stops half way if you do something else', () => {
    const u = new Use(); expect(USES.cut).toBeGreaterThan(USES.search); expect(u.start('cut')).toBe(true); expect(u.update(USES.cut / 2)).toBeNull(); u.stop(); expect(u.update(9)).toBeNull(); expect(u.start('cut')).toBe(true); expect(u.update(USES.cut)).toBe('cut'); expect(u.now).toBeNull();
  });
  it('finish once, one at a time, and can be broken off', () => {
    const u = new Use(); expect(u.start('search')).toBe(true); expect(u.start('pills')).toBe(false); expect(u.update(0.5)).toBeNull(); expect(u.now!.k).toBeCloseTo(0.5 / USES.search); expect(u.update(0.5)).toBe('search'); expect(u.now).toBeNull(); expect(u.update(5)).toBeNull();
    u.start('bandage'); u.stop(); expect(u.update(9)).toBeNull();
  });
});
describe('what is left in the buildings', () => {
  it('is something of worth about half the time or less, and always something that belongs there', () => {
    for (const spot of Object.keys(SPOTS) as Spot[]) { if (KEPT[spot]) continue; /* always the same: `station.test.ts` */ const p = new Pockets(luck(11)); let some = 0; for (let i = 0; i < 4000; i++) { const all = p.in(spot, 1), gun = all.findIndex((s) => s.id === 'pump'), got = all.slice(0, gun < 0 ? undefined : gun).filter((s) => ITEMS[s.id].kind !== 'mod' && !Object.hasOwn({ ...GEAR_IN[spot]?.of, ...SPICE_IN[spot]?.of }, s.id)) /* a gun and its shells come last, on top: `pump.test.ts` */; if (got.length === 1 && !ofWorth(got)) continue; if (got.length) some++; for (const g of got) expect(Object.keys(SPOTS[spot].only)).toContain(ITEMS[g.id].kind); } expect(some / 4000, spot).toBeGreaterThan(0.2); expect(some / 4000).toBeLessThan(spot === 'chest' ? 0.8 : 0.55); /* only six chests, and a walk to each */ }
  });
  it('is hardly ever drawer after drawer of nothing, not even on Hard, and still less there of what you need', () => {
    const house: Spot[] = ['fridge', 'cupboard', 'cupboard', 'dresser', 'dresser', 'medicine', 'desk', 'shelf', 'trunk', 'glovebox'];
    const search = (finds: number) => { const p = Object.assign(new Pockets(luck(77)), { plenty: finds }); let empty = 0, all = 0, worst = 0, need = 0; for (let g = 0; g < 2000; g++) { let dry = 0, none = 0; for (const s of house) { let got = p.in(s); if (!ofWorth(got) && dry >= DRY) got = p.sure(s); all++; none = got.length ? 0 : none + 1; worst = Math.max(worst, none); if (!got.length) empty++; dry = ofWorth(got) ? 0 : dry + 1; for (const q of got) if (['food', 'water', 'medic', 'ammo'].includes(ITEMS[q.id].kind)) need += q.n; } } return { empty: empty / all, worst, need: need / 2000 }; };
    const normal = search(LEVELS.normal.finds), hard = search(LEVELS.hard.finds);
    expect(hard.empty).toBeLessThan(0.36); expect(normal.empty).toBeLessThan(0.31); expect(hard.worst).toBeLessThanOrEqual(DRY); expect(hard.need).toBeLessThan(0.93 * normal.need);
  });
});
