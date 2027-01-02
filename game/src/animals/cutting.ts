/** Cutting up an animal: what you get out of it, and how long it takes with the blade you have. Pure rules; the numbers are in `camp/numbers.ts`. */
import { CUTTING } from '../camp/numbers';
import type { Pack, Stack } from '../loot/loot';
import { NATURE, type Kind } from './kinds';

export type Blade = keyof typeof CUTTING.with;
const BLADES = Object.keys(CUTTING.with) as Blade[];
/** The best blade in here for it: the quickest. Null without any. */
export function bladeIn(p: Pick<Pack, 'count'>): Blade | null { return BLADES.filter((b) => p.count(b) > 0).sort((a, b) => CUTTING.with[a].slow - CUTTING.with[b].slow)[0] ?? null; }
/** How long it takes (s). */
export const cutSecs = (k: Kind, b: Blade | null) => CUTTING.takes[k] * CUTTING.with[b ?? 'hunting'].slow;
/** What it gives: the meat first. */
export function cutsOf(k: Kind, b: Blade | null): Stack[] {
  return [{ id: 'raw', n: Math.max(1, Math.round(NATURE[k].meat * CUTTING.with[b ?? 'hunting'].more)) }, ...(CUTTING.hide[k] ? [{ id: 'hide' as const, n: CUTTING.hide[k] }] : []), { id: 'bones', n: CUTTING.bones[k] }];
}
/** Cuts one up with the best blade in this pack. What there was, or null if there is no room for the meat: then nothing happens. `spare`: gets the hide and the bones that do not fit. */
export function carve(k: Kind, p: Pack, spare: (s: Stack[]) => void = () => {}): Stack[] | null {
  const all = cutsOf(k, bladeIn(p)); if (p.room('raw') < all[0].n) return null; const over = all.flatMap((s) => { const n = p.add({ ...s }); return n ? [{ ...s, n }] : []; }); if (over.length) spare(over); return all;
}
