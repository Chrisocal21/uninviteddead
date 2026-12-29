import { describe, expect, it } from 'vitest';
import { WANTS, WANT_IDS, couldHold, fits, turnedUp, LEAST, cutShort, dangers, extra, giveOver, goBy, pickPlaces, plan, sum, tripOf } from '../src/friend/trips';
import { Pack, SPOTS } from '../src/loot/loot';
import { FIRST, keptOf } from '../src/friend/companion';
import { CLUTTER } from '../src/world/concrete';
import { carPlaces, carSpots } from '../src/world/clutter';
import { chestBy, chestPlaces } from '../src/world/camps';

const facing = (from: { x: number; z: number }, to: { x: number; z: number }) => ({ ...from, yaw: Math.atan2(from.x - to.x, from.z - to.z) });
describe('a trip for supplies', () => {
  it('takes longer the further they go, and never more than five hours', () => { const a = plan(10, 6, 60), b = plan(10, 6, 300); expect(b.back).toBeGreaterThan(a.back); expect(plan(10, 6, 9999).back).toBe(15); });
  it('gets to fewer places when called back', () => { const t = plan(10, 6, 60); expect(cutShort(t, 11)).toEqual({ went: 10, back: 11, places: 3 }); expect(cutShort(t, 10).places).toBe(0); expect(cutShort(t, 99)).toBe(t); });
  it('can hurt them, but never kills them, and they turn round when hurt', () => { expect(dangers(100, 6, () => 0.99)).toEqual({ health: 100, seen: 6 }); const bad = dangers(100, 6, () => 0); expect(bad.seen).toBeLessThan(6); expect(bad.health).toBeGreaterThanOrEqual(LEAST); expect(dangers(40, 6, () => 0).seen).toBe(0); });
  it('comes back from a save, or not at all if it makes no sense', () => { const t = plan(10, 6, 60); expect(tripOf(JSON.parse(JSON.stringify(t)))).toEqual(t); for (const v of [null, 3, {}, { went: 1, back: 'x', places: 2 }]) expect(tripOf(v)).toBeNull(); expect(tripOf({ went: 10, back: 1e9, places: 99 })).toEqual({ went: 10, back: 15, places: 6 }); });
  it('goes to the nearest places, but not the ones beside you', () => { const at = (x: number) => ({ at: { x, z: 0 } }); expect(pickPlaces([at(90), at(5), at(30), at(60)], { x: 0, z: 0 }, { x: 0, z: 0 }, 2)).toEqual([at(30), at(60)]); });
  it('goes round what is in the way, and gives up on what is shut in', () => {
    const wall = (a: { x: number; z: number }, b: { x: number; z: number }) => { for (let t = 0; t <= 1; t += 0.02) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (Math.abs(x) < 1 && Math.abs(z) < 2) return false; } return true; };
    const a = { x: -3, z: 0 }, b = { x: 3, z: 0 }, p = goBy(a, b, wall)!; expect(p).not.toBeNull(); expect(wall(a, p) && wall(p, b)).toBe(true); expect(goBy(a, b, () => false)).toBeNull();
  });
  it('keeps what they need and gives you the rest, making nothing', () => {
    const them = new Pack(8), you = new Pack(); for (const s of [{ id: 'hatchet', n: 2 }, { id: 'bandage', n: 3 }, { id: 'beans', n: 1 }, { id: 'water', n: 3 }, { id: 'rounds', n: 7 }] as const) them.add(s);
    expect(extra(them.stacks, 'hatchet')).toEqual([{ id: 'hatchet', n: 1 }, { id: 'bandage', n: 1 }, { id: 'water', n: 2 }, { id: 'rounds', n: 7 }]);
    giveOver(them, you, 'hatchet'); expect(them.count('hatchet')).toBe(1); expect(them.count('bandage') + you.count('bandage')).toBe(3); expect(you.count('rounds')).toBe(7); expect(them.count('water')).toBe(1); expect(extra(them.stacks, 'hatchet')).toEqual([]);
    const full = new Pack(0); them.add({ id: 'rounds', n: 5 }); expect(giveOver(them, full, 'hatchet')).toEqual([]); expect(them.count('rounds')).toBe(5);
    expect(sum([{ id: 'beans', n: 1 }, { id: 'rounds', n: 2 }, { id: 'beans', n: 2 }])).toEqual([{ id: 'beans', n: 3 }, { id: 'rounds', n: 2 }]);
  });
  it('knows where to stand for every car and chest', () => {
    const by = carSpots(CLUTTER.items), cars = carPlaces(CLUTTER.items); expect(cars.length).toBeGreaterThan(4);
    for (const c of cars) for (const s of c.stands) { const got = by(facing(s, c.at)); if (got) expect(got.car === c.place.car ? got.spot : c.place.spot).toBe(c.place.spot); }
    expect(cars.filter((c) => by(facing(c.stands[0], c.at))?.car === c.place.car).length / cars.length).toBeGreaterThan(0.9);
    for (const c of chestPlaces()) expect(chestBy(facing(c.stands[0], c.at))).toBe(c.place);
  });
});

describe('sent for one thing', () => {
  it('every wish can be had somewhere, and only looks where it could be', () => {
    const spots = Object.keys(SPOTS) as (keyof typeof SPOTS)[]; for (const w of WANT_IDS) expect(spots.some((s) => couldHold(w, s))).toBe(true);
    expect(couldHold('rounds', 'fridge')).toBe(false); expect(couldHold('drinks', 'fridge')).toBe(true); expect(couldHold('drinks', 'fridge', [])).toBe(false); expect(couldHold('rounds', 'fridge', [{ id: 'rounds', n: 2 }])).toBe(true);
  });
  it('turns up what was asked for, sometimes, and always after coming back without', () => {
    for (const w of WANT_IDS) { expect(turnedUp(w, false, 1, () => 0.99)).toBeNull(); for (const r of [0, 0.5, 0.999]) { const s = turnedUp(w, true, 1, () => r)!; expect(fits(w, s.id)).toBe(true); expect(s.n).toBeGreaterThan(0); if ('one' in WANTS[w]) expect(s.n).toBe(1); } }
  });
  it('is remembered when called back and in a save, and nonsense is not', () => {
    const t = plan(10, 6, 60, 'hammer'); expect(cutShort(t, 11).want).toBe('hammer'); expect(tripOf(JSON.parse(JSON.stringify(t)))).toEqual(t); expect(tripOf({ ...t, want: 'gold' })!.want).toBeUndefined();
    const k = keptOf({ x: 1, z: 2, missed: 'nails' }, FIRST, 800); expect(k.missed).toBe('nails'); expect(keptOf({ x: 1, z: 2, missed: 7 }, FIRST, 800).missed).toBeUndefined();
  });
});
