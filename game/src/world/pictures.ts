/** The painted things: shop signs, notices, pictures on a wall, and the labels of what stands on the shelves. `tools/assets/signs.py` and `goods.py` paint them and say where each one is on its sheet. */
import type { Kit, Layer } from './kit';
import goods from './goods.json';
import signs from './signs.json';

const where = { ...signs, ...goods };
export type Pic = keyof typeof where;
export const PICS = Object.keys(where) as Pic[];
type V = [number, number, number];
/** Which sheet it is on, and its part of it: left, bottom, right, top. */
export const pic = (id: Pic) => { const [layer, a, b, c, d] = where[id] as [string, number, number, number, number]; return { layer: layer as Layer, part: [a, b, c, d] as const }; };
/** How wide it is against its height. */
export const aspect = (id: Pic) => { const { part: [a, b, c, d] } = pic(id); return (c - a) / (d - b); };
/** Puts one up flat on a wall that faces +z: its middle at (x, y), `w` wide and `h` high. `turn`: a little crooked (radians). */
export function hang(k: Kit, id: Pic, x: number, y: number, z: number, w: number, h: number, turn = 0, light = 1, rough = 0.85) {
  const { layer, part } = pic(id), c = Math.cos(turn), s = Math.sin(turn), at = (u: number, v: number): V => [x + u * c - v * s, y + u * s + v * c, z];
  k.picture([at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], { layer, tint: [light, light, light], rough }, part);
}
