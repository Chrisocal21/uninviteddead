/** The sawed-off is not yours from the start. You find a few shells first, and the gun lies under the bar in the tavern, where the owner kept it. */
import type { Inside } from '../world/inside';
import type { Stack } from './loot';

/** The key in a save that says you had one before it could be found, so there is none under the bar. */
export const HAD = 'gun:sawed';
export const BAR: readonly Stack[] = [{ id: 'shotgun', n: 1 }, { id: 'shells', n: 2 }], DRAWER: readonly Stack[] = [{ id: 'shells', n: 3 }];
export const barOf = (all: readonly Inside[]) => all.find((s) => s.plan === 'tavern')?.blocks.find((b) => b.fit === 'bar' && b.spot && !b.gone);
/** The nearest drawers in a house to where you begin that somebody could have put shells in. */
export function drawerOf<P extends { spot?: string; gone?: boolean }>(places: readonly { place: P; at: { x: number; z: number } }[], start: { x: number; z: number }): P | undefined {
  const far = (p: { x: number; z: number }) => Math.hypot(p.x - start.x, p.z - start.z); return places.filter(({ place: b }) => (b.spot === 'dresser' || b.spot === 'desk') && !b.gone).sort((a, b) => far(a.at) - far(b.at))[0]?.place;
}
