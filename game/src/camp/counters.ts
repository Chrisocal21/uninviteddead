/** Where a recipe book lies in a place: on the counter, where there is room for it. Pure rules. */
import type { Block, Inside } from '../world/inside';
import { BOOK_IDS, type BookId } from './recipes';

/** High enough to stand at (m), and wide enough. */
const fine = (b: Block) => !b.gone && b.y1 > 0.7 && b.y1 < 1.25 && Math.max(b.x1 - b.x0, b.d1 - b.d0) > 0.7 && Math.min(b.x1 - b.x0, b.d1 - b.d0) > 0.3;
const BEST = (b: Block): number => (b.what === 'counter' ? 0 : b.what === 'fitting' && ['bar', 'checkout'].includes(b.fit ?? '') ? 1 : b.what === 'desk' ? 2 : b.what === 'table' ? 3 : b.what === 'bench' || b.what === 'fitting' ? 4 : 9);
export type OnCounter = { id: BookId; x: number; y: number; z: number; yaw: number };
export function booksIn(all: readonly Inside[]): OnCounter[] {
  return BOOK_IDS.flatMap((id): OnCounter[] => {
    const s = all.find((q) => q.plan === id), b = s?.blocks.filter((q) => fine(q) && BEST(q) < 9).sort((p, q) => BEST(p) - BEST(q))[0]; if (!s || !b) return [];
    const wide = b.x1 - b.x0 >= b.d1 - b.d0, things = (s.decor ?? []).filter((d) => Math.abs(d.y - b.y1) < 0.4), at = (k: number) => (wide ? { x: b.x0 + (b.x1 - b.x0) * k, d: (b.d0 + b.d1) / 2 } : { x: (b.x0 + b.x1) / 2, d: b.d0 + (b.d1 - b.d0) * k }), free = (k: number) => Math.min(9, ...things.map((t) => Math.hypot(t.x - at(k).x, t.d - at(k).d)));
    const k = [0.5, 0.35, 0.65, 0.25, 0.75, 0.15, 0.85].reduce((m, q) => (free(q) > free(m) + 0.05 && free(m) < 0.35 ? q : m), 0.5), p = at(k), here = s.at(p.x, p.d), along = s.at(p.x + (wide ? 1 : 0), p.d + (wide ? 0 : 1));
    return [{ id, x: here.x, z: here.z, y: s.floor + b.y1, yaw: Math.atan2(along.x - here.x, along.z - here.z) - Math.PI / 2 + 0.25 }];
  });
}
