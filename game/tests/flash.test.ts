import { describe, expect, it } from 'vitest';
import { FLASH, Flash } from '../src/gun/flash';

describe('the light of a shot', () => {
  it('is all there in the first picture, however slow, and soon gone', () => {
    const f = new Flash(); expect(f.update(0.1)).toBe(0);
    f.fire('pistol', 30, 1); expect(f.update(0.5)).toBeCloseTo(FLASH.pistol); expect(f.update(0.016)).toBe(0);
    f.fire('pistol', 30, 1); const all = Array.from({ length: 8 }, () => f.update(1 / 60)); for (let i = 1; i < 5; i++) expect(all[i]).toBeLessThan(all[i - 1]); expect(all[7]).toBe(0);
  });
  it('is brighter from the shotgun, softer against a wall, and hardly there by day', () => {
    const at = (gun: 'pistol' | 'shotgun', gap: number, dark: number) => { const f = new Flash(); f.fire(gun, gap, dark); return f.update(0.01); };
    expect(at('shotgun', 30, 1)).toBeGreaterThan(at('pistol', 30, 1)); expect(at('pistol', 1, 1)).toBeLessThan(at('pistol', 30, 1) / 3); expect(at('pistol', 30, 0)).toBeLessThan(at('pistol', 30, 1) / 5);
  });
});
