/** The doors for engines in the fire hall. A file of its own, so that the helper for the daylight, which needs no more than this, stays small. */
import type { Hole, Inside } from './inside';

/** The doors for engines, from the left. */
export const baysOf = (s: Pick<Inside, 'plan' | 'roll' | 'roll2' | 'roll3'>): Hole[] => (s.plan === 'fire' ? [s.roll, s.roll2, s.roll3].flatMap((h) => (h ? [h] : [])) : []);
