/** The places you can be in: each is a square of real land with its own streets. Roads lead from one to the next. Pure rules. */
import { OURS } from './names';

export type PlaceId = 'concrete' | 'rockport';
/**
 * Metres east and south of the middle of Concrete, on the big map. `size`: how far across the land is that you can walk (m), an odd number of 64 m tiles.
 * This is the one spot that says how big a place is: everything else asks here, or asks its land.
 */
export const TOWNS: Record<PlaceId, { name: string; x: number; z: number; size: number }> = { concrete: { name: OURS.Concrete, x: 0, z: 0, size: 2752 }, rockport: { name: OURS.Rockport, x: 11100, z: 5900, size: 1600 } };
/** From the middle of a place to its edge (m). */
export const halfOf = (p: PlaceId) => TOWNS[p].size / 2;
/** As far out as anything can be in any of them (m): for what comes in from a save or from the other player where nobody says which place it is about. */
export const FURTHEST = Math.max(...(Object.keys(TOWNS) as PlaceId[]).map(halfOf));
/** From the middle to the edge of the land every place began with (m). What was laid out then, in one row of dice for all of it, keeps to that edge however far the land goes on: with a wider one every car, bush and branch in town would move. */
export const BEGAN = 800;
/** How far from the middle anybody could get while the land ended there (m): at 12 m from the edge you are turned back. Nothing of an old save is further out, so nothing new stands, and no ground moves, inside of this. */
export const REACHED = BEGAN - 12;
export const placeOf = (v: unknown): PlaceId => (typeof v === 'string' && Object.hasOwn(TOWNS, v) ? (v as PlaceId) : 'concrete');
/** `x`, `z`: where the road leaves the land. `arrive`: where a truck coming in by it stands, in its own lane, and which way it faces. `km`: how far it is. */
export type Gate = { to: PlaceId; x: number; z: number; arrive: { x: number; z: number; yaw: number }; km: number };
export const GATES: Record<PlaceId, Gate[]> = {
  concrete: [{ to: 'rockport', x: 1364, z: 675.7, arrive: { x: 1311.7, z: 658.4, yaw: -1.829 }, km: 12 }],
  rockport: [{ to: 'concrete', x: -788, z: -201, arrive: { x: -735, z: -208, yaw: 1.755 }, km: 12 }],
};
/** Game hours the way takes at the wheel, and on foot. */
export const DRIVE = 0.25, WALK = 3;
/** This near to where the road leaves, you are on your way (m). From further off you are only told where it goes. */
export const LEAVES = 18, TOLD = 95;
export function gateBy(place: PlaceId, x: number, z: number, reach = LEAVES): Gate | null { return GATES[place].find((g) => Math.hypot(g.x - x, g.z - z) < reach) ?? null; }
