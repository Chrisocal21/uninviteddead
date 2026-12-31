import { describe, expect, it } from 'vitest';
import { BEHIND, oldBarrels } from '../src/world/barrels';
import { OPEN, PLOTS } from '../src/world/concrete';
import { insideOf } from '../src/world/inside';
import { sdPolygon } from '../src/land/valley/geom';

const rooms = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), free = (x: number, z: number) => PLOTS.every((q) => sdPolygon({ x, z }, q.p) > 0.55);
describe('burn barrels from before', () => {
  const all = oldBarrels(rooms, free);
  it('stand behind most of those places, outside of every building and by the back door', () => {
    expect(all.length).toBeGreaterThanOrEqual(BEHIND.length - 2);
    for (const b of all) { expect(free(b.x, b.z)).toBe(true); expect(Math.min(...rooms.map((r) => { const p = r.into(b.x, b.z); return Math.hypot(p.x - r.W / 2, p.d - r.D); }))).toBeLessThan(12); }
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(4);
  });
  it('are the same ones every time, for everybody', () => expect(oldBarrels(rooms, free)).toEqual(all));
  it('leaves out a place with no room', () => expect(oldBarrels(rooms, () => false)).toEqual([]));
});
