/** What you make out of stone wears out: it is good for so many blows, and then it breaks. How worn one is stays with it, wherever it lies. Pure rules. */
import { LASTS } from '../camp/numbers';
import type { ItemId, Pack, Stack } from './loot';

/** How many blows a new one is good for, or null for what never breaks. */
export const lasts = (id: string): number | null => (Object.hasOwn(LASTS, id) ? LASTS[id as keyof typeof LASTS] : null);
/** What is left of it, 1 for new, or null for what never breaks. */
export const left = ({ id, kept }: Stack): number | null => { const all = lasts(id); return all === null ? null : Math.max(0, 1 - (kept?.worn ?? 0) / all); };
/** Uses the one you have been using, `n` blows. True if that was the end of it: then it is gone from the pack. */
export function wear(p: Pack, id: ItemId, n = 1): boolean {
  const all = lasts(id), s = p.stacks.filter((k) => k.id === id).sort((a, b) => (b.kept?.worn ?? 0) - (a.kept?.worn ?? 0))[0]; if (all === null || !s) return false;
  const worn = (s.kept?.worn ?? 0) + n; if (worn < all) { s.kept = { ...s.kept, worn }; return false; }
  p.stacks.splice(p.stacks.indexOf(s), 1); return true;
}
/** How worn each of these is that you carry, in the order they go out of your pack. And the same for the last `n` of them, where they went. */
export const wornOnes = (p: Pack, id: ItemId): Stack['kept'][] => (lasts(id) === null ? [] : p.stacks.filter((s) => s.id === id).map((s) => s.kept));
export function stayWorn(all: Stack[], id: ItemId, was: readonly Stack['kept'][], n: number): void { if (n > 0 && was.length) all.filter((s) => s.id === id).slice(-n).forEach((s, i) => { if (was[i]) s.kept = was[i]; }); }
