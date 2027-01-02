/** Cutting up an animal: what you get out of it, and how long it takes with the blade you have. Pure rules; the numbers are in `camp/numbers.ts`. */
import { CUTTING } from '../camp/numbers';
import type { ItemId, Pack, Stack } from '../loot/loot';
import { NATURE, type Kind } from './kinds';

export type Blade = keyof typeof CUTTING.with;
const BLADES = Object.keys(CUTTING.with) as Blade[];
/** The best blade in here for it: the quickest. Null without any. */
export function bladeIn(p: Pick<Pack, 'count'>): Blade | null { return BLADES.filter((b) => p.count(b) > 0).sort((a, b) => CUTTING.with[a].slow - CUTTING.with[b].slow)[0] ?? null; }
/** How long it takes (s). */
export const cutSecs = (k: Kind, b: Blade | null) => CUTTING.takes[k] * CUTTING.with[b ?? 'hunting'].slow;
/** What it gives: the big pieces first. `buck`: it has antlers, and they come off too. */
export function cutsOf(k: Kind, b: Blade | null, buck = false): Stack[] {
  const { more, extra } = CUTTING.with[b ?? 'hunting'], whole = Object.entries((CUTTING.parts as Partial<Record<Kind, Partial<Record<ItemId, number>>>>)[k] ?? {}) as [ItemId, number][], base = (CUTTING.steaks as Partial<Record<Kind, number>>)[k];
  const steaks = base !== undefined ? Math.max(1, base + extra) : whole.length ? 0 : Math.max(1, Math.round(NATURE[k].meat * more));
  return [...whole.map(([id, n]) => ({ id, n })), { id: 'raw' as const, n: steaks }, { id: 'hide' as const, n: CUTTING.hide[k] }, { id: 'bones' as const, n: CUTTING.bones[k] }, { id: 'fat' as const, n: CUTTING.fat[k] }, { id: 'antlers' as const, n: Number(buck && k === 'deer') }].filter((s) => s.n > 0);
}
/** Cuts one up with the best blade in this pack. What there was. `spare`: gets what does not fit in the pack, and lies beside the animal then. */
export function carve(k: Kind, p: Pack, spare: (s: Stack[]) => void, buck = false): Stack[] {
  const all = cutsOf(k, bladeIn(p), buck), over = all.flatMap((s) => { const n = p.add({ ...s }); return n ? [{ ...s, n }] : []; }); if (over.length) spare(over); return all;
}
