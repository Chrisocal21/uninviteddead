import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { isCar } from '../src/world/clutter';
import { AREA } from '../src/world/concrete';
import { HOMES, outlineOf, stepOff } from '../src/world/homes';
import { spotOf } from '../src/world/own';
import { along, street } from '../src/world/plots';
import { LEAVES, PIECES, SHEDS, westOf } from '../src/world/west';
import ring from '../src/world/ring.json';

const first = AREA.first!.plots, plots = HOMES.map((h) => AREA.plots[first + h.n]), roads = AREA.layout.roads!, lived = HOMES.filter((h) => !['storage', 'strip', 'workshop'].includes(h.kind));
const mid = (p: readonly { x: number; z: number }[]) => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, z: p.reduce((s, q) => s + q.z, 0) / p.length });
describe('the houses at the western edge', () => {
  it('keep their number, and stand no more than 11 metres from where they stood', () => {
    expect(new Set(HOMES.map((h) => h.n)).size).toBe(34); expect(AREA.plots.length).toBe(first + ring.buildings.length);
    HOMES.forEach((h, i) => { const was = mid(ring.buildings[h.n].points.map(([x, z]) => ({ x, z }))), now = mid(plots[i].p); expect(Math.hypot(was.x - now.x, was.z - now.z), `${h.n}`).toBeLessThan(11); });
  });
  it('touch neither each other nor a street', () => {
    plots.forEach((q, i) => { for (const [k, o] of AREA.plots.entries()) if (k !== first + HOMES[i].n && Math.abs(o.p[0].x - q.p[0].x) < 60 && Math.abs(o.p[0].z - q.p[0].z) < 60) for (const c of q.p) expect(sdPolygon(c, o.p), `${HOMES[i].n} and ${k - first}`).toBeGreaterThan(0.8); for (const c of q.p) expect(street(c, roads).d, `${HOMES[i].n}`).toBeGreaterThan(2); });
  });
  it('have a front door on a wall, with free ground before it', () => {
    HOMES.forEach((h, i) => { const q = plots[i], s = q.sides[q.front]; expect(q.door, `${h.n}`).toBeGreaterThan(0.45); expect(q.door).toBeLessThan(s.L - 0.45); const p = along(s, q.door, 1); for (const o of plots) expect(sdPolygon(p, o.p), `${h.n}`).toBeGreaterThan(0.5); const e = stepOff(h); for (const f of SHEDS) expect(Math.hypot(f.x - e.x, f.z - e.z)).toBeGreaterThan(2.5); for (const f of PIECES) expect(Math.hypot(f.x - e.x, f.z - e.z), `${h.n}`).toBeGreaterThan(1.6); });
  });
  it('sit on their ground: no floor in the air, no door under it', () => { HOMES.forEach((h) => { expect(h.ground[1] - h.ground[0]).toBeLessThan(0.45); expect(h.up).toBeGreaterThan(0); expect(h.up).toBeLessThan(0.8); }); });
  it('differ from the one next door: never the same kind and never the same wall', () => {
    for (const a of lived) for (const b of lived) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 27) expect(a.kind !== b.kind && a.dress.wall !== b.dress.wall, `${a.n} ${a.kind} and ${b.n} ${b.kind}`).toBe(true);
  });
  it('have nothing in their walls, and a way into the storage and down the dirt road', () => {
    const items = AREA.clutter.items.filter((v) => v.kind !== 'paper' && v.x < -1210 && v.z > 430 && v.z < 780); for (const v of items) for (const q of plots) expect(Math.min(...v.points.map((c) => sdPolygon(c, q.p))), `${v.kind} ${v.x} ${v.z}`).toBeGreaterThan(0);
    const dirt = roads.find((r) => r.points[0].x === -1306 && r.points[0].z === 633)!; expect(dirt.kind).toBe('gravel'); for (const v of items.filter((i) => isCar(i.kind))) for (let z = 636; z < 722; z += 2) expect(sdPolygon({ x: -1306, z }, v.points), `${v.x} ${v.z}`).toBeGreaterThan(1.3);
    expect(LEAVES[1].x - LEAVES[0].x).toBeGreaterThan(9);
  });
  it('have porches outside of their walls', () => { for (const h of HOMES) for (const p of h.porches ?? []) { const q = AREA.plots[first + h.n].p, m = mid(outlineOf([p.at]).map(([x, z]) => spotOf(h, x, z))); expect(sdPolygon(m, q), `${h.n}`).toBeGreaterThan(0.5); } });
  it('make room for what somebody built there before', () => { const all = westOf([]), some = westOf([{ x: all.sheds[0].x, z: all.sheds[0].z }]); expect(some.sheds.length).toBe(all.sheds.length - 1); });
});
