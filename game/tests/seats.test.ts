import { describe, expect, it } from 'vitest';
import { furn, thingOf } from '../src/build/furnish';
import { SIT_AT, seatSeen, seatSpots } from '../src/camp/seats';
import { seatOn } from '../src/life/sit';

const open = { floorAt: () => 0, wet: () => false, blocked: () => false }, fire = { x: 10, y: 0, z: 5 };
describe('the seat spots round a fire', () => {
  it('are four, and you look into the fire from each', () => {
    const all = seatSpots(fire, [], open); expect(all).toHaveLength(4);
    for (const s of all) { expect(Math.hypot(s.x - fire.x, s.z - fire.z)).toBeCloseTo(SIT_AT.off); const sat = seatOn(thingOf('log_stool', s), { x: s.x, z: s.z })!, look = { x: -Math.sin(sat.yaw), z: -Math.cos(sat.yaw) }; expect((look.x * (fire.x - s.x) + look.z * (fire.z - s.z)) / SIT_AT.off).toBeGreaterThan(0.98); expect(sat.y).toBeCloseTo(furn('log_stool').y1, 2); }
  });
  it('are gone where something stands, where it is wet or in the way, and where the ground drops', () => {
    const [a, b] = seatSpots(fire, [], open); expect(seatSpots(fire, [{ x: a!.x + 0.2, z: a!.z }], open)).toHaveLength(3); expect(seatSpots(fire, [], { ...open, blocked: (x, z) => Math.hypot(x - b!.x, z - b!.z) < 0.1 })).toHaveLength(3);
    expect(seatSpots(fire, [], { ...open, wet: () => true })).toEqual([]); expect(seatSpots(fire, [], { ...open, floorAt: (x) => (x > fire.x ? -2 : 0) })).toHaveLength(2);
  });
  it('are picked by looking at the ground there', () => {
    const all = seatSpots(fire, [], open), s = all[2]!, eye = { x: s.x, y: 1.6, z: s.z + 1.2 }, l = Math.hypot(1.6, 1.2); expect(seatSeen(all, eye, { x: 0, y: -1.6 / l, z: -1.2 / l })).toBe(s); expect(seatSeen(all, eye, { x: 0, y: 0, z: -1 })).toBeNull(); expect(seatSeen(all, eye, { x: 0, y: -1, z: 0 })).toBeNull();
  });
});
