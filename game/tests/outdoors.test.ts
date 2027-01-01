import { describe, expect, it } from 'vitest';
import { HABITS, HUSH, createAround, nearness, settle, without, type Ground } from '../src/land/audio/around';
import { mulberry32 } from '../src/land/util/rng';
import { LOUD, SLOPES, echoes } from '../src/sound/rules';

const meadow: Ground = () => ({ y: 3, forest: 0, water: false }), me = { x: 0, y: 4.7, z: 0 }, off = (p: { x: number; z: number }, q = me) => Math.hypot(p.x - q.x, p.z - q.z);
describe('birds and crickets have a place', () => {
  it('sits round you, not on top of you, and not all on one side', () => {
    for (const h of Object.values(HABITS)) for (let seed = 1; seed < 30; seed++) {
      const a = createAround(h, meadow, mulberry32(seed)); a.step(me, 0); expect(a.spots).toHaveLength(h.many);
      for (const s of a.spots) { expect(off(s.at)).toBeGreaterThanOrEqual(h.near - 1e-6); expect(off(s.at)).toBeLessThanOrEqual(h.far + 1e-6); expect(s.at.y).toBeGreaterThan(3); }
      const turns = a.spots.map((s) => Math.atan2(s.at.z, s.at.x)).sort((p, q) => p - q), gaps = turns.map((t, i) => (turns[(i + 1) % turns.length] - t + Math.PI * 2) % (Math.PI * 2)); expect(Math.max(...gaps)).toBeLessThan(Math.PI * 1.1);
    }
  });
  it('likes trees, and never sits in the river', () => {
    const shore: Ground = (x) => ({ y: 0, forest: x > 0 ? 1 : 0, water: x < -5 }), r = mulberry32(4); let trees = 0;
    for (let i = 0; i < 200; i++) { const at = settle(HABITS.birds, me, [], shore, r)!; expect(at.x).toBeGreaterThanOrEqual(-5); if (at.x > 0) trees++; } expect(trees).toBeGreaterThan(180);
    expect(settle(HABITS.birds, me, [], () => ({ y: 0, forest: 0, water: true }), r)).toBeNull();
  });
  it('stays where it is while you hear it, and only moves when it has been quiet long enough', () => {
    for (const h of Object.values(HABITS)) {
      const a = createAround(h, meadow, mulberry32(7)), was = new Map<unknown, { at: unknown; quiet: number }>(); let moved = 0;
      for (let t = 0; t < 400; t += 0.1) { const here = { x: t * 1.5, y: 4.7, z: 0 }; a.step(here, t); for (const s of a.spots) { const b = was.get(s); if (b && b.at !== s.at) { moved++; expect(t - b.quiet).toBeGreaterThanOrEqual(HUSH - 0.11); } was.set(s, { at: s.at, quiet: s.on ? t : b && b.at === s.at && b.quiet < t ? (b as { quiet: number; on?: boolean }).quiet : t }); } }
      expect(moved).toBeGreaterThan(5);
    }
  });
  it('comes along when you walk off: some of it is always near you', () => {
    for (const h of Object.values(HABITS)) { const a = createAround(h, meadow, mulberry32(9)); let none = 0, all = 0; for (let t = 0; t < 600; t += 0.25) { const here = { x: t * 4, y: 4.7, z: 0 }; a.step(here, t); all++; if (!a.spots.some((s) => s.on && off(s.at, here) < h.leaves)) none++; } expect(none / all).toBeLessThan(0.1); }
  });
  it('is louder the nearer you are, up to a point', () => { expect(nearness(3, 6)).toBe(1); expect(nearness(12, 6)).toBe(0.5); expect(nearness(24, 6)).toBe(0.25); });
  it('leaves seconds out of a recording without a click', () => {
    const rate = 1000, d = Float32Array.from({ length: 5000 }, (_, i) => (i >= 2000 && i < 3000 ? 1 : 0.1)), cut = without(d, rate, 1.9, 3.1, 0.2); expect(cut).toHaveLength(3600);
    expect(Math.max(...cut)).toBeLessThan(1); for (let i = 1; i < cut.length; i++) expect(Math.abs(cut[i] - cut[i - 1])).toBeLessThan(0.05);
  });
});
describe('a shot outdoors', () => {
  const rate = 8000, [l, r] = echoes(rate, mulberry32(1)), power = (d: Float32Array, a: number, b: number) => d.subarray(Math.floor(a * rate), Math.floor(b * rate)).reduce((m, v) => m + v * v, 0);
  it('has nothing ringing round it, only the hills a moment later', () => { expect(power(l, 0, SLOPES[0].at - 0.01) + power(r, 0, SLOPES[0].at - 0.01)).toBe(0); expect(power(l, 0.3, 0.6) + power(r, 0.3, 0.6)).toBeGreaterThan(power(l, 1.4, 2.5) + power(r, 1.4, 2.5)); });
  it('comes back from one side and then from the other', () => { expect(power(l, 0.34, 0.56)).toBeGreaterThan(1.5 * power(r, 0.34, 0.56)); expect(power(r, 0.97, 1.4)).toBeLessThan(power(l, 0.97, 1.4)); expect(l.every(Number.isFinite)).toBe(true); });
  it('makes the pistol the quiet one', () => { for (const g of ['pump', 'shotgun', 'rifle'] as const) expect(LOUD.pistol).toBeLessThan(0.6 * LOUD[g]); });
});
