/** Burn barrels that stood here before you came. Chris (Dec 30, 2026): people have come, gone and used them, so they are part of the world: throw wood in, light it, cook on it, or take it apart. Pure rules, no drawing. */
import type { Pt } from '../land/valley/types';
import type { Inside } from './inside';
import type { PlanName } from './plans';

/** Behind which buildings somebody kept warm, a barrel each. */
export const BEHIND: readonly PlanName[] = ['workshop', 'tavern', 'auto', 'feed', 'diner', 'hardware', 'clinic', 'grocery'];
/** Where it can stand, from the back door: to the side and out (m). The first one with room gets it. */
const TRIES: readonly (readonly [number, number])[] = [[2.4, 2.6], [-2.4, 2.6], [3.4, 1.6], [-3.4, 1.6], [2.8, 4.2], [-2.8, 4.2], [0.6, 5.5]];
/** The key in a save that says they have been put there, so one you took apart stays gone. */
export const PUT = 'barrels:old';
export function oldBarrels(rooms: Inside[], free: (x: number, z: number) => boolean): (Pt & { yaw: number })[] {
  return BEHIND.flatMap((plan, i) => {
    const s = rooms.find((r) => r.plan === plan), back = s?.doors.find((d) => d.out > 0); if (!s || !back) return [];
    const m = (back.hole.from + back.hole.to) / 2, at = TRIES.map(([x, d]) => s.at(m + x, s.D + d)).find((p) => free(p.x, p.z)); return at ? [{ ...at, yaw: i * 1.7 }] : [];
  });
}
