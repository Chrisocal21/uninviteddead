/** The other player at a prep table: what you see of their work. */
import { describe, expect, it } from 'vitest';
import { workAt } from '../src/camp/prepShare';

const tables = [{ x: 0, y: 1, z: 0, yaw: 0 }, { x: 3, y: 1, z: 0, yaw: 1 }], here = { x: 2.2, z: 0.5 };
describe('work at a prep table', () => {
  it('is on the table they stand at, as far as they are', () => { expect(workAt(tables, here, { id: 'grind', n: 3 }, 0.6, { how: 'crank', k: 0.5 })).toEqual({ at: tables[1], id: 'grind', k: 0.6, n: 3, beat: expect.closeTo(0.5) }); });
  it('shows nothing when they do something else, or stand at no table', () => {
    for (const [who, prep, k, deed] of [[here, null, 0.6, { how: 'crank', k: 0.5 }], [here, { id: 'grind', n: 3 }, 0.6, { how: 'slice', k: 0.5 }], [here, { id: 'grind', n: 3 }, null, { how: 'crank', k: 0.5 }], [here, { id: 'grind', n: 3 }, 0.6, null], [{ x: 9, z: 9 }, { id: 'grind', n: 3 }, 0.6, { how: 'crank', k: 0.5 }]] as const) expect(workAt(tables, who, prep, k, deed)).toBeNull();
  });
  it('keeps the hand in its round between the first and the last moment', () => { const beat = (k: number) => workAt(tables, here, { id: 'crush', n: 1 }, 0.2, { how: 'pound', k })!.beat; expect(beat(0.1)).toBe(0); expect(beat(0.7)).toBeCloseTo(1); expect(beat(1)).toBe(1); });
});
