/** Wild berries: which bushes have some. Salal in the woods, salmonberry at their edge. Pure rules, no drawing (`berriesView.ts` draws them). */
import type { Pt } from '../land/valley/types';

/** How many of each kind of bush bear, and how many handfuls you get from one. */
const SHARE = { blueberry: 0.2, bush: 0.35 } as const;
export type Bearer = keyof typeof SHARE;
export const HANDFULS = 3;
export const isBearer = (kind: string): kind is Bearer => kind in SHARE;
const roll = (p: Pt) => { const f = Math.sin(Math.round(p.x * 10) * 12.9898 + Math.round(p.z * 10) * 78.233) * 43758.5453; return f - Math.floor(f); };
/** Always the same bushes. */
export const bears = (kind: string, p: Pt) => isBearer(kind) && roll(p) < SHARE[kind];
export const berryKey = (p: Pt) => `berry:${p.x.toFixed(1)},${p.z.toFixed(1)}`;
