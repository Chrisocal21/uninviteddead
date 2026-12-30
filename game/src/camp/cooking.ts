/** Boiling: every bottle of river water you carry, at once, over any fire. Everything else has a recipe (`recipes.ts`). Pure rules, no page. */
import type { Pack } from '../loot/loot';

/** How many bottles are safe to drink now. What has no room when it is done stays as it was. */
export function boil(p: Pack): number {
  const n = p.count('river'); if (!n) return 0;
  p.spend('river', n); const over = p.add({ id: 'water', n }); if (over) p.add({ id: 'river', n: over });
  return n - over;
}
