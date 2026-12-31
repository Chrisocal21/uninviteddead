import { describe, expect, it } from 'vitest';
import { sdPolygon } from '../src/land/valley/geom';
import { AREA, CLUTTER, KIT, OPEN, PLOTS } from '../src/world/concrete';
import { Kit } from '../src/world/kit';
import { SOUND, patchesOf, porchDown, porchSolid, slope, tiredOf } from '../src/world/tired';

const HOMES = PLOTS.map((q, i) => ({ q, i, y: AREA.years[i], closed: !KIT.includes(i) && !OPEN.some((o) => o.plot === i) })).filter(({ q }) => q.kind === 'house' || q.kind === 'other');
describe('roofs after eighteen winters', () => {
  it('are sound in the clean town and on the good houses', () => { for (const { q, y } of HOMES) { expect(tiredOf(q, { ...y, age: 0 }, true)).toBe(SOUND); expect(tiredOf(q, { age: 0.35, fate: 'kept' }, true)).toBe(SOUND); expect(tiredOf(q, undefined, true)).toBe(SOUND); } });
  it('sink where something fell: enough to see it, and never down to the rooms', () => {
    const low = HOMES.filter(({ q, y }) => y.fate === 'fallen' && q.roof === 'gable').map(({ q, y }) => tiredOf(q, y, true)); expect(low.length).toBeGreaterThan(4);
    for (const t of low) { expect(t.sag).toBeGreaterThan(0.1); expect(t.sag).toBeLessThanOrEqual(0.6); expect(t.bare).toBeGreaterThan(0); }
    expect(low.filter((t) => t.sag > 0.25).length).toBeGreaterThan(low.length * 0.6); expect(low.some((t) => t.hole)).toBe(true); expect(low.some((t) => !t.hole)).toBe(true);
  });
  it('have no hole over rooms you can go into', () => { for (const { q, y } of HOMES) expect(tiredOf(q, y, false).hole).toBe(false); });
  it('leave some of the quiet ones alone', () => { const quiet = HOMES.filter(({ y }) => y.fate === 'quiet'), n = quiet.filter(({ q, y }) => tiredOf(q, y, true) !== SOUND).length; expect(n).toBeGreaterThan(quiet.length * 0.2); expect(n).toBeLessThan(quiet.length * 0.6); });
});
describe('a slope of a roof', () => {
  const draw = (sag: number, hole: boolean, turned = false) => { const k = new Kit(), top = turned ? 'back' : 'front', p: [number, number, number][] = top === 'front' ? [[0, 0, 4], [10, 0, 4], [10, 3, 0], [0, 3, 0]] : [[10, 0, -4], [0, 0, -4], [0, 3, 0], [10, 3, 0]]; slope(k, p as never, { layer: 'shingle' }, { layer: 'wood' }, 0.14, (t) => sag * Math.sin(Math.PI * t), hole ? [{ x: 5, y: 2.5, r: 1.2, hole: true }] : [], 7); return k.geometry(); };
  const covers = (g: ReturnType<typeof draw>, x: number, z: number) => { const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => ix.getX(i + k)); if (n.getY(a) < 0.3) continue; const s = (u: number, v: number) => (p.getX(v) - p.getX(u)) * (z - p.getZ(u)) - (p.getZ(v) - p.getZ(u)) * (x - p.getX(u)), d = [s(a, b), s(b, c), s(c, a)]; if (d.every((v) => v >= -1e-6) || d.every((v) => v <= 1e-6)) return true; } return false; };
  it('sinks in the middle and holds at its ends', () => { for (const turned of [false, true]) { const p = draw(0.5, false, turned).getAttribute('position'); let mid = 9, end = 9; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < 0.01 && p.getY(i) > 2.55) (Math.abs(p.getX(i) - 5) < 0.9 ? (mid = Math.min(mid, p.getY(i))) : p.getX(i) < 0.01 && (end = Math.min(end, p.getY(i)))); expect(end).toBeCloseTo(3); expect(mid).toBeCloseTo(2.64); } });
  it('is closed everywhere but in the hole', () => { for (const turned of [false, true]) { const g = draw(0.4, true, turned), s = turned ? -1 : 1; let open = 0; for (let x = 0.21; x < 10; x += 0.4) for (let z = 0.13; z < 4; z += 0.3) { const hit = covers(g, x, z * s), d = Math.hypot(x - 5, 5 - z * 1.25 - 2.5); if (!hit) { open++; expect(d).toBeLessThan(2.2); } } expect(open).toBeGreaterThan(8); } });
  it('puts its patches on the slope', () => { for (const { q, y } of HOMES) { const t = tiredOf(q, y, true), all = [0, 1].flatMap((n) => patchesOf(q, t, n, 2, 9, 4)); expect(all.filter((p) => !p.hole).length).toBe(t.bare); for (const p of all) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(9); expect(p.y).toBeLessThan(4); } } });
});
describe('a porch that came down', () => {
  const down = HOMES.flatMap(({ q, y, closed }) => { const d = porchDown(q, y, closed); return d ? [{ q, d }] : []; });
  it('is found on some houses nobody can go into, and nowhere else', () => { expect(down.length).toBeGreaterThan(1); expect(down.length).toBeLessThan(HOMES.length * 0.15); for (const { q, y } of HOMES) { expect(porchDown(q, y, false)).toBeNull(); expect(porchDown(q, { ...y, age: 0 }, true)).toBeNull(); } });
  it('is solid where it lies, before its own wall, and in nobody else\'s way', () => { for (const { q, d } of down) { const p = porchSolid(q, d); expect(p.length).toBe(4); for (const v of p) { expect(sdPolygon(v, q.p)).toBeGreaterThan(-0.01); expect(sdPolygon(v, q.p)).toBeLessThan(1.7); } for (const o of CLUTTER.items) if (o.kind !== 'paper') expect(sdPolygon(o, p), o.kind).toBeGreaterThan(0.2); } });
});
