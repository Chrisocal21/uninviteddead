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
      expect(bent).toBeLessThan(0.08);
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

describe('it falls like a person, not like a doll', () => {
  const D = 180 / Math.PI, dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z, cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
  /** How far the back is arched and the chest turned on the hips, in degrees, and how far the head hangs back. */
  const bends = (d: Ragdoll) => { const h = d.facing(false), r = d.facing(true), a = cross(h.up, h.fore), b = cross(r.up, r.fore), m = { x: h.up.x + r.up.x, y: h.up.y + r.up.y, z: h.up.z + r.up.z }, L = Math.hypot(m.x, m.y, m.z) || 1, ax = { x: m.x / L, y: m.y / L, z: m.z / L }, n = { x: d.at('head').x - d.at('neck').x, y: d.at('head').y - d.at('neck').y, z: d.at('head').z - d.at('neck').z }; return { arch: -Math.atan2(dot(r.up, h.fore), dot(r.up, h.up)) * D, turn: Math.abs(Math.atan2(dot(cross(a, b), ax), dot(a, b) - dot(a, ax) * dot(b, ax))) * D, back: -Math.atan2(dot(n, r.fore), dot(n, r.up)) * D }; };
  const hits: [string, Vec, Vec | null, Vec, number][] = [['chest', { x: 0.05, y: 1.3, z: 0 }, { x: 0, y: 0, z: -1.8 }, { x: 0, y: 0, z: 0.6 }, 0.45], ['head', { x: 0, y: 1.62, z: 0 }, { x: 0, y: 0, z: -1.8 }, { x: 0, y: 0, z: 0.6 }, 0.1], ['leg', { x: 0.11, y: 0.55, z: 0 }, { x: 0, y: 0, z: -1.8 }, { x: 0, y: 0, z: 0.6 }, 0.45], ['from behind', { x: 0, y: 1.3, z: 0 }, { x: 0, y: 0, z: 3.2 }, { x: 0, y: 0, z: 0.6 }, 0.45], ['from the side', { x: 0, y: 1.3, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 0, y: 0, z: 0.6 }, 0.45], ['nothing', { x: 0, y: 0, z: 0 }, null, { x: 0, y: 0, z: 0.2 }, 0.4]];
  const drop = (at: Vec, hit: Vec | null, v: Vec, fade: number) => { const d = new Ragdoll(standing(), v, flat, { fade, rnd }); if (hit) d.hit(at, hit); return d; };
  it.each(hits)('the back, the chest and the head stop where a person’s do, all the way down: %s', (_, at, hit, v, fade) => {
    for (let i = 0; i < 25; i++) { const d = drop(at, hit, v, fade); for (let t = 0; t < 4 && !d.still; t += 1 / 60) { d.update(1 / 60); const b = bends(d); expect(b.arch).toBeLessThan(27); expect(b.turn).toBeLessThan(54); expect(b.back).toBeLessThan(44); } }
  });
  it.each(hits)('takes its time to go down, never comes up again, and ends with nothing up in the air: %s', (_, at, hit, v, fade) => {
    const down: number[] = []; let odd = 0;
    for (let i = 0; i < 40; i++) {
      const d = drop(at, hit, v, fade); let low = 9, up = 0, when = 9; for (let t = 0; t < 7.2 && !d.still; t += 1 / 60) { d.update(1 / 60); const y = d.at('waist').y; low = Math.min(low, y); up = Math.max(up, y - low); if (when > 8 && y < 0.35) when = t; }
      expect(up).toBeLessThan(0.3); expect(d.still).toBe(true); expect(d.at('neck').y).toBeLessThan(0.45); down.push(when); if (PARTS.some((k) => d.at(k).y > 0.46)) odd++; // on its side a shoulder is 0.43 up
    }
    down.sort((a, b) => a - b); expect(down[0]).toBeGreaterThan(0.36); expect(down[20]).toBeGreaterThan(0.44); expect(down[39]).toBeLessThan(1.9); expect(odd).toBeLessThanOrEqual(1);
  });
  it.each(hits)('the hips stay the right way round between the back and the legs, and nobody ends in a split: %s', (_, at, hit, v, fade) => {
    let split = 0;
    for (let i = 0; i < 25; i++) {
      const d = drop(at, hit, v, fade), thigh = (s: 'L' | 'R') => { const f = d.facing(false), a = d.at(`hip${s}`), b = d.at(`kne${s}`), q = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }; return Math.atan2(dot(q, f.fore), -dot(q, f.up)) * D; };
      for (let t = 0; t < 7.2 && !d.still; t += 1 / 60) { d.update(1 / 60); if (t > 0.1) for (const s of ['L', 'R'] as const) expect(thigh(s)).toBeGreaterThan(-48); } for (const s of ['L', 'R'] as const) { expect(thigh(s)).toBeGreaterThan(-26); expect(thigh(s)).toBeLessThan(135); }
      const l = { x: d.at('ankL').x - d.at('hipL').x, y: d.at('ankL').y - d.at('hipL').y, z: d.at('ankL').z - d.at('hipL').z }, r = { x: d.at('ankR').x - d.at('hipR').x, y: d.at('ankR').y - d.at('hipR').y, z: d.at('ankR').z - d.at('hipR').z }; if (dot(l, r) / Math.sqrt(dot(l, l) * dot(r, r)) < Math.cos(75 / D)) split++;
    }
    expect(split).toBeLessThanOrEqual(3);
  });
  it.each(hits)('the chest only goes down, and does not swing up again on the way: %s', (_, at, hit, v, fade) => {
    let odd = 0; for (let i = 0; i < 40; i++) { const d = drop(at, hit, v, fade); let low = 9, up = 0; for (let t = 0; t < 5 && !d.still; t += 1 / 60) { d.update(1 / 60); const { y } = d.at('neck'); low = Math.min(low, y); up = Math.max(up, y - low); } expect(up).toBeLessThan(0.34); if (up > 0.12) odd++; } expect(odd).toBeLessThanOrEqual(3);
  });
  it.each([0.35, -0.35])('lies down on a slope as well (%s), on it and not in it, and stays there', (slope) => {
    for (let i = 0; i < 25; i++) { const at = (_: number, z: number) => z * slope, d = new Ragdoll(standing(), { x: 0, y: 0, z: 0.6 }, { heightAt: at }, { fade: 0.45, rnd }); d.hit({ x: 0.03, y: 1.3, z: 0 }, { x: 0, y: 0, z: -1.8 }); for (let t = 0; t < 7.2 && !d.still; t += 1 / 60) d.update(1 / 60); expect(d.still).toBe(true); for (const k of PARTS) { const p = d.at(k), high = p.y - at(p.x, p.z); expect(high, k).toBeGreaterThan(0.02); expect(high, k).toBeLessThan(0.55); } expect(Math.hypot(d.at('waist').x, d.at('waist').z)).toBeLessThan(4); }
  });
  it('slides down a wall, and never into it', () => { for (let i = 0; i < 25; i++) { const d = new Ragdoll(standing(), { x: 0, y: 0, z: 0.3 }, { heightAt: () => 0, push: (x, z, r) => (x < -0.4 + r ? { x: -0.4 + r, z } : null) }, { fade: 0.45, rnd }); d.hit({ x: 0, y: 1.3, z: 0.03 }, { x: -1.8, y: 0, z: 0 }); for (let t = 0; t < 7.2 && !d.still; t += 1 / 60) { d.update(1 / 60); for (const k of PARTS) expect(d.at(k).x, k).toBeGreaterThan(-0.42); } expect(d.still).toBe(true); expect(d.at('neck').y).toBeLessThan(0.5); } });
  it('a crowd does not drop in the same way', () => { const ways = new Set<string>(), lie = { back: 0, front: 0 }; for (let i = 0; i < 60; i++) { const d = drop({ x: 0, y: 1.3, z: 0 }, { x: 0, y: 0, z: -1.8 }, { x: 0, y: 0, z: 0.6 }, 0.45); ways.add(d.way.name); for (let t = 0; t < 5 && !d.still; t += 1 / 60) d.update(1 / 60); lie[d.facing(true).fore.y > 0 ? 'back' : 'front']++; } expect(ways.size).toBeGreaterThan(2); expect(lie.back).toBeGreaterThan(20); expect(lie.front).toBeGreaterThan(1); });
  it('a leg that is hit goes first', () => { for (const side of [1, -1]) { let first = 0; for (let i = 0; i < 20; i++) { const d = drop({ x: 0.11 * side, y: 0.55, z: 0 }, { x: 0, y: 0, z: -1.8 }, { x: 0, y: 0, z: 0 }, 0.45); for (let t = 0; t < 0.25; t += 1 / 60) d.update(1 / 60); const leg = (s: 'L' | 'R') => far(d.at(`hip${s}`), d.at(`ank${s}`)); if (side > 0 ? leg('L') < leg('R') : leg('R') < leg('L')) first++; } expect(first).toBeGreaterThan(17); } });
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
