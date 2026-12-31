/** The end of the road out of town: it asks whether you want to go on, and never takes you along by itself (Chris, Dec 30, 2026). Pure rules, no page. */
import { GATES, LEAVES, TOLD, TOWNS, WALK, type Gate, type PlaceId } from '../world/places';

type Pt = { x: number; z: number };
/** How near it asks at this speed, so a truck still stops before the end (m, m/s). */
export const asksAt = (speed: number) => Math.min(TOLD - 5, LEAVES + (speed * speed) / 13);
/** The road you have come to the end of, or null. `v`: which way you go, and how fast (m/s). On your way back into town it does not ask. */
export function atEnd(place: PlaceId, you: Pt, v: Pt): Gate | null {
  const fast = Math.hypot(v.x, v.z); return GATES[place].find((g) => { const x = g.x - you.x, z = g.z - you.z, far = Math.hypot(x, z); return far < LEAVES || (far < asksAt(fast) && (x * v.x + z * v.z) / (far * fast || 1) > 0.5); }) ?? null;
}
/** Once you have said no, it does not ask again until you have been this far off (m). */
export const AGAIN = 60;
/** What it says. `been`: you have been there before. */
export const asks = (g: Gate, been: boolean, ride: boolean): { name: string; about: string; ask: string } => {
  const { name } = TOWNS[g.to]; return { name, about: `${g.km} km down the highway.${ride ? '' : ` ${WALK} hours on foot.`}${been ? '' : ' You have not been there yet.'}`, ask: been ? `Go to ${name}?` : `Would you like to go to ${name}?` };
};
