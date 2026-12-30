/**
 * Every piece of furniture, in one list. Each has a slot name, its real size, and one file: `public/assets/furniture/<slot>.glb`.
 * To replace one, put a new file with the same name in its place. Nothing else changes. `from` says where today's comes from: 'code' has no file yet and is drawn by `rooms.ts`.
 * A file stands on 0 with its back to -z and its front to +z (`tools/assets/furniture.py` makes any model so). It is stretched a little to fill its place.
 */
import type { Block } from './inside';

type Entry = { name: string; /** Across, how high it reaches, and out from the wall (m). */ size: [number, number, number]; /** How high you can stand on it, if not its top. */ top?: number; from: 'code' | 'free' | 'ours' };
export const FURNITURE = {
  sofa: { name: 'Couch', size: [2.1, 0.86, 0.8], from: 'free' }, armchair: { name: 'Armchair', size: [0.75, 0.93, 0.85], from: 'free' }, coffee_table: { name: 'Coffee table', size: [1, 0.42, 0.5], from: 'free' },
  tv: { name: 'TV on a low table', size: [1.1, 1, 0.45], from: 'free' }, bookshelf: { name: 'Bookshelf', size: [1.1, 1.85, 0.36], from: 'free' },
  bed: { name: 'Double bed', size: [1.4, 1.1, 2.05], top: 0.6, from: 'free' }, nightstand: { name: 'Nightstand', size: [0.45, 0.56, 0.44], from: 'free' }, dresser: { name: 'Dresser', size: [1.2, 0.85, 0.55], from: 'free' },
  table: { name: 'Kitchen table', size: [1.2, 0.76, 0.75], from: 'free' }, chair: { name: 'Kitchen chair', size: [0.43, 0.92, 0.48], from: 'free' }, stool: { name: 'Stool', size: [0.38, 0.45, 0.38], from: 'free' },
  stove: { name: 'Stove', size: [0.6, 0.92, 0.66], from: 'free' }, fridge: { name: 'Fridge', size: [0.7, 1.7, 0.7], from: 'ours' }, counter: { name: 'Sink cabinet', size: [1.8, 0.92, 0.62], from: 'ours' },
  cabinet: { name: 'Bathroom cabinet', size: [0.75, 0.85, 0.42], from: 'free' }, tub: { name: 'Bathtub', size: [1.6, 0.704, 0.72], top: 0.56, from: 'ours' }, toilet: { name: 'Toilet', size: [0.42, 0.71, 0.64], top: 0.42, from: 'ours' },
  desk: { name: 'Desk', size: [1.5, 0.76, 0.7], from: 'free' }, rack: { name: 'Storage shelves', size: [1, 1.95, 0.42], from: 'free' },
} as const satisfies Record<string, Entry>;
export type Slot = keyof typeof FURNITURE;
export const SLOTS = Object.keys(FURNITURE) as Slot[];
export const slot = (s: Slot): Entry => FURNITURE[s];
/** Parts that move, by the name they have in the file: turned about their own axis (radians) or shifted (m) when all the way open. `quick`: how much of the way in a second. */
export type Move = 'doors' | 'tap' | 'lid' | 'flush' | 'tank' | 'plug' | 'freezer' | 'drawer';
type Turn = { move: Move; turn?: [number, number, number]; shift?: [number, number, number]; /** How much of that it does with something right beside it. */ tight?: number };
export const MOVES: Partial<Record<Slot, Record<string, Turn>>> = {
  counter: { door_left: { move: 'doors', turn: [0, -1.3, 0] }, door_right: { move: 'doors', turn: [0, 1.22, 0] }, faucet_spout: { move: 'tap', turn: [0, 0.5, 0] } },
  fridge: { fridge_door: { move: 'doors', turn: [0, 1.91, 0], tight: 0.815 }, freezer_door: { move: 'freezer', turn: [0, 1.92, 0], tight: 0.81 }, crisper_drawer: { move: 'drawer', shift: [0, 0, 0.24], tight: 0.42 } },
  tub: { tap_hot: { move: 'tap', turn: [0, 0.78, 0] }, tap_cold: { move: 'tap', turn: [0, -0.78, 0] }, drain_plug: { move: 'plug', shift: [0.089, 0.002, -0.006] } },
  toilet: { toilet_lid: { move: 'lid', turn: [-1.57, 0, 0] }, toilet_seat: { move: 'lid', turn: [-1.4, 0, 0] }, flush_handle: { move: 'flush', turn: [0, 0, 0.28] }, tank_cover: { move: 'tank', turn: [0, 0.32, 0.05], shift: [0.07, 0.012, 0.03] } },
};
export const QUICK: Record<Move, number> = { doors: 1.7, tap: 3, lid: 2.2, flush: 6, tank: 1.8, plug: 2.5, freezer: 1.7, drawer: 2 };
/** The ones with a file of their own. */
export const FILES = SLOTS.filter((s) => slot(s).from !== 'code');
export const topOf = (s: Slot) => slot(s).top ?? slot(s).size[1];

const NAMED: Partial<Record<Block['what'], Slot>> = { screen: 'tv', books: 'bookshelf', seat: 'chair' };
export const slotOf = (b: Block): Slot | null => { const n = NAMED[b.what] ?? b.what; return n === 'chair' && b.what === 'chair' ? null : n === 'table' && b.y1 - b.y0 < 0.6 ? 'coffee_table' : n in FURNITURE ? (n as Slot) : null; };
/** The way its front looks: 0 is out to the street. */
export const FACING = { 'd-': 0, 'd+': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2 } as const;
export const facing = (b: Block) => FACING[b.to ?? (b.d1 - b.d0 > b.x1 - b.x0 ? 'x+' : 'd-')];
/** The file for this one and how much bigger it has to be each way, or null when no file would look right there. */
export function modelFor(b: Block): { slot: Slot; scale: [number, number, number]; yaw: number; /** How far in front of the middle of its place (m). */ ahead: number } | null {
  const s = slotOf(b); if (!s || slot(s).from === 'code' || (s === 'counter' && b.spot !== 'cupboard')) return null; // a shop's counter is no sink
  const yaw = facing(b), turned = Math.abs(Math.sin(yaw)) > 0.5, [w, , d] = slot(s).size, scale: [number, number, number] = [(turned ? b.d1 - b.d0 : b.x1 - b.x0) / w, (b.y1 - b.y0) / topOf(s), (turned ? b.x1 - b.x0 : b.d1 - b.d0) / d], mean = Math.cbrt(scale[0] * scale[1] * scale[2]);
  if (b.what === 'seat') return { slot: s, scale: [1, 1, 1], yaw, ahead: (d - (turned ? b.x1 - b.x0 : b.d1 - b.d0)) / 2 }; // pushed in under the table
  return scale.every((k) => k / mean > 0.7 && k / mean < 1.4) ? { slot: s, scale, yaw, ahead: 0 } : null;
}
