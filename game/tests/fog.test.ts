import { describe, expect, it } from 'vitest';
import { FOG, KNOWN, SEES, clearing, fromBefore, has, middle, newSeen, openAt, packed, see, seenOf, sideOf, unpacked } from '../src/menu/fog';
import { restore } from '../src/save/save';
import { SR20 } from '../src/travel/route';
import { AGAIN, asks, asksAt, atEnd } from '../src/travel/edge';
import { GATES, LEAVES, TOLD, TOWNS } from '../src/world/places';

const R = TOWNS.rockport, SIDE = sideOf('rockport'), count = (s: Uint8Array) => { let n = 0; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) if (has(s, i, j)) n++; return n; };
describe('what is dark on the big map', () => {
  it('leaves Concrete open from the start, all of it, and nothing else', () => {
    const map = clearing({}, false); expect(KNOWN.has('concrete')).toBe(true); expect(KNOWN.has('rockport')).toBe(false);
    for (const [x, z] of [[0, 0], [780, 780], [-780, -780], [790, -20]]) expect(openAt(map, x, z)).toBe(1);
    for (const [x, z] of [[R.x, R.z], [5000, 3000], [2000, 0], [-20000, 5000], [99999, 99999]]) expect(openAt(map, x, z)).toBe(0);
  });
  it('opens up around you as you go, and never closes again', () => {
    const s = newSeen('rockport'); expect(see(s, 0, 0)).toBe(true); expect(see(s, 0, 0)).toBe(false); const n = count(s); expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(110); expect(see(s, 60, 0)).toBe(true); expect(count(s)).toBeGreaterThan(n);
    const map = clearing({ rockport: s }, false); expect(openAt(map, R.x, R.z)).toBeGreaterThan(0.95); expect(openAt(map, R.x + SEES + 160, R.z)).toBe(0); expect(openAt(map, R.x - 700, R.z)).toBe(0);
  });
  it('does not fall off the edge of a town', () => { const s = newSeen('rockport'); see(s, 799, -799); see(s, 5000, 5000); expect(count(s)).toBeGreaterThan(5); expect(middle(0, SIDE)).toBe(-792); expect(middle(SIDE - 1, SIDE)).toBe(792); });
  it('shows the highway once you have come along it', () => { const [x, z] = SR20.points[Math.floor(SR20.points.length / 2)]; expect(openAt(clearing({}, false), x, z)).toBe(0); const map = clearing({}, true); for (const [a, b] of SR20.points) expect(openAt(map, a, b)).toBeGreaterThan(0.9); expect(openAt(map, x, z + 1500)).toBe(0); });
  it('has room for both towns', () => { expect(FOG.x + FOG.across * FOG.step).toBeGreaterThan(R.x + 1000); expect(FOG.z + FOG.down * FOG.step).toBeGreaterThan(R.z + 1000); expect(FOG.x).toBeLessThan(-1100); });
  it('is kept in the save, small, and nonsense is nothing seen', () => {
    const s = newSeen('rockport'); see(s, 100, -200); see(s, -400, 300); expect(unpacked(packed(s), 'rockport')).toEqual(s); expect(packed(s).length).toBeLessThan(2000); for (const v of [undefined, 4, '%%%', 'AAAA']) expect(count(unpacked(v, 'rockport'))).toBe(0);
    const base = { v: 1, hours: 300, home: { x: 1, z: 2, yaw: 0 } }; expect(restore({ ...base, seen: { rockport: packed(s), nowhere: 'x' } })!.seen).toEqual({ rockport: packed(s) }); expect(restore(base)!.seen).toBeUndefined(); expect(seenOf(7)).toEqual({});
  });
  it('knows where you must have been, for saves from before', () => { const s = fromBefore('rockport', ['counter:71.0,212.4', 'nonsense'], [{ x: -500, z: 0 }]), at = (v: number) => Math.floor((v + 800) / 16); expect(has(s, at(71), at(212))).toBe(true); expect(has(s, at(-500), at(0))).toBe(true); expect(has(s, at(300), at(-300))).toBe(false); });
});
describe('the end of the road', () => {
  const [g] = GATES.concrete, stood = { x: 0, z: 0 };
  it('asks when you get there, on foot or at the wheel, and not before', () => { expect(atEnd('concrete', { x: g.x - 5, z: g.z }, stood)).toBe(g); expect(atEnd('concrete', { x: g.x - LEAVES - 4, z: g.z }, stood)).toBeNull(); expect(atEnd('concrete', { x: 0, z: 0 }, { x: 25, z: 0 })).toBeNull(); for (const x of [735, 788, 799]) for (const v of [0, 25]) expect(atEnd('concrete', { x, z: 522.5 }, { x: v, z: 0 })).toBeNull(); /* the land ended here once, and old saves may stand here */ });
  it('asks a fast truck early enough to stop, but not one on its way back into town', () => { const you = { x: g.x - 50, z: g.z }; expect(atEnd('concrete', you, { x: 25, z: 0 })).toBe(g); expect(atEnd('concrete', you, { x: -25, z: 0 })).toBeNull(); for (const v of [0, 8, 16, 27]) expect(asksAt(v)).toBeGreaterThan((v * v) / (2 * 9)); expect(asksAt(27)).toBeLessThan(TOLD); expect(AGAIN).toBeGreaterThan(LEAVES); });
  it('says where it goes, how far, and whether you have been there', () => { expect(asks(g, false, true)).toEqual({ name: "Barlow's Crossing", about: '12 km down the highway. You have not been there yet.', ask: "Would you like to go to Barlow's Crossing?" }); expect(asks(g, true, false)).toEqual({ name: "Barlow's Crossing", about: '12 km down the highway. 3 hours on foot.', ask: "Go to Barlow's Crossing?" }); });
});
