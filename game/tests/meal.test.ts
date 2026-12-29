import { describe, expect, it } from 'vitest';
import { ITEM_IDS, eaten } from '../src/loot/loot';
import { MEALS, lightIn, motion, mouthful, useFor } from '../src/player/meal';
import { USES } from '../src/player/use';

describe('eating and drinking', () => {
  it('knows how to hold everything you can eat or drink, and nothing else', () => { for (const id of ITEM_IDS) expect(!!MEALS[id], id).toBe(eaten(id)); });
  it('uses the right motion for each thing', () => { expect(useFor('water')).toBe('drink'); expect(useFor('beans')).toBe('eat'); expect(useFor('pills')).toBe('pills'); expect(useFor('kit')).toBe('bandage'); });
  it('starts and ends out of sight', () => { for (const way of ['tip', 'bite'] as const) for (const k of [0, 1]) expect(motion(way, k).up).toBeCloseTo(0); expect(motion('tip', 0.55)).toEqual({ up: 1, over: 1, left: 1 }); });
  it('gets smaller with every bite, and is gone after the third', () => {
    const left = [0.1, 0.3, 0.6, 0.8].map((k) => motion('bite', k).left); expect(left[0]).toBe(1); expect(left[3]).toBe(0); for (let i = 1; i < 4; i++) expect(left[i]).toBeLessThan(left[i - 1]);
  });
  it('makes one sound for each mouthful, at any frame rate', () => {
    for (const [way, s] of [['bite', USES.eat], ['tip', USES.drink]] as const) for (const fps of [15, 60, 144]) { let n = 0, was = 0; for (let t = 1 / fps; t < s; t += 1 / fps) { if (mouthful(way, was, t / s)) n++; was = t / s; } expect(n).toBe(3); }
  });
});
describe('the flashlight in your hand', () => {
  const s = { light: true, gun: 'pistol' as const, use: null, reload: null, climbing: null, down: false, prone: 0, speed: 0 };
  it('is in the left hand, or on a gun that needs both', () => { expect(lightIn(s)).toBe('hand'); expect(lightIn({ ...s, gun: 'shotgun' })).toBe('gun'); expect(lightIn({ ...s, gun: 'hatchet' })).toBe('hand'); expect(lightIn({ ...s, light: false })).toBeNull(); });
  it('makes way when that hand is busy', () => { expect(lightIn({ ...s, reload: 0.4 })).toBeNull(); expect(lightIn({ ...s, use: { what: 'eat', k: 0.5 } })).toBeNull(); expect(lightIn({ ...s, climbing: 0.2 })).toBeNull(); expect(lightIn({ ...s, prone: 1, speed: 1 })).toBeNull(); expect(lightIn({ ...s, gun: 'shotgun', reload: 0.4 })).toBe('gun'); });
});
