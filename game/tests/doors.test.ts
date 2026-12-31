import { describe, expect, it } from 'vitest';
import { garageOf, shutter } from '../src/world/lift';
import { cast } from '../src/gun/cast';
import { OPEN, PLOTS } from '../src/world/concrete';
import { before, between, doorBy, doorsOf, inDoorway, leaves, outOf, slabOf, throughBy, type Door } from '../src/world/doors';
import { insideOf } from '../src/world/inside';
import { walls } from '../src/world/solid';
import { Route } from '../src/zombie/route';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), all = doorsOf(insides);
const spot = (o: Door, off: number) => o.s.at((o.hole.from + o.hole.to) / 2, o.d + o.out * off), up = (p: { x: number; z: number }, y: number) => ({ ...p, y });
/** Looking level from one spot at another. */
const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => { const L = Math.hypot(b.x - a.x, b.z - a.z); return { x: (b.x - a.x) / L, y: 0, z: (b.z - a.z) / L }; };

describe('the doors', () => {
  it('are two to a building, each with a name of its own; the front open, the back shut', () => {
    expect(all).toHaveLength(OPEN.length * 2); expect(new Set(all.map((o) => o.key)).size).toBe(all.length);
    all.forEach((o, i) => expect(o.open).toBe(i % 2 === 0));
  });
  it('stand how you left them', () => { const kept = { [all[0].key]: false, [all[1].key]: true, gone: true }, again = doorsOf(insides, kept); expect(again[0].open).toBe(false); expect(again[1].open).toBe(true); expect(again[2].open).toBe(true); });
  it('swing into the room without going through anything big', () => {
    for (const o of all) for (const l of leaves(o)) for (const b of o.s.blocks) if (b.y0 < 1.9) expect(Math.min(l.x1, b.x1) - Math.max(l.x0, b.x0) > 0.01 && Math.min(l.d1, b.d1) - Math.max(l.d0, b.d0) > 0.05, `${o.s.plan} ${o.d ? 'back' : 'front'} ${b.what}`).toBe(false);
  });
  it.each(all.map((o, i) => ({ o, name: `${o.s.plan} ${i}` })))('shut, let nobody and no bullet through: $name', ({ o }) => {
    const slab = slabOf(o), push = walls([slab.points]), y = o.s.floor, out = spot(o, 1), mid = spot(o, -0.11), d = toward(out, mid);
    expect(push(mid.x, mid.z, 0.32)).not.toBeNull(); expect(push(out.x, out.z, 0.32)).toBeNull();
    const world = { solids: [slab], heightAt: () => -Infinity, trunksNear: () => [] }; expect(cast(up(out, y + 1.5), d, 5, world)?.what).toBe('wood');
  });
  it('are found by looking at them from near, on both sides', () => {
    for (const o of all) for (const off of [1.2, -1.4]) {
      const eye = up(spot(o, off), o.s.floor + 1.65), d = toward(eye, spot(o, 0)), back = { x: -d.x, y: 0, z: -d.z };
      expect(doorBy([{ ...o, open: false }], eye, d)?.key).toBe(o.key); expect(doorBy([{ ...o, open: false }], eye, back)).toBeNull();
      expect(doorBy([{ ...o, open: true }], eye, d), 'walking through an open one').toBeNull();
    }
    const o = all[0], far = up(spot(o, 3.5), o.s.floor + 1.65); expect(doorBy([{ ...o, open: false }], far, toward(far, spot(o, 0)))).toBeNull();
    const [l] = leaves(o), eye = up(spot(o, 0.8), o.s.floor + 1.65), edge = o.s.at((l.x0 + l.x1) / 2, l.d0); expect(doorBy([{ ...o, open: true }], eye, toward(eye, edge))?.key).toBe(o.key);
  });
  it('can be shut while you look through them, from a step away on either side', () => {
    for (const o of all) for (const off of [1.2, -1.4]) {
      const eye = up(spot(o, off), o.s.floor + 1.65), d = toward(eye, spot(o, 0)), back = { x: -d.x, y: 0, z: -d.z }, open = { ...o, open: true };
      expect(throughBy([open], eye, d)?.key).toBe(o.key); expect(throughBy([open], eye, back)).toBeNull(); expect(throughBy([{ ...o, open: false }], eye, d)).toBeNull(); expect(throughBy([{ ...open, broken: true }], eye, d)).toBeNull();
    }
    const o = { ...all[0], open: true }, from = (off: number) => up(spot(o, off), o.s.floor + 1.65), d = toward(from(4), spot(o, 0)); expect(throughBy([o], from(4), d), 'too far').toBeNull(); expect(throughBy([o], from(0), d), 'standing in it').toBeNull();
  });
  it('know who stands in them and which side somebody is on', () => {
    for (const o of all) { const y = o.s.floor; expect(inDoorway(o, up(spot(o, -0.1), y))).toBe(true); expect(inDoorway(o, up(spot(o, 1), y))).toBe(false); expect(outOf(o, spot(o, 1))).toBeGreaterThan(0); expect(outOf(o, spot(o, -1))).toBeLessThan(0); expect(outOf(o, before(o, spot(o, -2)))).toBeCloseTo(-0.9); }
  });
  it('keep the dead out when both are shut, and let the companion know which to use', () => {
    for (let i = 0; i < all.length; i += 2) {
      const pair = [all[i], all[i + 1]].map((o) => ({ ...o, open: false })), s = pair[0].s, rooms = walls(s.blocks.filter((b) => b.y0 < 1.6).map(s.outline)), from = spot(pair[0], 2.5), you = spot(pair[0], -1);
      const big = garageOf([s]), rolls = big ? [shutter(big, 0)!.points] : []; let shut = walls([...pair.map((o) => slabOf(o).points), ...rolls]);
      const ways = () => { const r = new Route((x, z) => rooms(x, z, 0.32) !== null || shut(x, z, 0.32) !== null); for (let n = 0; n < 60; n++) r.update(you); return r; };
      expect(ways().step(from)).toBeNull(); expect(between(pair, from, you, () => true)?.key).toBe(pair[0].key); expect(between(pair, from, from, () => true)).toBeNull();
      shut = walls([slabOf(pair[1]).points, ...rolls]); expect(ways().step(from)).not.toBeNull();
    }
  });
});
