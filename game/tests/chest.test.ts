import { describe, expect, it } from 'vitest';
import { ITEM_IDS } from '../src/loot/loot';
import { LID, ROOM, layOut, lidAt, longOf, shown } from '../src/world/chest';

describe('a chest lid', () => {
  it('starts shut, goes up without a jump, and stays up', () => {
    expect(lidAt(0)).toBe(0); expect(lidAt(-1)).toBe(0); let was = 0;
    for (let t = 0; t < 4; t += 1 / 240) { const now = lidAt(t); expect(Math.abs(now - was)).toBeLessThan(0.03); expect(now).toBeLessThanOrEqual(LID.open); was = now; }
    expect(lidAt(4)).toBeCloseTo(LID.open, 3); expect(lidAt(1e6)).toBeCloseTo(LID.open);
  });
  it('is all the way up before the search is over', () => expect(lidAt(0.95)).toBeGreaterThan(LID.open - 0.1));
});
describe('what lies in a chest', () => {
  it('fits everything there is, on its own', () => { for (const id of ITEM_IDS) if (id !== 'plank') expect(longOf(id), id).toBeLessThanOrEqual(ROOM.long); });
  it('shows nothing for nothing, and never a heap', () => { expect(shown({ id: 'beans', n: 0 })).toBe(0); expect(shown({ id: 'beans', n: 2 })).toBe(2); expect(shown({ id: 'water', n: 9 })).toBe(3); expect(shown({ id: 'rounds', n: 8 })).toBe(1); });
  it('lays things side by side inside the walls, never through each other', () => {
    const sizes = [[0.38, 0.03, 0.16], [0.2, 0.03, 0.05], [0.08, 0.11, 0.08], [0.08, 0.11, 0.08], [0.21, 0.07, 0.07], [0.32, 0.06, 0.24], [0.11, 0.05, 0.08], [0.3, 0.06, 0.25]].map(([x, y, z]) => ({ x, y, z })), at = layOut(sizes);
    at.forEach((a, i) => {
      const s = sizes[i]; expect(Math.abs(a.x) + s.x / 2).toBeLessThanOrEqual(ROOM.long / 2 + 1e-9); expect(Math.abs(a.z) + s.z / 2).toBeLessThanOrEqual(ROOM.deep / 2 + 1e-9);
      at.slice(0, i).forEach((b, j) => { const o = sizes[j]; expect(Math.abs(a.x - b.x) >= (s.x + o.x) / 2 - 1e-9 || Math.abs(a.z - b.z) >= (s.z + o.z) / 2 - 1e-9 || a.y >= b.y + o.y - 1e-9 || b.y >= a.y + s.y - 1e-9).toBe(true); });
    });
  });
});
