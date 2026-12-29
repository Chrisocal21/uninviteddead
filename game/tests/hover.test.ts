import { describe, expect, it } from 'vitest';
import { FreeFly } from '../src/land/camera/freefly';
import { LIFT, lands } from '../src/player/hover';
import { ALL, restore, standard } from '../src/player/keys';
import { EYE } from '../src/player/walker';

const flat = { heightAt: () => 0, isWater: () => false, waterLevelAt: () => NaN, trunksNear: () => [], inside: () => true };
const fly = (f: FreeFly, y: number, z = 0, most = 20) => { for (let t = 0; t < most; t += 1 / 60) { f.update(1 / 60, { move: { x: 0, y, z }, look: { yaw: 0, pitch: 0 }, fast: false, toggleWalk: false }, flat); if (lands({ eye: f.pos.y, rise: f.vel.y, floor: 0, deep: false })) return t; } return null; };
describe('flying from the mod menu', () => {
  it('hovers where you left it, and goes up', () => { const f = new FreeFly({ x: 0, y: EYE + LIFT, z: 0 }, 0, 0); expect(fly(f, 0)).toBeNull(); expect(f.pos.y).toBeCloseTo(EYE + LIFT); expect(fly(f, 1, 0, 2)).toBeNull(); expect(f.pos.y).toBeGreaterThan(20); });
  it('is over once you touch the ground, going down or flying into it', () => { expect(fly(new FreeFly({ x: 0, y: 30, z: 0 }, 0, 0), -1)).not.toBeNull(); expect(fly(new FreeFly({ x: 0, y: 30, z: 0 }, 0, -0.6), 0, 1)).not.toBeNull(); });
  it('goes on over deep water, and on the way up', () => { expect(lands({ eye: EYE, rise: -1, floor: 0, deep: true })).toBe(false); expect(lands({ eye: EYE, rise: 3, floor: 0, deep: false })).toBe(false); });
  it('has no key any more, whatever was saved', () => { expect(ALL).not.toContain('fly'); expect(restore({ ...standard(), fly: ['KeyF', ''] })).not.toHaveProperty('fly'); });
});
