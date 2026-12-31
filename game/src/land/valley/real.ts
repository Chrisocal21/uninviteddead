/** Uninvited Dead: real land in place of the generator's made-up hills. The files are made by tools/map/bake.py. Ours. */
import type { RiverSample } from './generate/carve';
import type { HeightGrid } from './generate/shape';
import type { WaterMaps } from './generate/carve';
import { layOver } from './over';
import { SAMPLE, gridOf, type Over } from './types';

/** Samples across the far hills, and how far out they reach (m). */
const FAR_GRID = 813;
export const FAR_REACH = 13000;

export type RealLand = { g: HeightGrid; water: WaterMaps; river: RiverSample[]; /** Per map cell: how wooded, and how evergreen those woods are (0 to 255). */ woods: Uint8Array; firs: Uint8Array };
export type FarHills = { grid: number; h: Float32Array };

export const unzip = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`The map file ${url} did not load (${r.status}).`);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};

/** Undo bake.py's `pack`: each row holds steps from sample to sample, and its first value steps from the row above. */
export const unpack = (buffer: ArrayBuffer, grid: number, scale: number, base: number) => unpackRows(buffer, grid, grid, scale, base);
export function unpackRows(buffer: ArrayBuffer, grid: number, rows: number, scale: number, base: number): Float32Array {
  const d = new Int16Array(buffer), out = new Float32Array(grid * rows);
  if (d.length !== out.length) throw new Error(`A map file holds ${d.length} heights where ${out.length} were expected.`);
  for (let j = 0, first = 0; j < rows; j++) {
    first += d[j * grid];
    for (let i = 0, v = first; i < grid; i++) {
      if (i) v += d[j * grid + i];
      out[j * grid + i] = v * scale + base;
    }
  }
  return out;
}

export async function loadFar(base: string): Promise<FarHills> {
  return { grid: FAR_GRID, h: unpack(await unzip(`${base}far.dat`), FAR_GRID, 0.1, 0) };
}

/** Everything the generator needs to know about the real square, so many metres across. */
export async function loadReal(base: string, course: [number, number, number][], size: number, over?: Over): Promise<RealLand> {
  const grid = gridOf(size), wide = (grid - 1) * SAMPLE, m = (grid - 1) / 2 + 1, cells = m * m;
  const [land, level, wet, wood] = await Promise.all(['land', 'level', 'water', 'woods'].map((f) => unzip(`${base}${f}.dat`)));
  const h = unpack(land, grid, 0.02, -100); if (over) layOver(h, grid, wide, over, unpackRows(await unzip(over.url), over.across, over.down, 0.02, 0));
  const stand = unpack(level, m, 0.02, -100);
  const kind = new Uint8Array(wet, 0, cells).slice(), way = new Int8Array(wet, cells, cells * 2), flow = new Float32Array(cells * 2);
  const cell = wide / (m - 1), half = wide / 2;
  for (let c = 0; c < cells; c++) {
    if (kind[c] !== 2) continue;
    // how fast: from how far the water drops over 20 m downstream
    const x = way[2 * c] / 127, z = way[2 * c + 1] / 127, i = c % m, j = (c - i) / m;
    const a = Math.min(m - 1, Math.max(0, Math.round(i + (x * 20) / cell))), b = Math.min(m - 1, Math.max(0, Math.round(j + (z * 20) / cell)));
    const speed = Math.min(2.5, 0.7 + 14 * Math.max(0, (stand[c] - stand[b * m + a]) / 20));
    flow[2 * c] = x * speed; flow[2 * c + 1] = z * speed;
  }
  const at = (x: number, z: number) => Math.min(m - 1, Math.max(0, Math.round((z + half) / cell))) * m + Math.min(m - 1, Math.max(0, Math.round((x + half) / cell)));
  const river = course.map(([x, z, s], k): RiverSample => {
    const n = course[k + 1] && course[k + 1][2] > s ? course[k + 1] : null, c = at(x, z), L = n ? Math.hypot(n[0] - x, n[1] - z) || 1 : 1;
    return { x, z, s, surface: stand[c], width: 40, slope: n ? Math.max(0, stand[c] - stand[at(n[0], n[1])]) / L : 0, tx: way[2 * c] / 127, tz: way[2 * c + 1] / 127 };
  });
  const level2 = stand.map((v, c) => (kind[c] ? v : NaN));
  const w = new Uint8Array(wood);
  return { g: { grid, size: wide, cell: wide / (grid - 1), h }, water: { mapGrid: m, level: level2, flow, kind }, river, woods: w.slice(0, cells), firs: w.slice(cells, cells * 2) };
}
