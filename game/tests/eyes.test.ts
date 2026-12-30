import { describe, expect, it } from 'vitest';
import { EYES, Eyes, HEAD, toward } from '../src/player/eyes';

const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('living eyes', () => {
  it('blink every few seconds, quickly, and open again', () => {
    const e = new Eyes(dice(5)); let blinks = 0, shut = false, long = 0, longest = 0;
    for (let i = 0; i < 60 * 60; i++) { const g = e.update(1 / 60, null); const now = g.shut > 0.5; if (now && !shut) blinks++; long = now ? long + 1 / 60 : 0; longest = Math.max(longest, long); shut = now; }
    expect(blinks).toBeGreaterThan(9); expect(blinks).toBeLessThan(32); expect(longest).toBeLessThan(0.25);
  });
  it('never turn further than eyes can', () => {
    const e = new Eyes(dice(9));
    for (let i = 0; i < 900; i++) { const g = e.update(1 / 30, { yaw: 3, pitch: -3 }); expect(Math.abs(g.yaw)).toBeLessThanOrEqual(EYES.yaw + 1e-9); expect(Math.abs(g.pitch)).toBeLessThanOrEqual(EYES.pitch + 1e-9); }
    expect(e.gaze.yaw).toBeCloseTo(EYES.yaw, 2);
  });
  it('rest on what they look at, almost still', () => {
    const e = new Eyes(dice(3)); for (let i = 0; i < 60; i++) e.update(1 / 60, { yaw: 0.2, pitch: 0.1 });
    for (let i = 0; i < 600; i++) { const g = e.update(1 / 60, { yaw: 0.2, pitch: 0.1 }); expect(Math.abs(g.yaw - 0.2)).toBeLessThan(0.03); expect(Math.abs(g.pitch - 0.1)).toBeLessThan(0.03); }
  });
  it('close in sleep and open after it', () => {
    const e = new Eyes(dice(7)); for (let i = 0; i < 60; i++) e.update(1 / 60, null, true); expect(e.gaze.shut).toBe(1);
    for (let i = 0; i < 20; i++) e.update(1 / 60, null); expect(e.gaze.shut).toBe(0);
  });
});

describe('looking at something', () => {
  const me = { x: 0, y: 1.6, z: 0 };
  it('is to the left when it stands on the left', () => { const a = toward(0, me, { x: -2, y: 1.6, z: -2 })!; expect(a.yaw).toBeCloseTo(Math.PI / 4); expect(a.pitch).toBeCloseTo(0); });
  it('is up when it is higher', () => { expect(toward(0, me, { x: 0, y: 3.6, z: -2 })!.pitch).toBeCloseTo(Math.PI / 4); });
  it('does not happen behind their back', () => { expect(toward(0, me, { x: 0.1, y: 1.6, z: 3 })).toBeNull(); expect(toward(Math.PI, me, { x: 0, y: 1.6, z: 3 })!.yaw).toBeCloseTo(0); expect(HEAD.behind).toBeLessThan(Math.PI); });
});
