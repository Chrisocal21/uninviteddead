/** The land of both towns as the game makes it, for tests: as surveyed, with only the streets in it, and with every building's ground shaped too. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { sampleHeight, type HeightGrid } from '../src/land/valley/generate/shape';
import { gradeStreets } from '../src/land/valley/generate/streets';
import { unpack } from '../src/land/valley/real';
import type { Layout } from '../src/land/valley/types';

const decode = (base: string, name: string) => Uint8Array.from(gunzipSync(readFileSync(new URL(`../public${base}${name}.dat`, import.meta.url))));
export function landOf(layout: Layout) {
  const base = layout.real!.base, grid = 2049, size = 1600, h = unpack(decode(base, 'land').buffer as ArrayBuffer, grid, 0.02, -100), kind = decode(base, 'water').subarray(0, 1025 * 1025);
  const raw: HeightGrid = { grid, size, cell: size / (grid - 1), h }, water = { mapGrid: 1025, kind, level: new Float32Array(0), flow: new Float32Array(0) };
  const made = (l: Layout) => { const g = { ...raw, h: h.slice() }; gradeStreets(g, l, water); return g; };
  let streets: HeightGrid | null = null, now: HeightGrid | null = null;
  return {
    raw, water: kind,
    /** Before anything is dug for a building: what `ground.json` is measured on. */ get streets() { return (streets ??= made({ ...layout, pads: layout.pads?.map(({ points, floor }) => ({ points, floor })) })); },
    get now() { return (now ??= made(layout)); },
    at: (g: HeightGrid) => (x: number, z: number) => sampleHeight(g, x, z),
  };
}
