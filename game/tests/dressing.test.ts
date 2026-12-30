import { describe, expect, it } from 'vitest';
import { OPEN, PLOTS } from '../src/world/concrete';
import { dress, partition } from '../src/world/dressing';
import { insideOf, isWall } from '../src/world/inside';
import { sizeOf } from '../src/world/things';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0));
describe('dressing the rooms', () => {
  it('puts something in every building, inside its walls and under its ceiling', () => {
    for (const s of insides) {
      const all = dress(s); expect(all.length, s.plan).toBeGreaterThan(2);
      for (const t of all) {
        const what = `${s.plan} ${t.thing ?? t.pic} at ${t.x.toFixed(2)} ${t.d.toFixed(2)}`; expect(t.x, what).toBeGreaterThan(0.2); expect(t.x, what).toBeLessThan(s.W - 0.2); expect(t.d, what).toBeGreaterThan(0.2); expect(t.d, what).toBeLessThan(s.D - 0.2); expect(t.y, what).toBeGreaterThanOrEqual(0);
        const high = t.thing ? sizeOf(t.thing)[1] * (t.size ?? 1) : (t.h ?? 0); expect(t.y + (t.hangs ? 0 : t.flat || t.pic ? high / 2 : high), what).toBeLessThan(s.ceiling);
      }
    }
  });
  it('hangs things on a wall that is there, clear of its windows and doors', () => {
    for (const s of insides) for (const t of dress(s).filter((k) => k.flat || k.pic)) {
      const side = Math.abs(Math.sin(t.yaw)) > 0.5, w = (t.pic ? (t.w ?? 0.4) : sizeOf(t.thing!)[0] * (t.size ?? 1)) / 2 - 0.02, h = (t.pic ? (t.h ?? 0.4) : sizeOf(t.thing!)[1] * (t.size ?? 1)) / 2 - 0.02, what = `${s.plan} ${t.thing ?? t.pic} at ${t.x.toFixed(2)} ${t.d.toFixed(2)} ${t.y.toFixed(2)}`;
      // each corner of it lies on a piece of wall whose face is where it hangs
      for (const [u, v] of [[-w, -h], [w, -h], [-w, h], [w, h]]) { const x = side ? t.x : t.x + u, d = side ? t.d + u : t.d; expect(s.blocks.some((b) => isWall(b) && t.y + v > b.y0 - 0.01 && t.y + v < b.y1 + 0.01 && x > b.x0 - 0.011 && x < b.x1 + 0.011 && d > b.d0 - 0.011 && d < b.d1 + 0.011), what).toBe(true); }
    }
  });
  it('is the same every time', () => { for (const s of insides) expect(dress(s)).toEqual(dress(s)); });
  it('finds the wall across the building in one line', () => { for (const s of insides) { const w = partition(s); expect(new Set(w.map((b) => b.d0)).size, s.plan).toBeLessThan(2); } });
  it('says how every room is done up: the rooms cover the whole floor, wall to wall', () => {
    for (const s of insides) for (let x = 0.3; x < s.W - 0.25; x += 0.25) for (let d = 0.3; d < s.D - 0.25; d += 0.25) {
      if (s.blocks.some((b) => b.what === 'inner' && x > b.x0 - 0.01 && x < b.x1 + 0.01 && d > b.d0 - 0.01 && d < b.d1 + 0.01) || (s.inner ?? []).some((r) => (r.along === 'x' ? d > r.at - 0.01 && d < r.at + 0.15 : x > r.at - 0.01 && x < r.at + 0.15))) continue;
      expect((s.zones ?? []).filter((z) => x >= z.x0 && x <= z.x1 && d >= z.d0 && d <= z.d1).length, `${s.plan} ${x.toFixed(2)} ${d.toFixed(2)}`).toBe(1);
    }
  });
});
