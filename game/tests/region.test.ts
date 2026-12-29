import { describe, expect, it } from 'vitest';
import { AREAS, BUILT, NEXT, REGION } from '../src/menu/region';
describe('where the game could grow', () => {
  it('keeps every area on the picture, with room round it', () => { for (const a of AREAS) { expect(a.x - a.r).toBeGreaterThan(REGION.west); expect(a.x + a.r).toBeLessThan(REGION.east); expect(a.z - a.r).toBeGreaterThan(REGION.north); expect(a.z + a.r).toBeLessThan(REGION.south); expect(a.what).toBeTruthy(); } });
  it('starts from what is built, and no two areas have the same middle', () => { expect(AREAS[0]).toMatchObject({ x: 0, z: 0, r: NEXT / 2 }); expect(NEXT).toBeGreaterThan(BUILT); for (const a of AREAS) for (const b of AREAS) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(Math.max(a.r, b.r)); });
});
