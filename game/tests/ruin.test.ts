import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { yearsOf } from '../src/world/age';
import { climbs } from '../src/world/climbs';
import { AREA, CLUTTER, KIT, OPEN, PLOTS } from '../src/world/concrete';
import { along, street } from '../src/world/plots';
import { FRAME, UP, goneOf, propsOf, ringOf, solidsOf, standing } from '../src/world/ruin';
import { walls } from '../src/world/solid';

const ROADS = AREA.layout.roads!, INTO = [...KIT, ...OPEN.map((o) => o.plot)], YEARS = AREA.years, GONE = YEARS.flatMap((y, i) => (y.gone ? [{ i, q: PLOTS[i], how: y.gone }] : [])), into = (i: number) => INTO.includes(i), flat = () => 0;
describe('what is gone', () => {
  it('have nothing left standing in their yards', () => { for (const d of AREA.clutter.left ?? []) if ('plot' in d) expect(AREA.years[d.plot].gone).toBeUndefined(); });
  it('is nothing in the clean town', () => { expect(goneOf(PLOTS, ROADS, yearsOf(PLOTS, ROADS, new Set(INTO), 0), new Set(INTO), CLUTTER.items).size).toBe(0); });
  it('is some houses: burned, crushed, and one that was never finished', () => { expect(GONE.length).toBeGreaterThan(3); expect(GONE.length).toBeLessThan(14); for (const how of ['burned', 'crushed'] as const) expect(GONE.filter((g) => g.how === how).length).toBeGreaterThan(0); expect(GONE.filter((g) => g.how === 'unbuilt').length).toBe(1); });
  it('is never one you can go into, a shop, or a good house, and at most one in a street', () => {
    const streets = GONE.filter((g) => g.how !== 'unbuilt').map(({ q }) => street(along(q.sides[q.front], q.door, 1.2), ROADS).road); expect(new Set(streets).size).toBe(streets.length);
    for (const { i, q } of GONE) { expect(into(i)).toBe(false); expect(AREA.trades.has(i)).toBe(false); expect(q.kind).toBe('house'); expect(YEARS[i].fate).not.toBe('kept'); }
  });
});
describe('what is left of it', () => {
  const s = standing(PLOTS, YEARS, into, (x, z) => { const g = GONE.find(({ q }) => sdPolygon({ x, z }, q.p) < 4); return g ? g.q.floor - 0.1 : 0; }), house = walls(s.walls), low = climbs(s.tops), stops = (x: number, z: number, feet: number, r = 0.32) => house(x, z, r) !== null || low.push(x, z, r, feet) !== null;
  it('keeps every other house as solid as it was', () => { PLOTS.forEach((q, i) => { if (into(i) || YEARS[i].gone || q.own) return; /* the real places have a shape of their own: own.test.ts */ expect(s.walls).toContain(q.p); const m = s.solids.find((o) => o.points === q.p)!; expect(m.y0).toBe(q.low); expect(m.y1).toBe(q.top + (q.roof === 'flat' ? 0 : 1.2)); }); });
  it('lets you and the dead in where the wall is gone, and nowhere else', () => {
    for (const { q, how } of GONE) {
      const feet = q.floor - 0.1; if (how === 'crushed') { const c = q.p.reduce((v, p) => ({ x: v.x + p.x / 4, z: v.z + p.z / 4 }), { x: 0, z: 0 }); expect(stops(c.x, c.z, feet)).toBe(true); continue; }
      const ring = ringOf(q, how); let ways = 0;
      q.sides.forEach((side, n) => { for (let t = 0.4; t < side.L - 0.4; t += 0.1) { const there = along(side, t, -0.12), full = ring.some((r) => r.side === n && t > r.from && t < r.to); if (full) expect(stops(there.x, there.z, feet)).toBe(true); } const gaps = [0, ...ring.filter((r) => r.side === n).flatMap((r) => [r.from, r.to]), side.L]; for (let k = 0; k < gaps.length; k += 2) { const a = gaps[k], b = gaps[k + 1]; if (b - a < 0.31) continue; ways++; expect(b - a).toBeGreaterThanOrEqual(1.29); const m = along(side, (a + b) / 2, -0.12); expect(stops(m.x, m.z, feet)).toBe(false); for (const o of [-1.2, 0.9]) { const p = along(side, (a + b) / 2, o); expect(stops(p.x, p.z, feet), `${how} ${o}`).toBe(false); } } });
      expect(ways).toBeGreaterThanOrEqual(2);
    }
  });
  it('can be climbed where it is low, and never where it is a frame', () => { for (const { q, how } of GONE) { const { walls: w, low: l } = solidsOf(q, how); if (how === 'burned') { expect(w.length).toBe(0); expect(l.filter((c) => c.y1 < q.floor + UP).length).toBeGreaterThan(3); } if (how === 'unbuilt') expect(w.length).toBeGreaterThan(3); if (how === 'crushed') expect(w.length).toBe(1); } expect(FRAME).toBeGreaterThan(2); });
  it('stands clear of what lies in the streets, of the roads and of the next house', () => { for (const { i, q, how } of GONE) for (const p of [...solidsOf(q, how).walls, ...solidsOf(q, how).low.map((c) => c.points)]) { for (const v of p) { expect(street(v, ROADS).d).toBeGreaterThan(0.5); PLOTS.forEach((o, k) => { if (k !== i) expect(sdPolygon(v, o.p)).toBeGreaterThan(0.9); }); } for (const it of CLUTTER.items) if (it.kind !== 'paper' && it.kind !== 'tire') expect(sdPolygon(it, p), it.kind).toBeGreaterThan(0.6); } });
  it('leaves the way from the street to the door open', () => { for (const { q, how } of GONE) if (how !== 'crushed') for (let o = 0.4; o < 3; o += 0.2) { const p = along(q.sides[q.front], q.door, o); expect(stops(p.x, p.z, q.floor - 0.1)).toBe(false); } });
  it('has its things inside its own ring, apart from each other', () => { for (const { q, how } of GONE) { const all = propsOf(q, how); all.forEach((p, k) => { for (const o of all.slice(k + 1)) expect(Math.hypot(p.x - o.x, p.z - o.z), `${p.what} ${o.what}`).toBeGreaterThan(1.1); if (how === 'burned') expect(sdPolygon(p, q.p)).toBeLessThan(-0.6); }); } });
  it('is flat ground for nobody', () => { expect(standing(PLOTS.map((q) => ({ ...q, own: undefined })), YEARS.map((y) => ({ ...y, gone: undefined, age: 0 })), into, flat).tops.length).toBe(0); });
});
