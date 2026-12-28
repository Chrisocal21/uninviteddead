import { describe, expect, it } from 'vitest';
import { AGAIN, FIRST, Progress, STEPS, readTimes, type Step } from '../src/loading';

const steps = Object.keys(STEPS) as Step[];
describe('the loading bar', () => {
  it('only goes forward, and never reaches the end by itself', () => {
    for (const times of [FIRST, AGAIN]) {
      const p = new Progress(times); let last = 0;
      for (const s of steps) for (const f of [0, 0.5, 1]) { const go = p.at(s, f)!; expect(go.from).toBeGreaterThanOrEqual(last - 1e-9); expect(go.to).toBeGreaterThanOrEqual(go.from); expect(go.to).toBeLessThanOrEqual(1); last = go.from; }
      expect(last).toBeCloseTo(1);
    }
  });
  it('ignores news from a step that is over', () => { const p = new Progress(FIRST); p.at('trees', 0.5); expect(p.at('shape')).toBeNull(); expect(p.at('trees', 0.2)).toBeNull(); expect(p.at('trees', 0.6)).not.toBeNull(); });
  it('gives a slow step more of the bar', () => { const p = new Progress({ ...AGAIN, start: 1, textures: 9 }), a = p.at('start', 1)!.from, b = p.at('textures', 1)!.from; expect(b - a).toBeCloseTo(9 * a); });
  it('trusts only a whole set of saved times', () => { expect(readTimes(null)).toBeNull(); expect(readTimes('made')).toBeNull(); expect(readTimes({ start: 1 })).toBeNull(); expect(readTimes({ ...AGAIN, town: null })).toBeNull(); expect(readTimes({ ...AGAIN })).toEqual(AGAIN); });
});
