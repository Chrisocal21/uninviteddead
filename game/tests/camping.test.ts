import { describe, expect, it } from 'vitest';
import { BRANCH, BURNS, CANS_NEED, FIRE_NEEDS, MOST, RING, STICKS, Trips, feed, fireBy, hungry, kindle, left, lit, pay, pit, soFar, sticks, strung, type Fire } from '../src/camp/camping';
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
  it('burns down, takes branches up to a full night, and can be lit again', () => {
    const fires: Fire[] = [], f = kindle(fires, { x: 0, y: 2, z: 0 }, 20); expect(left(f, 20)).toBe(BURNS); expect(lit(f, 25.9)).toBe(true); expect(lit(f, 26)).toBe(false);
    let n = 0; while (hungry(f, 20)) { feed(f, 20); n++; } expect(n).toBe(4); expect(left(f, 20)).toBe(MOST); expect(MOST).toBeGreaterThan(9.5);
    expect(left(f, 90)).toBe(0); feed(f, 90); expect(left(f, 90)).toBe(BRANCH); expect(fireBy(fires, { x: 1, y: 2, z: 0 })).toBe(f); expect(fireBy(fires, { x: 1, y: 6, z: 0 })).toBeNull();
    for (let i = 0; i < 40; i++) kindle(fires, { x: i, y: 0, z: 0 }, 0); expect(fires.length).toBeLessThanOrEqual(20);
  });
});
describe('cans on a string', () => {
  it('go all the way round a bedroll, once, where there is room', () => { const p = sticks(roll()); expect(p).toHaveLength(STICKS); for (const k of p) expect(Math.hypot(k.x, k.z)).toBeCloseTo(RING); expect(strung(roll(), flat)).toBeNull(); expect(strung(roll(true), flat)).toBeTruthy(); expect(strung(roll(), { ...flat, blocked: (x) => x > 1 })).toBeTruthy(); expect(strung(roll(), { ...flat, floorAt: (x) => 2 + x })).toBeTruthy(); });
  it('rattle once for each that walks in, and again when it comes back', () => { const t = new Trips(), a = {}, b = {}, r = [roll(true)], far = { x: 9, z: 0 }, on = { x: 2, z: 0 }; expect(t.step(a, far, r)).toBeNull(); expect(t.step(a, on, r)).toBe(r[0]); expect(t.step(a, on, r)).toBeNull(); expect(t.step(b, on, r)).toBe(r[0]); expect(t.step(a, { x: RING + 0.3, z: 0 }, r)).toBeNull(); expect(t.step(a, on, r)).toBeNull(); t.step(a, far, r); expect(t.step(a, on, r)).toBe(r[0]); expect(t.step({}, on, [roll()])).toBeNull(); });
  it('make a night outdoors a little safer', () => { expect(risk(null, 1, true)).toBeLessThan(risk(null, 1)); expect(risk(null, 3, true)).toBeGreaterThan(risk(null, 1, true)); });
  it('are kept in a save, and old saves have none', () => { const s = restore({ hours: 3, home: { x: 0, z: 0 }, rolls: [{ x: 1, y: 2, z: 3, yaw: 0, cans: true }, { x: 9, y: 2, z: 3, yaw: 0 }], fires: [{ x: 1, y: 2, z: 3, until: 9 }, { x: 1 }] })!; expect(s.rolls.map((r) => !!r.cans)).toEqual([true, false]); expect(s.fires).toEqual([{ x: 1, y: 2, z: 3, until: 9 }]); expect(restore({ hours: 3, home: { x: 0, z: 0 } })!.fires).toEqual([]); });
});
