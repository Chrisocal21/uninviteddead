import { describe, expect, it } from 'vitest';
import { AGAIN, FIRST, Progress, STEPS, nextTimes, pace, readTimes, ticks, type Step } from '../src/loading';

const steps = Object.keys(STEPS) as Step[];
describe('the loading bar', () => {
  it('only goes forward, and never reaches the end by itself', () => {
    for (const times of [FIRST, AGAIN]) {
      const p = new Progress(times); let last = 0;
      for (const s of steps) for (const f of [0, 0.5, 1]) { const go = p.at(s, f)!; expect(go.from).toBeGreaterThanOrEqual(last - 1e-9); expect(go.to).toBeGreaterThanOrEqual(go.from); expect(go.to).toBeLessThanOrEqual(1); last = go.from; }
      expect(last).toBeCloseTo(1);
    }
  });
  it('goes on at an even pace, slower and slower if a step takes longer, and never stands still or ends by itself', () => {
    expect(pace(0, 4)).toBe(0); expect(pace(2, 4)).toBeCloseTo(0.5); let last = -1; for (let t = 0; t < 24; t += 0.5) { const k = pace(t, 4); expect(k).toBeGreaterThan(last); expect(k).toBeLessThan(1); last = k; }
  });
  it('shows every whole percent once, in order, from the first one on, and never one that is not there yet', () => {
    const all = ticks(0.123, 0.58, 3); expect(all[0]).toEqual({ t: 0, n: 12 }); expect(all.length).toBeGreaterThan(30); for (let i = 1; i < all.length; i++) { expect(all[i].n).toBeGreaterThan(all[i - 1].n); expect(all[i].t).toBeGreaterThan(all[i - 1].t); } expect(all.at(-1)!.n).toBeLessThan(58); expect(ticks(0.4, 0.4, 1)).toEqual([{ t: 0, n: 40 }]);
  });
  it('learns from a first visit what the next one takes, which finds the land made', () => { const t = nextTimes({ ...FIRST, shape: 3, scatter: 4, rest: 11 }); expect([t.shape, t.scatter, t.rest]).toEqual([0, 0, 11]); expect(readTimes(t)).not.toBeNull(); const own = { ...AGAIN, rest: 7 }; expect(nextTimes(own)).toBe(own); });
  it('ignores news from a step that is over', () => { const p = new Progress(FIRST); p.at('trees', 0.5); expect(p.at('shape')).toBeNull(); expect(p.at('trees', 0.2)).toBeNull(); expect(p.at('trees', 0.6)).not.toBeNull(); });
  it('gives a slow step more of the bar', () => { const p = new Progress({ ...AGAIN, start: 1, textures: 9 }), a = p.at('start', 1)!.from, b = p.at('textures', 1)!.from; expect(b - a).toBeCloseTo(9 * a); });
  it('trusts only a whole set of saved times', () => { expect(readTimes(null)).toBeNull(); expect(readTimes('made')).toBeNull(); expect(readTimes({ start: 1 })).toBeNull(); expect(readTimes({ ...AGAIN, town: null })).toBeNull(); expect(readTimes({ ...AGAIN })).toEqual(AGAIN); });
});
