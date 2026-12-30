/**
 * The things that stand about in rooms and streets: registers, barber chairs, tins, lamps, bins. All their shapes are in one file and their pictures in the same stack as the
 * walls', made by `tools/assets/props.py`, so a whole room of them is drawn in one go with the building's own material.
 */
import type { Shape } from './kit';
import listed from './props.json';

export type ThingName = keyof typeof listed.things;
/** The shape of a thing, by its name. */
export type Shapes = (n: ThingName) => Shape;
export const THINGS = Object.keys(listed.things) as ThingName[];
type Row = [at: number, corners: number, thirds: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
const row = (n: ThingName) => listed.things[n] as unknown as Row;
/** How wide, how high and how deep it is (m). Its front is +z. */
export const sizeOf = (n: ThingName): [number, number, number] => { const [, , , x0, y0, z0, x1, y1, z1] = row(n); return [x1 - x0, y1 - y0, z1 - z0]; };

/** From where to where it is, round its own middle or foot (m). */
export const spanOf = (n: ThingName) => { const [, , , x0, y0, z0, x1, y1, z1] = row(n); return { x0, x1, y0, y1, z0, z1 }; };

/** Takes the file apart. */
export function thingsIn(file: ArrayBuffer): Shapes {
  const all = new Map<ThingName, Shape>();
  return (name) => {
    const had = all.get(name); if (had) return had;
    const [at, n, m, x0, y0, z0, x1, y1, z1] = row(name), uv = at + n * 6, idx = uv + n * 4, nor = idx + m * 2;
    const s: Shape = { n, pos: new Uint16Array(file, at, n * 3), uv: new Uint16Array(file, uv, n * 2), idx: new Uint16Array(file, idx, m), nor: new Int8Array(file, nor, n * 3), sheet: new Uint8Array(file, nor + n * 3, n), shade: new Uint8Array(file, nor + n * 4, n), lo: [x0, y0, z0], by: [(x1 - x0) / 65535, (y1 - y0) / 65535, (z1 - z0) / 65535] };
    all.set(name, s); return s;
  };
}
let file: Promise<Shapes> | null = null;
export const loadThings = () => (file ??= fetch(`${import.meta.env.BASE_URL}assets/props/things.bin`).then(async (r) => { if (!r.ok) throw new Error(`things.bin: ${r.status}`); return thingsIn(await r.arrayBuffer()); }));
