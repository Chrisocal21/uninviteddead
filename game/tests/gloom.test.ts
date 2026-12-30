/** The light and the sky after the outbreak: darker than a fine day, never the same two days running, and never too dark to play. */
import { describe, expect, it } from 'vitest';
import { NEUTRAL_GRADE, gradeCPU, type RGB } from '../src/land/render/grade';
import { moonDirection, moonPhase, sunDirection } from '../src/land/world/clock';
import { BROKEN, CLOSED, gloom, lightingAt } from '../src/land/world/lighting';

const light = (hour: number, heavy: number) => { const l = lightingAt(hour, sunDirection(hour), moonDirection(24 + hour), moonPhase(24 + hour), heavy); return { ...l, air: { ...l.air }, grade: { ...l.grade } }; };
describe('the weather', () => {
  const all = Array.from({ length: 24 * 40 * 4 }, (_, i) => i / 4), heavy = all.map(gloom);
  it('begins on a dark day', () => { for (const h of [0, 8, 9.9]) expect(gloom(h)).toBeCloseTo(0.92); });
  it('stays between the two skies, and drifts slowly', () => { for (let i = 0; i < heavy.length; i++) { expect(heavy[i]).toBeGreaterThanOrEqual(0.2); expect(heavy[i]).toBeLessThanOrEqual(1); if (i) expect(Math.abs(heavy[i] - heavy[i - 1])).toBeLessThan(0.035); } });
  it('is more often dark than light, and brings both', () => { expect(heavy.reduce((a, b) => a + b, 0) / heavy.length).toBeGreaterThan(0.5); expect(Math.min(...heavy)).toBeLessThan(0.35); expect(Math.max(...heavy)).toBeGreaterThan(0.9); });
  it('is the same every time you load', () => { expect(gloom(77.3)).toBe(gloom(77.3)); expect(gloom(-1)).toBeCloseTo(0.92); });
});
describe('the light', () => {
  it('is weaker and the air thicker under a closed sky, and the shade is not', () => { const a = light(12, 0), b = light(12, 1); expect(b.keyIntensity).toBeLessThan(a.keyIntensity); expect(b.fogDensity).toBeGreaterThan(a.fogDensity); expect(b.hemiIntensity).toBeGreaterThan(a.hemiIntensity); });
  it('goes from one sky to the other without a jump', () => { const m = light(12, 0.5).air; for (const k of Object.keys(BROKEN) as (keyof typeof BROKEN)[]) expect(m[k]).toBeCloseTo((BROKEN[k] + CLOSED[k]) / 2); });
  it('keeps the night bright enough to walk in', () => { for (const heavy of [0, 1]) expect(light(23, heavy).exposure * light(23, heavy).hemiIntensity).toBeGreaterThan(1.2); });
});
describe('the colors', () => {
  const vivid = (c: RGB) => Math.max(...c) - Math.min(...c), g = { ...NEUTRAL_GRADE, cool: 0.6 };
  it('fade for grass, trees and sky, and not for blood, brick and fire', () => {
    for (const c of [[0.35, 0.45, 0.15], [0.3, 0.5, 0.85], [0.1, 0.3, 0.2]] as RGB[]) expect(vivid(gradeCPU(c, g)) / vivid(c)).toBeCloseTo(0.6);
    for (const c of [[0.6, 0.1, 0.08], [0.9, 0.5, 0.1]] as RGB[]) expect(vivid(gradeCPU(c, g)) / vivid(c)).toBeCloseTo(1);
  });
  it('do nothing to gray', () => { for (const v of [0, 0.3, 0.8, 1]) for (const x of gradeCPU([v, v, v], g)) expect(x).toBeCloseTo(v); });
});
