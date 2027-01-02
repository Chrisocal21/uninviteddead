import { describe, expect, it } from 'vitest';
import { big, campAround, ringsOf, glows, putWood, roomOn, stateOf, takeWood, within, woodOn } from '../src/camp/circle';
import { COALS, RING, WOOD } from '../src/camp/numbers';
import { BURNS, CANS_NEED, FIRE_NEEDS, RING as BED_RING, STICKS, Trips, fireBy, kindle, left, lit, pay, pit, soFar, sticks, strung, type Fire } from '../src/camp/camping';
import type { Ground, Roll } from '../src/camp/bedroll';
import { Pack, leaves } from '../src/loot/loot';
import { restore } from '../src/save/save';
import { risk } from '../src/world/ways';

const flat: Ground = { floorAt: () => 2, wet: () => false, blocked: () => false }, me = { x: 0, z: 0, yaw: 0 }, roll = (cans = false): Roll => ({ x: 0, y: 2, z: 0, yaw: 0.4, ...(cans ? { cans } : {}) });
describe('making it', () => {
  it('takes all of what it needs, or nothing', () => { const p = new Pack(); p.add({ id: 'branch', n: 6 }); p.add({ id: 'fiber', n: 1 }); expect(pay(p, FIRE_NEEDS)).toBe(false); expect(p.count('branch')).toBe(6); expect(soFar(p, FIRE_NEEDS)).toBe('6 of 6 branches, 1 of 2 plant fiber'); p.add({ id: 'fiber', n: 2 }); expect(pay(p, FIRE_NEEDS)).toBe(true); expect([p.count('branch'), p.count('fiber')]).toEqual([0, 1]); });
  it('has cans from what you ate and drank, so nobody has to look for them', () => { expect(leaves('beans')).toBe('can'); expect(leaves('soda')).toBe('can'); expect(leaves('jerky')).toBeNull(); expect(CANS_NEED.can).toBe(2); });
});
describe('a campfire', () => {
  it('goes in front of you, on dry, open, level ground, clear of your bedroll and other fires', () => {
    const at = pit(me, [], [], flat) as Fire; expect(at.z).toBeLessThan(-1); expect(at.y).toBe(2);
    for (const g of [{ ...flat, wet: () => true }, { ...flat, blocked: () => true }, { ...flat, floorAt: (x: number) => x }]) expect(typeof pit(me, [], [], g)).toBe('string');
    expect(typeof pit(me, [], [{ ...roll(), z: -1.5 }], flat)).toBe('string'); expect(typeof pit(me, [{ ...at, until: 0 }], [], flat)).toBe('string');
  });
  it('burns down, takes wood while there is room on it, lasts a night on logs, and can be lit again', () => {
    const fires: Fire[] = [], f = kindle(fires, { x: 0, y: 2, z: 0 }, 20); expect(left(f, 20)).toBe(BURNS); expect(lit(f, 25.9)).toBe(true); expect(lit(f, 26)).toBe(false);
    expect(roomOn(f, 20)).toBe(false); expect(roomOn(f, 21.6)).toBe(true); let n = 0; while (roomOn(f, 25)) { putWood(f, 25, 'log'); n++; } expect(n).toBe(WOOD.slots - 1); expect(left(f, 25)).toBeGreaterThan(9.5); expect(woodOn(f, 25).map((w) => w.id)).toEqual(['branch', 'log', 'log', 'log']);
    expect(left(f, 90)).toBe(0); putWood(f, 90, 'branch'); expect(left(f, 90)).toBe(WOOD.burns.branch); expect(woodOn(f, 90)).toHaveLength(1); expect(fireBy(fires, { x: 1, y: 2, z: 0 })).toBe(f); expect(fireBy(fires, { x: 1, y: 6, z: 0 })).toBeNull();
    for (let i = 0; i < 40; i++) kindle(fires, { x: i, y: 0, z: 0 }, 0); expect(fires.length).toBeLessThanOrEqual(20);
  });
});
describe('the circle of your camp', () => {
  const at = { x: 0, y: 0, z: 0 }, lit_ = (x = 0, now = 0) => kindle([], { ...at, x }, now);
  it('is there while the fire burns, smaller while the coals glow, and then it is gone', () => {
    const f = lit_(), end = BURNS; expect(stateOf(f, 1)).toBe('burns'); expect(stateOf(f, end + 1)).toBe('coals'); expect(stateOf(f, end + COALS.lasts)).toBe('out'); expect(ringsOf([f], [], [], 1)[0].r).toBe(RING.open / 2); expect(ringsOf([f], [], [], end + 1)[0].r).toBe(RING.coals / 2); expect(ringsOf([f], [], [], 99)).toEqual([]); expect(RING.coals / 2).toBeLessThan(RING.open / 2); expect(COALS.lasts).toBeGreaterThan(BURNS);
  });
  it('the wood taken out comes back if it has not burned much, and the coals go on', () => {
    const f = lit_(), back = takeWood(f, 1); expect(back).toEqual([{ id: 'branch', n: 3 }]); expect(stateOf(f, 1)).toBe('coals'); expect(glows(f, 1)).toBe(COALS.lasts); expect(takeWood(f, 2)).toEqual([]); f.cold = true; expect(stateOf(f, 2)).toBe('out'); putWood(f, 3, 'log'); expect(stateOf(f, 3.5)).toBe('burns'); expect(f.cold).toBeUndefined();
  });
  it('circles that touch are one camp, through others as well', () => {
    const all = ringsOf([lit_(0), lit_(12), lit_(24), lit_(60)], [], [], 1); expect(campAround({ x: 1, z: 0 }, all)).toHaveLength(3); expect(within({ x: 30, z: 0 }, campAround({ x: 1, z: 0 }, all))).toBe(true); expect(campAround({ x: 45, z: 0 }, all)).toEqual([]); expect(within({ x: 60, z: 0 }, campAround({ x: 0, z: 0 }, all))).toBe(false);
  });
  it('a full fire is a big one, and one that has burned down is not', () => { const f = lit_(); expect(big(f, 0)).toBe(true); expect(big(f, 4)).toBe(false); });
  it('its wood is kept in a save, and a fire of an old save burns on as branches', () => {
    const s = (f: object) => restore({ hours: 3, home: { x: 0, z: 0 }, fires: [{ x: 1, y: 2, z: 3, ...f }] })!.fires[0]; expect(s({ until: 9, wood: ['log', 'rubbish', 'branch'] }).wood).toEqual(['log', 'branch']); expect(s({ until: 2, cold: true }).cold).toBe(true); const old = s({ until: 9 }); expect(old.wood).toBeUndefined(); expect(woodOn(old, 6).map((w) => w.id)).toEqual(['branch', 'branch']);
  });
});
describe('cans on a string', () => {
  it('go all the way round a bedroll, once, where there is room', () => { const p = sticks(roll()); expect(p).toHaveLength(STICKS); for (const k of p) expect(Math.hypot(k.x, k.z)).toBeCloseTo(BED_RING); expect(strung(roll(), flat)).toBeNull(); expect(strung(roll(true), flat)).toBeTruthy(); expect(strung(roll(), { ...flat, blocked: (x) => x > 1 })).toBeTruthy(); expect(strung(roll(), { ...flat, floorAt: (x) => 2 + x })).toBeTruthy(); });
  it('rattle once for each that walks in, and again when it comes back', () => { const t = new Trips(), a = {}, b = {}, r = [roll(true)], far = { x: 9, z: 0 }, on = { x: 2, z: 0 }; expect(t.step(a, far, r)).toBeNull(); expect(t.step(a, on, r)).toBe(r[0]); expect(t.step(a, on, r)).toBeNull(); expect(t.step(b, on, r)).toBe(r[0]); expect(t.step(a, { x: BED_RING + 0.3, z: 0 }, r)).toBeNull(); expect(t.step(a, on, r)).toBeNull(); t.step(a, far, r); expect(t.step(a, on, r)).toBe(r[0]); expect(t.step({}, on, [roll()])).toBeNull(); });
  it('make a night outdoors a little safer', () => { expect(risk(null, 1, true)).toBeLessThan(risk(null, 1)); expect(risk(null, 3, true)).toBeGreaterThan(risk(null, 1, true)); });
  it('are kept in a save, and old saves have none', () => { const s = restore({ hours: 3, home: { x: 0, z: 0 }, rolls: [{ x: 1, y: 2, z: 3, yaw: 0, cans: true }, { x: 9, y: 2, z: 3, yaw: 0 }], fires: [{ x: 1, y: 2, z: 3, until: 9 }, { x: 1 }] })!; expect(s.rolls.map((r) => !!r.cans)).toEqual([true, false]); expect(s.fires).toEqual([{ x: 1, y: 2, z: 3, until: 9 }]); expect(restore({ hours: 3, home: { x: 0, z: 0 } })!.fires).toEqual([]); });
});
