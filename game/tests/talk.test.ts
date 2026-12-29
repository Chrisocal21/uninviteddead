import { describe, expect, it } from 'vitest';
import { Hold, doing, type Now } from '../src/friend/talk';

const now: Now = { order: 'follow', down: false, aboard: false, trek: false, trip: null, back: '', looking: false, robbing: false };
describe('what the companion is doing', () => {
  it('is said in a few words, the most pressing first', () => {
    const trip = { went: 1, back: 2, places: 3 };
    expect(doing(now)).toBe('Following you'); expect(doing({ ...now, order: 'wait' })).toBe('Waiting'); expect(doing({ ...now, looking: true, robbing: true })).toBe('Searching near here'); expect(doing({ ...now, robbing: true })).toBe('Going through a body');
    expect(doing({ ...now, trek: true, trip, back: '14:00' })).toBe('Out looking for supplies, back about 14:00'); expect(doing({ ...now, trip: { ...trip, want: 'hammer' }, back: '14:00' })).toBe('Out looking for a hammer, back about 14:00'); expect(doing({ ...now, down: true, trip })).toMatch(/^Down/);
  });
});
describe('a tap or a hold', () => {
  it('waits to see which, and says it once', () => {
    const h = new Hold<string>(0.3); h.start('a'); expect(h.update(0.1, () => true)).toBeNull(); expect(h.update(0.05, () => false)).toEqual({ what: 'a', held: false }); expect(h.update(1, () => false)).toBeNull();
    h.start('a'); h.update(0.2, () => true); expect(h.update(0.2, () => true)).toEqual({ what: 'a', held: true }); expect(h.update(1, () => true)).toBeNull();
    h.start('a'); h.drop(); expect(h.update(1, () => true)).toBeNull();
  });
});
