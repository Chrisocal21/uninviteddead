/** Water: river water boils in a pot over a fire or on a stove, and you fill your bottles out of it. The pot is a dish like the others (`recipes.ts`); this is what is different about it. Pure rules, no page. */
import type { Pack } from '../loot/loot';
import { stageAt, type Dish } from './recipes';

export const isWater = (d: Pick<Dish, 'id'>) => d.id === 'boiled';
/** It has boiled, and is safe now. It stays so, however long it stands there. */
export const boiled = (d: Dish) => isWater(d) && stageAt(d.id, d.secs) === 'done' && d.n > 0;
/** How many bottles you could fill out of it. */
export const fillable = (d: Dish, p: Pick<Pack, 'count'>) => (boiled(d) ? Math.min(d.n, p.count('bottle')) : 0);
/** Your empty bottles, filled. How many: what has no room stays in the pot. */
export function fillFrom(d: Dish, p: Pack): number {
  const most = fillable(d, p); let n = 0; for (; n < most && p.take('bottle'); n++) if (p.add({ id: 'water', n: 1 })) { p.add({ id: 'bottle', n: 1 }); break; } d.n -= n; return n;
}
/** One bottle's worth out of it without a bottle: you drink it, or boil rags in it. False: there is none. */
export function dipOut(d: Dish): boolean { if (!boiled(d)) return false; d.n--; return true; }
