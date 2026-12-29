/** The places you can be in: each is a square of real land, 1600 m across, with its own streets. Roads lead from one to the next. Pure rules. */
export type PlaceId = 'concrete' | 'rockport';
/** Metres east and south of the middle of Concrete, on the big map. */
export const TOWNS: Record<PlaceId, { name: string; x: number; z: number }> = { concrete: { name: 'Concrete', x: 0, z: 0 }, rockport: { name: 'Rockport', x: 11100, z: 5900 } };
export const placeOf = (v: unknown): PlaceId => (typeof v === 'string' && Object.hasOwn(TOWNS, v) ? (v as PlaceId) : 'concrete');
/** `x`, `z`: where the road leaves the land. `arrive`: where a truck coming in by it stands, in its own lane, and which way it faces. `km`: how far it is. */
export type Gate = { to: PlaceId; x: number; z: number; arrive: { x: number; z: number; yaw: number }; km: number };
export const GATES: Record<PlaceId, Gate[]> = {
  concrete: [{ to: 'rockport', x: 788, z: 522.5, arrive: { x: 735, z: 506, yaw: -1.827 }, km: 13 }],
  rockport: [{ to: 'concrete', x: -788, z: -201, arrive: { x: -735, z: -208, yaw: 1.755 }, km: 13 }],
};
/** Game hours the way takes at the wheel, and on foot. */
export const DRIVE = 0.25, WALK = 3;
/** This near to where the road leaves, you are on your way (m). From further off you are only told where it goes. */
export const LEAVES = 18, TOLD = 95;
export function gateBy(place: PlaceId, x: number, z: number, reach = LEAVES): Gate | null { return GATES[place].find((g) => Math.hypot(g.x - x, g.z - z) < reach) ?? null; }
