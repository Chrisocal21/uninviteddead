/** How each kind of room is done up: floor, walls, the lower part of the walls, skirting and ceiling. The numbers are the paint, worked out against how light each photo is. */
import { mulberry32 } from '../land/util/rng';
import { look } from '../build/skins';
import type { Look } from './kit';
import type { Finish } from './lay';

export type Done = {
  floor: Look; wall: Look; /** The lower part of the wall, up to `dado` (m), with a board on top of it. */ low?: Look; dado?: number; rail?: Look; skirt: Look; /** A moulding along the ceiling. */ cornice?: Look; ceiling: Look; /** Beams under it, this far apart (m). */ beams?: [Look, number];
  /** What shows where the plaster came off. */ under?: 'lath' | 'brick' | 'block';
};
const plaster = (r: number, g: number, b: number, rough = 0.9) => look('plain', r, g, b, rough), painted = (r: number, g: number, b: number) => look('paint', r * 1.5, g * 1.55, b * 1.8, 0.7);
const WHITE = painted(0.52, 0.49, 0.42), WOOD = look('panel', 1.15), DARK = look('panel', 0.6), TILES = look('ceiling', 0.82, 0.8, 0.74), OPEN: [Look, number] = [look('wood', 1.1, 0.95, 0.75), 0.62], BOARDS = look('wood', 0.9, 0.82, 0.7);
const FIXED: Partial<Record<Finish, Done>> = {
  store: { floor: look('lino', 1.05), wall: plaster(0.66, 0.6, 0.46), low: look('boards', 0.42, 0.5, 0.42), dado: 1.05, rail: WHITE, skirt: DARK, ceiling: TILES, under: 'lath' },
  hardware: { floor: look('planks', 1.25, 0.98, 0.7), wall: look('boards', 0.84, 0.8, 0.66), skirt: DARK, ceiling: look('boards', 0.7, 0.68, 0.6), cornice: WHITE },
  sports: { floor: look('floor', 1.15), wall: plaster(0.6, 0.56, 0.45), low: look('panel', 1.25), dado: 1.25, rail: WOOD, skirt: DARK, ceiling: TILES, under: 'lath' },
  bakery: { floor: look('checker', 1.05), wall: plaster(0.78, 0.6, 0.44), low: look('tile', 0.95, 0.94, 0.88, 0.35), dado: 1.45, rail: look('tile', 0.3, 0.12, 0.1, 0.35), skirt: look('tile', 0.3, 0.12, 0.1, 0.35), cornice: WHITE, ceiling: plaster(0.74, 0.72, 0.66), under: 'lath' },
  barber: { floor: look('checker', 1.15), wall: plaster(0.76, 0.74, 0.6), low: look('tile', 0.5, 0.74, 0.66, 0.35), dado: 1.3, rail: look('tile', 0.1, 0.12, 0.12, 0.35), skirt: look('tile', 0.1, 0.12, 0.12, 0.35), cornice: WHITE, ceiling: plaster(0.72, 0.71, 0.66), under: 'lath' },
  lobby: { floor: look('carpet', 0.36, 0.06, 0.06), wall: look('paper3', 1.25), low: look('panel', 1.1), dado: 1, rail: look('paint', 0.8, 0.55, 0.2, 0.5), skirt: DARK, cornice: look('paint', 0.85, 0.6, 0.24, 0.5), ceiling: plaster(0.62, 0.54, 0.4), under: 'lath' },
  hall: { floor: look('carpet', 0.24, 0.05, 0.055), wall: look('cloth', 0.34, 0.075, 0.07), low: look('panel', 0.9), dado: 1.2, rail: look('paint', 0.6, 0.42, 0.17, 0.5), skirt: DARK, cornice: look('paint', 0.6, 0.42, 0.17, 0.5), ceiling: plaster(0.2, 0.17, 0.18) },
  drugs: { floor: look('checker', 1.1), wall: plaster(0.62, 0.7, 0.62), low: look('tile', 0.86, 0.84, 0.74, 0.35), dado: 1.1, rail: look('tile', 0.12, 0.26, 0.24, 0.35), skirt: look('tile', 0.12, 0.26, 0.24, 0.35), cornice: WHITE, ceiling: TILES, under: 'lath' },
  tavern: { floor: look('floor', 0.85), wall: plaster(0.2, 0.29, 0.21), low: look('panel', 1.05), dado: 1.35, rail: WOOD, skirt: DARK, ceiling: look('panel', 0.8), beams: [DARK, 1.5], under: 'brick' },
  shoes: { floor: look('carpet', 0.44, 0.35, 0.23), wall: look('paper2', 1.45), skirt: WHITE, cornice: WHITE, ceiling: TILES, under: 'lath' },
  thrift: { floor: look('lino', 1.1), wall: look('panel', 1.7), skirt: DARK, ceiling: TILES },
  bank: { floor: look('tile', 0.52, 0.48, 0.42, 0.45), wall: plaster(0.7, 0.64, 0.5), low: look('panel', 1.15), dado: 1.3, rail: WOOD, skirt: DARK, cornice: WHITE, ceiling: plaster(0.74, 0.72, 0.66), under: 'brick' },
  books: { floor: look('floor', 1.05), wall: look('paper1', 1.15), low: look('panel', 1.05), dado: 0.95, rail: WOOD, skirt: DARK, cornice: WOOD, ceiling: plaster(0.72, 0.69, 0.6), under: 'brick' },
  grocery: { floor: look('tile', 0.72, 0.7, 0.6, 0.5), wall: plaster(0.76, 0.76, 0.66), low: painted(0.12, 0.26, 0.19), dado: 1.1, rail: WHITE, skirt: DARK, ceiling: TILES, under: 'block' },
  garage: { floor: look('concrete', 0.95, 0.94, 0.9), wall: look('block', 0.74, 0.72, 0.64), low: look('block', 0.24, 0.34, 0.4), dado: 1.25, rail: look('block', 0.7, 0.56, 0.12), skirt: look('concrete', 0.5), ceiling: look('seam', 0.5, 0.5, 0.48), beams: [look('steel', 0.3, 0.16, 0.12, 0.6), 2.6] },
  feed: { floor: look('planks', 1.3, 1.05, 0.78), wall: look('planks', 1.5, 1.4, 1.25), skirt: DARK, ceiling: look('wood', 1.3, 1.15, 0.95), beams: [look('wood', 1.05, 0.9, 0.7), 1.25] },
  laundry: { floor: look('lino', 1.15), wall: plaster(0.8, 0.74, 0.46), low: look('tile', 0.6, 0.78, 0.8, 0.35), dado: 1.3, rail: look('tile', 0.16, 0.3, 0.36, 0.35), skirt: look('tile', 0.16, 0.3, 0.36, 0.35), ceiling: TILES, under: 'block' },
  florist: { floor: look('tile', 0.5, 0.29, 0.2, 0.6), wall: look('boards', 0.68, 0.8, 0.66), skirt: WHITE, cornice: WHITE, ceiling: look('boards', 0.9, 0.89, 0.82) },
  diner: { floor: look('checker', 1.1), wall: plaster(0.74, 0.54, 0.38), low: look('tile', 0.82, 0.8, 0.72, 0.35), dado: 1.1, rail: look('tile', 0.4, 0.08, 0.06, 0.35), skirt: look('tile', 0.4, 0.08, 0.06, 0.35), ceiling: TILES, under: 'lath' },
  clinic: { floor: look('lino', 1.05, 1.25, 1.5), wall: plaster(0.76, 0.78, 0.72), low: plaster(0.36, 0.55, 0.53, 0.5), dado: 1.2, rail: look('paint', 0.5, 0.75, 0.7, 0.6), skirt: DARK, ceiling: TILES, under: 'lath' },
  workshop: { floor: look('concrete', 0.9), wall: look('planks', 1.45, 1.3, 1.1), skirt: DARK, ceiling: look('tin', 1.2), beams: [look('wood', 1.1, 0.95, 0.75), 1.4] },
  stock: { floor: look('concrete', 0.95), wall: plaster(0.6, 0.57, 0.5), skirt: look('wood', 0.8), ceiling: BOARDS, beams: OPEN, under: 'brick' },
  wash: { floor: look('tile', 0.4, 0.42, 0.42, 0.45), wall: plaster(0.68, 0.7, 0.64), low: look('tile', 0.86, 0.86, 0.8, 0.35), dado: 1.5, rail: look('tile', 0.16, 0.3, 0.36, 0.35), skirt: look('tile', 0.16, 0.3, 0.36, 0.35), ceiling: plaster(0.72, 0.71, 0.66) },
  office: { floor: look('carpet', 0.3, 0.33, 0.3), wall: look('panel', 1.65), skirt: DARK, ceiling: TILES },
  vault: { floor: look('concrete', 0.9), wall: look('concrete', 1.25), skirt: look('steel', 0.4, 0.4, 0.38, 0.5), ceiling: look('concrete', 1.05) },
  cook: { floor: look('tile', 0.5, 0.34, 0.27, 0.5), wall: plaster(0.72, 0.71, 0.64), low: look('tile', 0.9, 0.9, 0.84, 0.35), dado: 1.75, rail: look('tile', 0.8, 0.8, 0.74, 0.35), skirt: look('tile', 0.24, 0.12, 0.1, 0.35), ceiling: TILES, under: 'block' },
};
/** A house is done up the way whoever lived there liked it. */
export function finishOf(as: Finish, seed: number): Done {
  const set = FIXED[as]; if (set) return set; const rnd = mulberry32(seed ^ (as.length * 7919)), pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)], edge = rnd() < 0.65 ? WHITE : WOOD, top = plaster(0.76, 0.74, 0.67);
  if (as === 'kitchen') { const tiled = rnd() < 0.5; return { floor: pick([look('lino', 1.1), look('checker', 1.05), look('lino', 0.85, 1.05, 1.2)]), wall: pick([plaster(0.8, 0.7, 0.42), plaster(0.56, 0.7, 0.58), plaster(0.78, 0.74, 0.64), look('paper2', 1.4)]), low: tiled ? look('tile', 0.86, 0.85, 0.78, 0.35) : look('boards', 0.86, 0.84, 0.76), dado: tiled ? 1.4 : 0.95, rail: WHITE, skirt: WHITE, ceiling: top, under: 'lath' }; }
  if (as === 'bath') { const t = pick([[0.84, 0.84, 0.78], [0.5, 0.68, 0.7], [0.78, 0.56, 0.52], [0.52, 0.66, 0.5]] as const), low = look('tile', ...t, 0.35), rail = look('tile', t[0] * 0.3, t[1] * 0.3, t[2] * 0.3, 0.35); return { floor: { ...look('checker', 1.1), span: 0.75 }, wall: plaster(0.76, 0.75, 0.69), low, dado: 1.45, rail, skirt: rail, ceiling: top }; }
  const bed = as === 'bedroom', floor = pick(bed ? [look('carpet', 0.44, 0.38, 0.28), look('carpet', 0.32, 0.38, 0.42), look('floor', 1.1), look('carpet', 0.46, 0.33, 0.3)] : [look('floor', 1.15), look('floor', 0.95), look('carpet', 0.42, 0.34, 0.22), look('carpet', 0.24, 0.3, 0.24)]);
  const wall = pick(bed ? [look('paper1', 1.35), look('paper2', 1.5), plaster(0.54, 0.62, 0.68), plaster(0.74, 0.6, 0.54), plaster(0.74, 0.72, 0.62)] : [look('paper1', 1.35), look('paper3', 1.7), look('paper2', 1.5), plaster(0.62, 0.66, 0.56), plaster(0.76, 0.66, 0.46), look('panel', 1.75)]), half = !bed && wall.layer !== 'panel' && rnd() < 0.4;
  return { floor, wall, low: half ? (edge === WHITE ? look('boards', 0.86, 0.84, 0.76) : look('panel', 1.2)) : undefined, dado: half ? 0.92 : undefined, rail: half ? edge : undefined, skirt: edge, cornice: rnd() < 0.5 ? edge : undefined, ceiling: top, under: wall.layer === 'panel' ? undefined : 'lath' };
}
