/** Cooking over a fire: meat and fish, water that is safe to drink, and stew. Pure rules, no page. */
import type { ItemId, Pack, Stack } from '../loot/loot';

/** What each thing turns into over a fire. River water is boiled in its bottle. */
export const COOKS: Partial<Record<ItemId, ItemId>> = { raw: 'cooked', fish: 'grilled', river: 'water' };
const ALL = Object.entries(COOKS) as [ItemId, ItemId][];
/** What there is to cook, in words: "the meat and the river water". '' with nothing. */
export const toCook = (p: Pack): string => { const all = ALL.filter(([id]) => p.count(id)).map(([id]) => ({ raw: 'cook the meat', fish: 'grill the fish', river: 'boil the river water' })[id as 'raw']); return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0] ?? ''; };
/** Everything you have, all at once. What came of it. Whatever has no room when it is done stays as it was. */
export function cook(p: Pack): Stack[] {
  const out: Stack[] = [];
  for (const [id, to] of ALL) {
    let n = p.count(id); if (!n) continue;
    p.spend(id, n); const over = p.add({ id: to, n }); n -= over; if (over) p.add({ id, n: over });
    if (n) out.push({ id: to, n });
  }
  return out;
}
/** A stew: one piece of meat or fish, two vegetables and a bottle of water. The least worth having goes in first. */
const FLESH: ItemId[] = ['fish', 'raw', 'grilled', 'cooked'], GREENS: ItemId[] = ['onion', 'lettuce', 'carrot', 'tomato', 'potato', 'corn'], WET: ItemId[] = ['river', 'water'];
function forStew(p: Pack): Stack[] | null {
  const flesh = FLESH.find((id) => p.count(id)), wet = WET.find((id) => p.count(id)), greens: ItemId[] = GREENS.flatMap((id) => Array<ItemId>(Math.min(2, p.count(id))).fill(id)).slice(0, 2);
  return flesh && wet && greens.length === 2 ? [flesh, wet, ...greens].map((id) => ({ id, n: 1 })) : null;
}
export const canStew = (p: Pack) => forStew(p) !== null;
export const STEW = 'one meat or fish, two vegetables and a bottle of water';
export function stew(p: Pack): boolean {
  const all = forStew(p); if (!all) return false;
  for (const s of all) p.spend(s.id, s.n);
  if (p.add({ id: 'stew', n: 1 })) { for (const s of all) p.add(s); return false; }
  p.add({ id: 'bottle', n: 1 }); return true;
}
