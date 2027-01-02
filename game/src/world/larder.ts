/** The fridge: where what is in it stands. Raw meat and fish in the freezer, greens in the drawer, the rest on the shelves. Pure rules, no drawing (`larderView.ts` draws it). Sizes are the file's own (m). */
import { item, type ItemId } from '../loot/loot';
import type { Move } from './furniture';
import type { Size } from './chest';
import type { Block, Inside } from './inside';

export type Room = 'shelves' | 'freezer' | 'drawer';
/** `floors`: from the easiest to see. `z`: the middle of a shelf. */
export const LARDER: Record<Room, { move: Move; floors: number[]; wide: number; deep: number; high: number; z: number }> = {
  shelves: { move: 'doors', floors: [0.632, 0.838, 0.405], wide: 0.5, deep: 0.26, high: 0.18, z: 0.06 },
  freezer: { move: 'freezer', floors: [1.205, 1.384], wide: 0.48, deep: 0.26, high: 0.16, z: 0.06 },
  drawer: { move: 'drawer', floors: [0.2], wide: 0.44, deep: 0.36, high: 0.13, z: 0.03 },
};
export const ROOMS = Object.keys(LARDER) as Room[];
const FROZEN: readonly ItemId[] = ['raw', 'fish', 'leg', 'ribs', 'rabbit'];
export const roomFor = (id: ItemId): Room => (FROZEN.includes(id) ? 'freezer' : item(id).kind === 'crop' ? 'drawer' : 'shelves');
/** What belongs in a fridge at all. */
export const keepsCold = (id: ItemId): boolean => ['food', 'water', 'crop', 'meat'].includes(item(id).kind);

/** Side by side along the front of each shelf, then a row behind it. Null: no room left for that one. */
export function shelve(sizes: Size[], room: Room, gap = 0.02): ({ x: number; y: number; z: number } | null)[] {
  const { floors, wide, deep, high, z: mid } = LARDER[room]; let floor = 0, x = 0, back = 0, row = 0;
  return sizes.map((s) => {
    if (s.x > wide || s.z > deep || s.y > high) return null;
    if (x > 0 && x + s.x > wide) { x = 0; back += row + gap; row = 0; }
    if (back + s.z > deep) { floor++; x = back = row = 0; }
    if (floor >= floors.length) return null;
    const at = { x: x + s.x / 2 - wide / 2, y: floors[floor], z: mid + deep / 2 - back - s.z / 2 }; x += s.x + gap; row = Math.max(row, s.z); return at;
  });
}

/** Which side its hinges are on, for the way its front looks. */
const HINGES = { 'd-': 'x+', 'x+': 'd+', 'd+': 'x-', 'x-': 'd-' } as const;
/** Is there room beside the hinges for the door to swing past square? Not with a wall or a cabinet right there. */
export function swings(b: Block, { W, D, blocks }: Pick<Inside, 'W' | 'D' | 'blocks'>, side = 0.27, out = 0.7): boolean {
  const to = b.to ?? 'd-', at = { x0: b.x0, x1: b.x1, d0: b.d0, d1: b.d1 };
  for (const [way, far] of [[to, out], [HINGES[to], side]] as const) { // the piece of floor in front of it, then the piece beside that
    const [low, high] = way[0] === 'x' ? (['x0', 'x1'] as const) : (['d0', 'd1'] as const);
    if (way[1] === '+') { at[low] = at[high]; at[high] += far; } else { at[high] = at[low]; at[low] -= far; }
  }
  return at.x0 >= 0 && at.d0 >= 0 && at.x1 <= W && at.d1 <= D && !blocks.some((q) => q !== b && q.y1 > 0.2 && q.y0 < 1.6 && q.x0 < at.x1 - 0.01 && q.x1 > at.x0 + 0.01 && q.d0 < at.d1 - 0.01 && q.d1 > at.d0 + 0.01);
}
