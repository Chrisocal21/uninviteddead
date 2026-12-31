import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA, CLUTTER, PLOTS } from '../src/world/concrete';
import { ARM, UNDER, UPRIGHT, leansOf, loose, onPole, strandOf } from '../src/world/askew';

const POLES = CLUTTER.items.filter((i) => i.kind === 'pole'), LEANS = leansOf(POLES, PLOTS, 1), DEG = 180 / Math.PI;
const strands = (age: number) => CLUTTER.wires.flatMap(([a, b]) => ARM.map((_, k) => ({ a, b, s: strandOf(a, b, k, PLOTS, age) })));

describe('poles', () => {
  it('stand straight in the clean town, and all wires are up', () => { expect(leansOf(POLES, PLOTS, 0).size).toBe(0); expect(strands(0).every(({ s }) => s.how === 'up')).toBe(true); });
  it('lean after the years: some of them, far enough to see it, and not all the same way', () => {
    expect(LEANS.size / POLES.length).toBeGreaterThan(0.25); expect(LEANS.size / POLES.length).toBeLessThan(0.55);
    for (const l of LEANS.values()) { expect(l.by * DEG).toBeGreaterThanOrEqual(4); expect(l.by * DEG).toBeLessThanOrEqual(12); expect(Math.hypot(l.x, l.z)).toBeCloseTo(1); }
    const ways = [0, 0, 0, 0]; for (const l of LEANS.values()) ways[(l.x > 0 ? 1 : 0) + (l.z > 0 ? 2 : 0)]++; expect(Math.min(...ways)).toBeGreaterThan(0);
  });
  it('lean into no building', () => { for (const [p, l] of LEANS) for (const v of [0, ...ARM]) { const o = onPole(p, l, p.high, v); for (const q of PLOTS) expect(sdPolygon({ x: p.x + o.x, z: p.z + o.z }, q.p)).toBeGreaterThan(0.39); } });
  it('take the ends of their wires along', () => {
    const p = POLES[0], still = onPole(p, UPRIGHT, p.high - UNDER, 0.92); expect(still.y).toBeCloseTo(p.high - UNDER); expect(still.x).toBeCloseTo(0.92 * Math.sin(p.yaw)); expect(still.z).toBeCloseTo(0.92 * Math.cos(p.yaw));
    for (const [q, l] of LEANS) { const top = onPole(q, l, q.high - UNDER, 0), end = onPole(q, l, q.high - UNDER, ARM[0]); expect(Math.hypot(top.x, top.z)).toBeCloseTo((q.high - UNDER) * Math.sin(l.by)); expect(Math.hypot(end.x - top.x, end.y - top.y, end.z - top.z)).toBeCloseTo(0.92); }
  });
});
describe('wires', () => {
  const all = strands(1), torn = all.flatMap(({ a, b, s }) => (s.how === 'torn' ? [{ a, b, s }] : []));
  it('hang low here and there, and a few lie over the road', () => { const low = all.filter(({ s }) => s.how === 'low').length; expect(low / all.length).toBeGreaterThan(0.1); expect(low / all.length).toBeLessThan(0.35); expect(torn.length).toBeGreaterThan(3); expect(torn.length / all.length).toBeLessThan(0.2); });
  it('lie from the foot of their pole over the middle of the road, and through no building', () => {
    for (const { a, b, s } of torn) { const p = s.from ? b : a, { x, z } = p.road!, wide = Math.hypot(x, z); expect(Math.hypot(s.path[0].x - p.x, s.path[0].z - p.z)).toBeLessThan(1.5); expect(Math.max(...s.path.map((o) => ((o.x - p.x) * x + (o.z - p.z) * z) / wide))).toBeGreaterThan(wide); for (const o of s.path) for (const q of PLOTS) expect(sdPolygon(o, q.p)).toBeGreaterThan(0.39); }
  });
});
describe('what holds on by one end', () => {
  const count = (fate: 'kept' | 'quiet' | 'fallen', age = 1) => PLOTS.filter((q) => loose({ age, fate }, q.p[0].x, q.p[0].z, 'gutter')).length / PLOTS.length;
  it('is nothing on a good house or in the clean town, some of it elsewhere, and most of it where something fell', () => { expect(count('kept')).toBe(0); expect(count('fallen', 0)).toBe(0); expect(loose(undefined, 1, 2, 'sign')).toBe(false); expect(count('quiet')).toBeGreaterThan(0.14); expect(count('quiet')).toBeLessThan(0.35); expect(count('fallen')).toBeGreaterThan(0.5); });
  it('is found in most streets', () => { expect(PLOTS.filter((q, i) => (['sign', 'gutter', 'pipe'] as const).some((w) => loose(AREA.years[i], q.p[0].x, q.p[0].z, w))).length).toBeGreaterThan(PLOTS.length * 0.35); });
});
