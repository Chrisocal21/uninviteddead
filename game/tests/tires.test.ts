import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { toSegment } from '../src/land/valley/generate/places';
import { solidOf, type Item } from '../src/world/clutter';
import { AREA as CONCRETE } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';
import { Kit } from '../src/world/kit';
import { along, street } from '../src/world/plots';
import { AREA as ROCKPORT } from '../src/world/rockport';
import { THINGS, sizeOf, thingsIn } from '../src/world/things';
import { HEAP, HEAPS, INDOORS, LONE, laidOf, type Lain } from '../src/world/tires';
import { layTires } from '../src/world/tiresView';

const b = readFileSync('public/assets/props/things.bin'), pack = thingsIn(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), SEEDS = [0, 1, 2, 3, 4, 5];
const drawn = (t: Lain) => { const k = new Kit().thing(pack(t.thing), t.x, t.y, t.z, t.yaw, 1, [1, 1, 1], 0.9, t.lean), a = k.geometry().getAttribute('position'); return Array.from({ length: a.count }, (_, i) => ({ x: a.getX(i), y: a.getY(i), z: a.getZ(i) })); };

describe('the pack of things', () => {
  it('has every thing whole: true to size, its corners inside the file, and light on it', () => {
    for (const n of THINGS) { const s = pack(n); expect(Math.max(...s.idx), n).toBeLessThan(s.n); expect(s.idx.length % 3, n).toBe(0); expect(Math.max(...s.shade), n).toBeGreaterThan(150); }
    const [w, h, d] = sizeOf('tire'); expect(w).toBeCloseTo(0.69, 1); expect(d).toBeCloseTo(w, 1); expect(h).toBeCloseTo(0.2, 1); expect(sizeOf('tires')[1]).toBeCloseTo(4 * h, 1);
  });
});
describe('a heap of tires', () => {
  it('stays on the ground it asks for, and nothing in it hangs in the air or sinks in', () => {
    for (const s of SEEDS) for (const [kind, room] of [['tires', HEAP], ['tire', LONE]] as const) for (const t of laidOf(kind, s)) {
      const p = drawn(t), out = (k: 'x' | 'y' | 'z') => Math.max(...p.map((q) => Math.abs(q[k]))), low = Math.min(...p.map((q) => q.y)), what = `${kind} ${s} ${t.thing}`;
      expect(out('x'), what).toBeLessThan(room[0] / 2 + 0.03); expect(out('z'), what).toBeLessThan(room[1] / 2 + 0.03); expect(out('y'), what).toBeLessThan(HEAP[2] + 0.01); expect(low, what).toBeGreaterThan(-0.03); expect(low, what).toBeLessThan(0.015);
    }
  });
  it('leans on what is there: it touches the stack and does not go into it', () => {
    for (const all of [...HEAPS, INDOORS]) for (const t of all.filter((o) => o.lean)) {
      const on = all[0], [, high] = sizeOf(on.thing), near = Math.min(...drawn(t).filter((q) => q.y < high).map((q) => Math.hypot(q.x - on.x, q.z - on.z))); expect(near, t.thing).toBeGreaterThan(0.31); expect(near, t.thing).toBeLessThan(0.38);
    }
  });
  it('is drawn into the meshes that are there', () => { const shell = new Kit(), trim = new Kit(); layTires({ shell, trim }, laidOf('tires', 1), pack); expect(shell.triangles + trim.triangles).toBeLessThan(8000); expect(shell.triangles).toBeGreaterThan(20); });
});
describe.each([['Concrete', CONCRETE], ['Rockport', ROCKPORT]] as const)('the old tires in %s', (_, { plots, clutter, trades, layout }) => {
  const mine = clutter.items.filter((i) => i.kind === 'tires' || i.kind === 'tire'), heaps = mine.filter((i) => i.kind === 'tires'), roads = layout.roads!, far = (a: { x: number; z: number }, c: { x: number; z: number }) => Math.hypot(a.x - c.x, a.z - c.z);
  it('come after everything else, so nothing that was there has moved', () => { expect(mine.length).toBeGreaterThan(1); expect(clutter.items.slice(-mine.length)).toEqual(mine); });
  it('lie by a wall: not in it, not in a doorway, not on a road or a sidewalk', () => {
    for (const i of mine) {
      const near = plots.filter((q) => Math.abs(q.p[0].x - i.x) < 90 && Math.abs(q.p[0].z - i.z) < 90); expect(Math.min(...near.map((q) => sdPolygon(i, q.p)))).toBeLessThan(HEAP[1] / 2 + 0.2);
      for (const p of i.points) { for (const q of near) expect(sdPolygon(p, q.p)).toBeGreaterThan(0.1); expect(street(p, roads).d).toBeGreaterThan(0.35); }
      for (const w of layout.walks!) if (w.sidewalk || w.doorstep !== undefined) for (let k = 1; k < w.points.length; k++) if (far(w.points[k], i) < 6) for (const p of [i, ...i.points]) expect(toSegment(p.x, p.z, w.points[k - 1], w.points[k]).d).toBeGreaterThan(w.half);
      for (const q of near) expect(sdPolygon(along(q.sides[q.front], q.door, 1), i.points)).toBeGreaterThan(0.7);
    }
  });
  it('are few, far apart, and not the same twice in a row', () => {
    expect(mine.length).toBeLessThan(45); for (const [n, a] of mine.entries()) for (const c of mine.slice(n + 1)) expect(far(a, c)).toBeGreaterThan(40);
    for (const a of heaps) { const next = heaps.filter((c) => c !== a).sort((c, d) => far(a, c) - far(a, d))[0]; if (next && far(a, next) < 60) expect(a.seed % HEAPS.length).not.toBe(next.seed % HEAPS.length); }
  });
  it('are at most garages that have a wall with room for them', () => { const garages = plots.filter((_, i) => ['auto', 'saws', 'gas'].includes(trades.get(i) ?? '')); expect(garages.filter((q) => heaps.some((h) => sdPolygon(h, q.p) < 1)).length).toBeGreaterThanOrEqual(Math.floor(garages.length / 2)); });
  it('can be bumped into where they stand up, and stepped over where they lie', () => {
    const up = (i: Item) => solidOf(i, () => 5); for (const i of mine.filter((o) => o.kind === 'tire')) expect(up(i)).toEqual([]);
    for (const i of heaps) { const all = up(i); expect(all.length).toBe(laidOf('tires', i.seed).filter((t) => sizeOf(t.thing)[1] > 0.3).length); for (const s of all) { expect(s.y1).toBeLessThan(5.85); for (const p of s.points) expect(sdPolygon(p, i.points)).toBeLessThan(0.15); } }
  });
});
it('has the stack and the wheel in the workshop inside their place', () => {
  const o = CONCRETE.open.find((s) => s.plan === 'workshop')!, s = insideOf(CONCRETE.plots[o.plot], 'workshop', () => 0), place = s.blocks.find((c) => c.what === 'tires')!, half = [(place.d1 - place.d0) / 2, (place.x1 - place.x0) / 2];
  expect(place.to).toBe('x-'); for (const t of INDOORS) for (const p of drawn(t)) { expect(Math.abs(p.x)).toBeLessThan(half[0] + 0.03); expect(Math.abs(p.z)).toBeLessThan(half[1] + 0.03); expect(p.y).toBeLessThan(place.y1 + 0.01); }
});
