import { expect, it } from 'vitest';
import { growlOf } from '../src/gun/growl';
import { mulberry32 } from '../src/land/util/rng';

const RATE = 24000;
/** How much of it goes up and down `f` times a second, against how loud it is. */
const beat = (x: Float32Array, f: number) => { let re = 0, im = 0, all = 0; const env: number[] = []; for (let i = 0; i + 240 < x.length; i += 240) { let s = 0; for (let j = 0; j < 240; j++) s += x[i + j] ** 2; env.push(Math.sqrt(s / 240)); } env.forEach((v, i) => { const t = (i * 240) / RATE, w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / env.length); re += v * w * Math.cos(2 * Math.PI * f * t); im += v * w * Math.sin(2 * Math.PI * f * t); all += v * w; }); return Math.hypot(re, im) / all; };
it('is one rough growl: whole, never clipped, and it does not go round like a jump rope', () => {
  for (let s = 1; s < 9; s++) {
    const x = growlOf(RATE, mulberry32(s)); expect(x.length / RATE).toBeGreaterThan(0.85); let top = 0; for (const v of x) { expect(Number.isFinite(v)).toBe(true); top = Math.max(top, Math.abs(v)); } expect(top).toBeCloseTo(0.9, 2);
    expect(Math.abs(x[0])).toBeLessThan(0.01); expect(Math.abs(x[x.length - 1])).toBeLessThan(0.03); for (const f of [4, 5, 6, 8]) expect(beat(x, f), `${s} ${f}`).toBeLessThan(0.2);
  }
});
