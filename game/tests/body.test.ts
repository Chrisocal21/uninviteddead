import { describe, expect, it } from 'vitest';
import { PARTS, Ragdoll, type Floor, type Part } from '../src/body/ragdoll';
import { knock } from '../src/car/drive';
import type { Vec } from '../src/gun/cast';
import { gait, lurch, roundOf, styleOf } from '../src/zombie/gait';

/** Somebody standing at (0, 0) facing +z, their left at +x. */
const standing = (): Record<Part, Vec> => {
  const mid: Partial<Record<Part, Vec>> = { waist: { x: 0, y: 1.13, z: 0 }, neck: { x: 0, y: 1.47, z: 0 }, head: { x: 0, y: 1.6, z: 0.03 } };
  const sides: Record<string, [number, number, number]> = { hip: [0.1, 0.95, 0], sho: [0.17, 1.42, 0], elb: [0.24, 1.17, -0.02], han: [0.26, 0.92, 0.05], kne: [0.11, 0.54, 0.03], ank: [0.12, 0.12, -0.02], toe: [0.13, 0.05, 0.12] };
  for (const [k, [x, y, z]] of Object.entries(sides)) { mid[`${k}L` as Part] = { x, y, z }; mid[`${k}R` as Part] = { x: -x, y, z }; }
  return mid as Record<Part, Vec>;
};
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const far = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const flat: Floor = { heightAt: () => 0 };
const fall = (floor: Floor, v: Vec, hit?: Vec, fade = 0.4, seconds = 6) => { const d = new Ragdoll(standing(), v, floor, { fade, rnd }); if (hit) d.hit({ x: 0, y: 1.35, z: 0 }, hit); let bent = 0; for (let t = 0; t < seconds; t += 1 / 60) { d.update(1 / 60); bent = Math.max(bent, wrong(d)); } return { d, bent }; };
/** How far a knee is bent the wrong way (m). */
const wrong = (d: Ragdoll) => Math.max(...(['L', 'R'] as const).map((s) => { const h = d.at(`hip${s}`), k = d.at(`kne${s}`), a = d.at(`ank${s}`), { up, fore } = d.facing(false), L = far(h, a), ax = { x: (a.x - h.x) / L, y: (a.y - h.y) / L, z: (a.z - h.z) / L }, down = -(ax.x * up.x + ax.y * up.y + ax.z * up.z), q = (ax.x * fore.x + ax.y * fore.y + ax.z * fore.z) / (1 + down); return down < -0.7 ? 0 : -((k.x - (h.x + a.x) / 2) * (fore.x - (ax.x - up.x) * q) + (k.y - (h.y + a.y) / 2) * (fore.y - (ax.y - up.y) * q) + (k.z - (h.z + a.z) / 2) * (fore.z - (ax.z - up.z) * q)); }));

describe('a falling body', () => {
  const ways: [string, Vec, Vec | undefined][] = [['shot from the front', { x: 0, y: 0, z: 1.4 }, { x: 0, y: 0, z: -2 }], ['shot from behind', { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }], ['a shotgun from the side', { x: 0, y: 0, z: 1 }, { x: 5, y: 0, z: 0 }], ['running', { x: 0, y: 0, z: 4 }, undefined], ['simply dropping', { x: 0, y: 0, z: 0 }, undefined]];
  it.each(ways)('ends up lying still, in one piece: %s', (_, v, hit) => {
    for (let i = 0; i < 6; i++) {
      const { d, bent } = fall(flat, v, hit), was = standing();
      expect(d.still).toBe(true);
      for (const k of ['waist', 'neck', 'head', 'hipL', 'hipR'] as const) expect(d.at(k).y).toBeLessThan(0.45);
      for (const [a, b] of [['hipL', 'kneL'], ['kneR', 'ankR'], ['shoL', 'elbL'], ['neck', 'head'], ['neck', 'waist']] as [Part, Part][]) expect(Math.abs(far(d.at(a), d.at(b)) - far(was[a], was[b]))).toBeLessThan(0.02);
      for (const k of PARTS) { expect(d.at(k).y).toBeGreaterThan(-0.01); expect(Math.hypot(d.at(k).x, d.at(k).z)).toBeLessThan(4.5); }
      expect(bent).toBeLessThan(0.07);
    }
  });
  it('gives at the knees first: it folds, and does not go over like a plank', () => {
    const d = new Ragdoll(standing(), { x: 0, y: 0, z: 0 }, flat, { fade: 0.4, rnd }); d.hit({ x: 0, y: 1.35, z: 0 }, { x: 0, y: 0, z: -1.8 });
    let low = 1; for (let t = 0; t < 1.2; t += 1 / 60) { d.update(1 / 60); const leg = far(d.at('hipL'), d.at('ankL')); if (d.at('waist').y > 0.45) low = Math.min(low, leg / 0.83); }
    expect(low).toBeLessThan(0.8);
  });
  it('goes the way it was pushed', () => { const z = (k: number) => { const { d } = fall(flat, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: k }); return d.at('neck').z; }; expect(z(4)).toBeGreaterThan(0.2); expect(z(-4)).toBeLessThan(-0.2); });
  it('lies along a slope and stays out of walls', () => {
    const slope = (_: number, z: number) => z * 0.4, a = fall({ heightAt: slope }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }).d;
    for (const k of PARTS) { const p = a.at(k); expect(p.y).toBeGreaterThan(slope(p.x, p.z) - 0.03); expect(p.y).toBeLessThan(slope(p.x, p.z) + 0.55); }
    const b = fall({ heightAt: () => 0, push: (x, z, r) => (z > 0.4 - r ? { x, z: 0.4 - r } : null) }, { x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: 4 }).d;
    for (const k of PARTS) expect(b.at(k).z).toBeLessThan(0.45);
  });
  it('is thrown a long way by a vehicle', () => { const d = new Ragdoll(standing(), { x: 0, y: 0, z: 0 }, flat, { fade: 0.4, rnd }); d.throw({ x: 0, y: 3, z: 10 }); for (let t = 0; t < 7; t += 1 / 60) d.update(1 / 60); expect(d.at('waist').z).toBeGreaterThan(3); expect(d.at('waist').y).toBeLessThan(0.5); });
});

describe('the shamble', () => {
  it('leaves a foot where it is planted, and always has one down', () => {
    for (let n = 0; n < 5; n++) {
      const s = styleOf(rnd), round = roundOf(s, 1.5), e = 1e-4;
      for (let t = 0; t < 2; t += 0.013) {
        const a = gait(t, round, s), b = gait(t + e, round, s);
        for (const k of ['good', 'bad'] as const) if (a[k].down && b[k].down) expect((b[k].ahead - a[k].ahead) / e).toBeCloseTo(-round, 3);
        expect(a.good.down || a.bad.down).toBe(true);
      }
    }
  });
  it('limps: the bad foot is down for less of the time, hardly leaves the ground, and the pace is uneven', () => {
    const s = { ...styleOf(rnd), drag: 1 }, down = { good: 0, bad: 0 }, up = { good: 0, bad: 0 }, pace: number[] = [];
    for (let t = 0; t < 1; t += 0.01) { const p = gait(t, 1, s); for (const k of ['good', 'bad'] as const) { down[k] += Number(p[k].down); up[k] = Math.max(up[k], p[k].up); } pace.push(lurch(t, s)); }
    expect(down.bad).toBeLessThan(down.good * 0.8); expect(up.bad).toBeLessThan(up.good * 0.3); expect(Math.max(...pace) / Math.min(...pace)).toBeGreaterThan(1.8);
  });
});

describe('a body the truck hits', () => {
  it.each([4, 9, 16, 26])('tumbles through the air at %i m/s, and still ends up lying in one piece', (speed) => {
    for (const x of [0, 0.8]) {
      const { v, spin } = knock({ x: 0, z: -2, yaw: 0 }, 0, speed, x, 0), d = new Ragdoll(standing(), { x: 0, y: 0, z: 0 }, flat, { fade: 0.4, rnd }), was = standing(); d.throw(v, spin);
      let high = 0, upside = 0; for (let t = 0; t < 7.1; t += 1 / 60) { d.update(1 / 60); high = Math.max(high, d.at('waist').y); upside = Math.max(upside, d.at('hipL').y - d.at('neck').y); }
      expect(d.still).toBe(true); expect(d.at('waist').y).toBeLessThan(0.45);
      if (speed > 8) { expect(high).toBeGreaterThan(1.6); expect(high).toBeLessThan(4); expect(upside).toBeGreaterThan(0.2); }
      for (const [a, b] of [['hipL', 'kneL'], ['kneR', 'ankR'], ['shoL', 'elbL'], ['neck', 'head']] as [Part, Part][]) expect(Math.abs(far(d.at(a), d.at(b)) - far(was[a], was[b]))).toBeLessThan(0.05);
    }
  });
});
