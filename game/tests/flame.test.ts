import { describe, expect, it } from 'vitest';
import { createFlames, fireFlicker, fireSmoke } from '../src/world/flame';

describe('firelight', () => {
  it('has brief dips and keeps the old brightness on average', () => {
    const samples = Array.from({ length: 60000 }, (_, i) => fireFlicker(i / 120));
    expect(Math.min(...samples)).toBeGreaterThan(0.61);
    expect(Math.min(...samples)).toBeLessThan(0.85);
    expect(Math.max(...samples)).toBeLessThan(1.22);
    expect(samples.reduce((sum, n) => sum + n, 0) / samples.length).toBeCloseTo(1, 2);
  });

  it('does not repeat its opening flicker over the next eight seconds', () => {
    const sample = Array.from({ length: 1080 }, (_, i) => fireFlicker(i / 120));
    const start = sample.slice(0, 120);
    for (let offset = 12; offset <= 960; offset++) {
      const change = start.reduce((sum, value, i) => sum + Math.abs(value - sample[offset + i]), 0) / start.length;
      expect(change).toBeGreaterThan(0.03);
    }
  });
});

describe('fire meshes', () => {
  it('shares materials and lets smoke be added separately', () => {
    const fire = createFlames(), a = fire.one(), b = fire.one(), smoke = fireSmoke();
    expect(a.name).toBe('flames');
    expect(a.children).toHaveLength(0);
    expect(a.material).toBe(b.material);
    expect(smoke.material).toBe(fireSmoke().material);
    expect(smoke.material).not.toBe(a.material);
    expect(smoke.castShadow).toBe(false);
  });
});
