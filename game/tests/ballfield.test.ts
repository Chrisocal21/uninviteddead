import { describe, expect, it } from 'vitest';
import { BASE_LINE, DUGOUT, FIELD, GEAR, HOME, MOUND, SLIDE, STAND, fieldParts, infield } from '../src/world/ballfield';
import { CONCRETE } from '../src/world/concrete';
import { FIXTURES, fixtureSolids, keptFree, spotOf } from '../src/world/own';

const at = (x: number, z: number) => spotOf(HOME, x, z), h = Math.SQRT1_2;
describe('the ball field on Main Street', () => {
  it('lies on the open grass, off the sand court, and leaves the street alone', () => {
    for (const f of FIELD) for (const { points } of fixtureSolids(f, () => 0)) for (const p of points) { expect(p.x).toBeGreaterThan(-283); expect(p.x).toBeLessThan(-190); expect(p.z).toBeGreaterThan(44); expect(p.z).toBeLessThan(134); expect(p.x > -278.5 && p.x < -263.5 && p.z > 63.5 && p.z < 94.5).toBe(false); }
    for (const [x, z] of [[-BASE_LINE * h, BASE_LINE * h], [0, 2 * BASE_LINE * h], [BASE_LINE * h, BASE_LINE * h], [0, MOUND]]) { const p = at(x, z); expect(p.x > -263.5 && p.x < -195 && p.z < 134).toBe(true); }
  });
  it('has nothing solid between the foul lines', () => {
    for (const f of FIELD) if (!['swings', 'slide', 'spinner'].includes(f.what)) for (const { points } of fixtureSolids(f, () => 0)) for (const p of points) { const c = Math.cos(HOME.yaw), s = Math.sin(HOME.yaw), dx = p.x - HOME.x, dz = p.z - HOME.z; expect(dx * s + dz * c).toBeLessThan(Math.abs(dx * c - dz * s) - 1); }
  });
  it('lets you into a dugout at both ends, stand up in it, and be seen through its wire', () => {
    const all = fieldParts('dugout'), fence = all.find((p) => p.wire)!; expect(DUGOUT.way - 0.2).toBeGreaterThan(1.2); expect(fence.w).toBeLessThan(DUGOUT.wide - 2 * 1.5); expect(all.filter((p) => p.w > DUGOUT.wide - 0.1 && p.y0 > 1)[0].y0).toBeGreaterThan(1.9);
    expect(fixtureSolids(FIELD.find((f) => f.what === 'dugout')!, () => 0).filter((s) => s.wire)).toHaveLength(1);
  });
  it('can be climbed: the slide step by step, the stand with a hop', () => {
    expect(SLIDE.deck / SLIDE.steps).toBeLessThanOrEqual(0.25); expect(STAND.first).toBeLessThan(0.6); expect(STAND.rise).toBeLessThan(0.6); expect(GEAR.door).toBeGreaterThan(0.95); expect(GEAR.high).toBeGreaterThan(1.9);
  });
  it('was looked after once: bare earth around the bases, and grass in their middle', () => {
    expect(infield(at(0, 0))).toBe(true); expect(infield(at(0, MOUND))).toBe(true); expect(infield(at(BASE_LINE * h, BASE_LINE * h))).toBe(true); expect(infield(at(5, 12))).toBe(false); expect(infield(at(0, 60))).toBe(false); expect(infield(at(-12, 2))).toBe(false);
  });
});
it('nothing that came up by itself stands in a way in', () => {
  for (const v of CONCRETE.planted ?? []) if (v.grows) expect(keptFree(v)).toBe(false);
  for (const f of FIXTURES) if (f.what !== 'bases') expect(keptFree(f)).toBe(true);
});
