import { describe, expect, it } from 'vitest';
import { FIRST } from '../src/friend/companion';
import { cross } from '../src/save/cross';
import { oldCars, restore, type Save } from '../src/save/save';
import { GATES } from '../src/world/places';

const old = { v: 1, hours: 30, home: { x: 12, z: -40, yaw: 1 }, pack: [{ id: 'beans', n: 3 }], looked: { 'fridge:1.0,2.0': [] }, doors: { a: true }, beds: [{ wet: 1, crop: 'carrot', grown: 2 }], homes: { '1.0,2.0': [{ id: 'plank', n: 4 }] }, fires: [{ x: 1, y: 2, z: 3, until: 40 }] };
const start = restore({ ...old, friend: { ...FIRST, met: true, order: 'wait' } })!, [east] = GATES.concrete, [west] = GATES.rockport, home = start.home;
/** Kept and read again, as the page does. */
const kept = (s: Save) => restore(JSON.parse(JSON.stringify(s)))!;

describe('going to the next place', () => {
  it('starts old saves in Concrete, with nowhere else been to', () => { const s = restore(old)!; expect(s.place).toBe('concrete'); expect(s.away).toEqual({}); expect(s.at).toBeUndefined(); expect(restore({ ...old, place: 'the moon', away: { mars: {} } })!.away).toEqual({}); });
  it('takes you, your pack, your companion and the truck you are in, and leaves the rest', () => {
    const s = kept(cross({ ...start, hours: 31 }, east, home, { car: 1, mate: true }));
    expect(s.place).toBe('rockport'); expect(s.hours).toBe(31); expect(s.pack).toEqual(start.pack); expect(s.cars).toHaveLength(1); expect(s.cars[0]).toMatchObject({ ...west.arrive, bed: start.cars[1].bed, parts: start.cars[1].parts });
    expect(s.at).toMatchObject({ car: 0, mate: true, x: west.arrive.x }); expect([s.looked, s.doors, s.homes, s.fires, s.beds]).toEqual([{}, {}, {}, [], []]);
    expect(s.friend).toMatchObject({ met: true, order: 'follow', trip: null }); expect(Math.hypot(s.friend.x - s.at!.x, s.friend.z - s.at!.z)).toBeLessThan(6); expect(s.away.concrete!.cars).toHaveLength(2);
  });
  it('gives you Concrete back as you left it, with the hours gone by', () => {
    const there = kept(cross(start, east, home, { car: 0, mate: false })), s = kept(cross({ ...there, hours: 33, looked: { 'x': [] } }, west, there.home, { car: 0, mate: false }));
    expect(s.place).toBe('concrete'); expect(s.home).toEqual(home); expect(s.looked).toEqual(start.looked); expect(s.homes).toEqual(start.homes); expect(s.fires).toEqual(start.fires); expect(s.doors).toEqual(start.doors);
    expect(s.beds[0].grown).toBeCloseTo(5); expect(s.beds[0].wet).toBeLessThan(1); expect(s.cars).toHaveLength(3); expect(s.cars[2]).toMatchObject(east.arrive); expect(s.at!.car).toBe(2); expect(Object.keys(s.away)).toEqual(['rockport']); expect(s.away.rockport!.looked).toEqual({ x: [] });
  });
  it('works on foot, with every truck left behind', () => { const s = kept(cross(start, east, null, null)); expect(s.cars).toEqual([]); expect(s.at!.car).toBeNull(); expect(s.away.concrete!.home).toBeNull(); expect(s.away.concrete!.cars).toEqual(oldCars()); expect(s.home).toMatchObject({ x: west.arrive.x }); expect(kept(cross(s, west, s.home, null)).home).toMatchObject({ x: east.arrive.x }); });
  it('leaves nobody behind: whoever you have not asked along yet is by the road', () => { const s = cross(restore(old)!, east, home, null); expect(s.friend.met).toBe(false); expect(s.friend.order).toBe('wait'); expect(Math.hypot(s.friend.x - s.at!.x, s.friend.z - s.at!.z)).toBeLessThan(25); });
  it('mends a save that says you are in a truck that is not there', () => { const s = kept({ ...cross(start, east, home, { car: 0, mate: true }), cars: [] }); expect(s.at).toMatchObject({ car: null, mate: false }); });
});
