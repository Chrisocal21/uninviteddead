import { describe, expect, it } from 'vitest';
import { furn, solidOf, thingOf } from '../src/build/furnish';
import { onRoll, type Roll } from '../src/camp/bedroll';
import { REST, TENT } from '../src/camp/numbers';
import { WAKES, bagsIn, freeIn, redLeft, sidesOf, sleepsOn, sleptAt, tentBy, type Wake } from '../src/camp/tent';
import { itemOf, liftedOf } from '../src/camp/whole';
import { KIT } from '../src/friend/companion';
import { sdPolygon } from '../src/land/valley/geom';
import { Pack } from '../src/loot/loot';
import { found, nameOf, restOf } from '../src/world/placed';
import { restore } from '../src/save/save';

const tent = thingOf('tent', { x: 4, y: 1, z: -3, yaw: 0.7 });
describe('the tent for two', () => {
  it('takes the tarps of both of you, and the rest lies in the woods', () => { expect(furn('tent').cost).toEqual(TENT); const both = new Pack(20); for (const s of [...KIT, ...KIT]) both.add({ ...s }); expect(both.count('tarp')).toBe(TENT.tarp); expect(both.count('sleepbag')).toBe(2); });
  it('has room for two sleeping bags side by side, inside of its canvas', () => {
    const [a, b] = bagsIn(tent); expect(Math.hypot(a!.x - b!.x, a!.z - b!.z)).toBeGreaterThan(0.85); const q = furn('tent'), c = Math.cos(-tent.yaw), s = Math.sin(-tent.yaw);
    for (const r of [a!, b!]) for (const u of [-0.95, 0.95]) for (const v of [-0.4, 0.4]) { const w = onRoll(r, u, v), x = w.x - tent.x, z = w.z - tent.z, X = x * c + z * s, Z = -x * s + z * c; expect(Math.abs(X)).toBeLessThan(q.x1); expect(Math.abs(Z)).toBeLessThan(q.z1); }
    expect(freeIn(tent, [a!])).toEqual([b]); expect(freeIn(tent, [a!, b!])).toEqual([]);
  });
  it('lets you in, and only its sides stop you', () => { expect(solidOf(tent)).toBeNull(); const sides = sidesOf(tent); for (const p of sides) expect(Math.abs(sdPolygon(tent, p.points))).toBeGreaterThan(0.8); expect(tentBy([tent], { ...tent, y: 1.2 })).toBe(tent); expect(tentBy([tent], { x: 9, y: 1, z: -3 })).toBeNull(); });
});
describe('how well you sleep', () => {
  const at = { x: 0, y: 0, z: 0 }, roll = (bag?: true): Roll => ({ ...at, yaw: 0, ...(bag ? { bag } : {}) });
  it('best in a bed, then in your own bag, then on a makeshift one, and worst on the ground', () => {
    expect([sleepsOn([], at, true), sleepsOn([roll(true)], at, false), sleepsOn([roll()], at, false), sleepsOn([], at, false)]).toEqual(['bed', 'bag', 'roll', 'ground']); expect(sleepsOn([], at, false, true)).toBe('roll');
    expect([REST.bed, REST.bag, REST.roll, REST.ground]).toEqual([1, 0.75, 0.5, 0.25]); expect(redLeft('bed')).toBe(0); expect(redLeft('ground')).toBe(0.75);
  });
  it('the sleeping bag comes back as a sleeping bag, also for the other player and out of a save', () => {
    expect(itemOf({ is: 'roll', p: roll(true) })).toBe('sleepbag'); expect(liftedOf({ is: 'roll', p: roll() })[0]!.id).toBe('bedroll');
    for (const r of [roll(), roll(true), { ...roll(true), cans: true }]) { const [key, row] = [...restOf({ things: [], boxes: [], rolls: [r], fires: [], beds: [], gen: null })][0]!; expect(key).toBe(nameOf.roll(r)); const f = found(key, row); expect(f?.is === 'roll' && [!!f.r.bag, !!f.r.cans]).toEqual([!!r.bag, !!(r as Roll).cans]); }
    const s = restore({ v: 1, hours: 30, home: { x: 0, z: 0, yaw: 0 }, rolls: [roll(true)], wakes: [{ x: 1, y: 2, z: 3, yaw: 0, on: 'bag' }, { x: 1, y: 2, z: 3, on: 'moon' }, { x: 'a' }] })!; expect(s.rolls[0]!.bag).toBe(true); expect(s.wakes).toEqual([{ x: 1, y: 2, z: 3, yaw: 0, on: 'bag' }]);
  });
});
it('remembers the beds you slept in, the last one first, and each only once', () => {
  const bed = (x: number): Wake => ({ x, y: 0, z: 0, yaw: 0, on: 'bed' }); let all: Wake[] = []; for (const x of [0, 50, 1, 100]) all = sleptAt(all, bed(x)); expect(all.map((w) => w.x)).toEqual([100, 1, 50]); for (let i = 0; i < 30; i++) all = sleptAt(all, bed(i * 10)); expect(all).toHaveLength(WAKES);
});
