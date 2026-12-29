import { describe, expect, it } from 'vitest';
import { OPEN, PLOTS } from '../src/world/concrete';
import { doorsOf } from '../src/world/doors';
import { insideOf } from '../src/world/inside';
import { BEAT, CLIMB, bang, stand, waysOf } from '../src/world/ways';
import { CLOSE, LANDS, OVER, beating, climbing, depth, drawn, gapAt, hasGap, nextBlow, place, type Blow } from '../src/zombie/breakin';

const insides = OPEN.map((o) => insideOf(PLOTS[o.plot], o.plan, () => 0)), ways = waysOf(insides, doorsOf(insides)), BLOWS: Blow[] = ['both', 'left', 'right', 'body', 'grab'];

describe('beating on a door', () => {
  it('is drawn back first, lands when the blow counts, and runs on into the next', () => { expect(drawn(0.3)).toBeCloseTo(1); expect(drawn(LANDS)).toBeCloseTo(0); expect(drawn(0)).toBeCloseTo(drawn(BEAT)); });
  it('puts at least one hand on the wood, and none through it unless there is a gap', () => {
    for (const b of BLOWS) for (let t = 0; t <= BEAT; t += 0.02) { const p = beating(b, t, 0.5, 1.3); if (b !== 'grab') expect(Math.max(p.left.a, p.right.a)).toBeLessThanOrEqual(0.5); else if (Math.abs(t - LANDS) < 0.01) expect(p.right.a).toBeGreaterThan(0.8); }
    for (const b of BLOWS) { const p = beating(b, LANDS, 0.5, 1.3); expect(Math.max(p.left.a, p.right.a)).toBeGreaterThan(0.45); }
  });
  it('only reaches through a window that has a gap', () => {
    const w = { ...ways.find((k) => !k.door)!, glass: false, boards: 2 }; expect(hasGap(w)).toBe(true); expect(hasGap({ ...w, boards: 3 })).toBe(false); expect(hasGap({ ...w, glass: true })).toBe(false); expect(gapAt(w)).toBeCloseTo((w.hole.y0 + w.hole.y1) / 2);
    let was: Blow = 'left'; const seen = new Set<Blow>(); for (let i = 0; i < 400; i++) { was = nextBlow(() => ((i * 7919) % 997) / 997, false, was); seen.add(was); } expect(seen.has('grab')).toBe(false); expect(seen.size).toBeGreaterThan(2);
  });
  it('is done from near enough to reach it, on both sides', () => {
    for (const w of ways) for (const out of [true, false]) { const far = CLOSE + depth(w, out); expect(far).toBeGreaterThan(0.3); expect(far).toBeLessThan(0.65); const p = place(w, out, 0, OVER), q = stand(w, out); expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1e-6); }
    const w = ways.find((k) => !k.door && k.glass)!; bang(w); expect(w.glass).toBe(false);
  });
});
describe('climbing in at a window', () => {
  const cases = [[0, 0.9, 0], [-0.6, 0.9, 0], [0, 1.4, 0.1], [0.1, 0.6, 0]];
  it('takes nothing through the wall under the sill', () => {
    for (const [o, s, i] of cases) for (let k = 0; k <= 1; k += 0.004) { const c = climbing(k, o, s, i); for (const [p, spare] of [[c.hips, 0.08], [c.lead, 0], [c.drag, 0], [c.hands, -0.02]] as const) if (Math.abs(p.x) < 0.1) expect(p.y, `${k}`).toBeGreaterThan(s + spare); }
  });
  it('starts on its feet outside, lies over the sill, and ends on its feet inside', () => {
    const a = climbing(0, -0.3, 0.9, 0), m = climbing(0.5, -0.3, 0.9, 0), b = climbing(1, -0.3, 0.9, 0); expect(a.lead.y).toBeCloseTo(-0.3); expect(b.lead.y).toBeCloseTo(0); expect(a.hips.x).toBeCloseTo(-0.66); expect(b.hips.x).toBeCloseTo(0.66); expect(m.pitch).toBeGreaterThan(1.3); expect(b.pitch).toBeLessThan(0.6);
  });
  it('never jumps', () => { const dt = 1 / 60 / CLIMB; let was = climbing(0, 0, 0.9, 0); for (let k = dt; k <= 1; k += dt) { const now = climbing(k, 0, 0.9, 0); for (const p of ['hips', 'lead', 'drag', 'hands'] as const) expect(Math.hypot(now[p].x - was[p].x, now[p].y - was[p].y), `${p} ${k}`).toBeLessThan(0.09); was = now; } });
});
