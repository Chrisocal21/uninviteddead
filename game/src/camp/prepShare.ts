/** Two players and a prep table: what somebody does at it, so the other one sees the same. What they do is in `prep.ts`, and it is drawn by `prepView.ts`. Pure rules. */
import type { Deed } from '../player/deeds';
import { PREPS, type PrepId } from './prep';

/** What goes through the table, and how often. */
export type Work = { id: PrepId; n: number };
/** Nobody carries more than this. */
export const WORK_MOST = 999;
/** So near to the table you work at (m). */
const NEAR = 2.6;
type Pt = { x: number; z: number };
/** The work of whoever stands there, on the table nearest to them, or null. `k`: how far it is, 0 to 1. `deed`: what their hand does. */
export function workAt<T extends Pt>(tables: readonly T[], who: Pt, work: Work | null, k: number | null, deed: { how: Deed; k: number } | null): { at: T; id: PrepId; k: number; n: number; beat: number } | null {
  if (!work || k === null || !deed || PREPS[work.id].how !== deed.how) return null; const far = (t: Pt) => Math.hypot(t.x - who.x, t.z - who.z);
  let at: T | null = null; for (const t of tables) if (far(t) < (at ? far(at) : NEAR)) at = t; return at && { at, id: work.id, k, n: work.n, beat: Math.min(1, Math.max(0, (deed.k - 0.3) / 0.4)) };
}
