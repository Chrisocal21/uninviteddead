import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { closures } from '../src/world/closures';
import { CLUTTER, CONCRETE, PLOTS } from '../src/world/concrete';
import { roadEnds } from '../src/menu/region';
const HALF = CONCRETE.size / 2, roads = CONCRETE.roads!, taken = [...PLOTS.map((p) => p.p), ...CLUTTER.items.filter((i) => i.kind !== 'paper').map((i) => i.points)], all = closures(roads, CONCRETE.size, taken, () => 5), far = (p: { x: number; z: number }) => Math.max(Math.abs(p.x), Math.abs(p.z));
const ends = roads.flatMap((r) => (r.kind === 'track' ? [] : [r.points, [...r.points].reverse()].filter((p) => far(p[0]) >= CONCRETE.size / 2 - 1).map((p) => ({ r, p }))));
describe('the closed roads', () => {
  it('close every road that leaves the land, right across', () => {
    expect(ends.length).toBeGreaterThan(6);
    for (const { r, p } of ends) { // no line along the road gets a truck, or you, through the barriers
      for (let off = -r.half; off <= r.half; off += 0.25) { let stopped = false; for (let k = 1; k < p.length && !stopped; k++) { const a = p[k - 1], b = p[k], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; if (far(b) > HALF + 20 && far(a) > HALF + 20) continue; for (let m = 0; m < L && !stopped; m += 0.1) { const q = { x: a.x + ux * m - uz * off, z: a.z + uz * m + ux * off }; if (far(q) < HALF - 110) break; stopped = all.some((c) => c.kind === 'barrier' && Math.hypot(c.x - q.x, c.z - q.z) < 2 && sdPolygon(q, c.points) < 0.2); } } expect(stopped, `${r.name} at ${off}`).toBe(true); }
    }
  });
  it('have a sign each, stand where you can still walk up to them, and touch nothing', () => {
    expect(all.filter((p) => p.sign).length).toBeGreaterThanOrEqual(ends.length);
    for (const c of all) { expect(far(c)).toBeLessThan(CONCRETE.size / 2 - 12); for (const t of taken) if (Math.hypot(t[0].x - c.x, t[0].z - c.z) < 60) expect(sdPolygon(c, t)).toBeGreaterThan(0); }
  });
  it('are where the map says they are', () => { for (const [x, z] of roadEnds(roads, CONCRETE.size)) expect(Math.min(...all.map((c) => Math.hypot(c.x - x, c.z - z)))).toBeLessThan(45); });
  it('are the same for every player', () => { expect(closures(roads, CONCRETE.size, taken, () => 5)).toEqual(all); });
});
