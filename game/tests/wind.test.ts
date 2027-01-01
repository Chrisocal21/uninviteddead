import { expect, it } from 'vitest';
import { createWind, updateWind } from '../src/land/plants/wind';

it('is calm most of the time, and now and then a gust comes and settles', () => {
  for (const seed of [1, 7, 42]) {
    const w = createWind(), all: number[] = []; for (let t = 0; t < 1200; t += 0.1) { updateWind(w, 0.1, seed); all.push(w.strength); }
    expect(all.filter((s) => s < 0.14).length / all.length).toBeGreaterThan(0.75); let gusts = 0; for (let i = 1; i < all.length; i++) { if (all[i] >= 0.4 && all[i - 1] < 0.4) gusts++; expect(Math.abs(all[i] - all[i - 1])).toBeLessThan(0.09); }
    expect(gusts).toBeGreaterThan(15); expect(gusts).toBeLessThan(30);
  }
});
