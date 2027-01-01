/** Uninvited Dead: real land in place of the generator's made-up hills. The files are made by tools/map/bake.py. Ours. */
import type { RiverSample } from './generate/carve';
import type { HeightGrid } from './generate/shape';
import type { WaterMaps } from './generate/carve';
import { sdPolygon } from './geom';
import { SAMPLE, gridOf, type Pt } from './types';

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

/** Undo ring.py's `steps`: each number is what a sample is more than its three neighbours before it let expect. */
export function unsteps(d: Int16Array, w: number, rows: number): Int32Array {
  const out = new Int32Array(w * rows);
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < w; i++, k++) out[k] = d[k] + (i ? out[k - 1] : 0) + (j ? out[k - w] : 0) - (i && j ? out[k - w - 1] : 0);
  return out;
}

/** The same numbers, each times `scale` and `base` more. (`Float32Array.from` with a function takes ten times as long.) */
const scaled = (d: Int32Array, scale: number, base: number) => { const out = new Float32Array(d.length); for (let k = 0; k < d.length; k++) out[k] = d[k] * scale + base; return out; };

type Files = { grid: number; h: Float32Array; /** How high the water stands. */ stand: Float32Array; kind: Uint8Array; /** Which way it runs (x, z). */ way: Int8Array; /** Woods, then how evergreen they are. */ woods: Uint8Array };
/** The land that came later, round the first square: that one goes into the middle of it as it is, sample for sample (ring.py says what is in the file). */
export function around(old: Files, file: ArrayBuffer, grid: number): Files {
  const n = old.grid, o = (grid - n) / 2, m = (grid - 1) / 2 + 1, om = (n - 1) / 2 + 1, a = o / 2, head = new Int32Array(file, 0, 9), boxes = [0, 1].map((k) => [...head.subarray(1 + k * 4, 5 + k * 4)]);
  let at = head.byteLength; const take = (count: number) => { const d = new Int16Array(file, at, count); at += count * 2; return d; }, bytes = (count: number) => { const d = new Uint8Array(file, at, count); at += count; return d; };
  const c = scaled(unsteps(take(m * m), m, m), 0.05, -100);
  for (let k = 0; k < om; k++) for (const [i, j] of [[k, 0], [k, om - 1], [0, k], [om - 1, k]]) c[(j + a) * m + i + a] = old.h[j * 2 * n + i * 2]; // what lies between the two lands is led onto the old edge
  const h = new Float32Array(grid * grid);
  for (let j = 0; j < grid; j++) for (let i = 0, j0 = j >> 1, j1 = j0 + (j & 1); i < grid; i++) { const i0 = i >> 1, i1 = i0 + (i & 1); h[j * grid + i] = (c[j0 * m + i0] + c[j0 * m + i1] + c[j1 * m + i0] + c[j1 * m + i1]) / 4; }
  for (const [x, z, w, d] of boxes) { const f = unsteps(take(w * d), w, d); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h[(z + j) * grid + x + i] = f[j * w + i] * 0.02 - 100; }
  for (let j = 0; j < n; j++) h.set(old.h.subarray(j * n, (j + 1) * n), (j + o) * grid + o);
  const stand = scaled(unsteps(take(m * m), m, m), 0.02, -100), kind = bytes(m * m).slice(), way = new Int8Array(bytes(m * m * 2).slice().buffer);
  for (let k = 0; k < way.length; k++) if (way[k]) way[k] = Math.max(-127, Math.min(127, way[k] * 8));
  // the woods come every other cell, both kinds in one byte
  const s = (m - 1) / 2 + 1, both = bytes(s * s), woods = new Uint8Array(m * m * 2);
  for (let j = 0; j < m; j++) for (let i = 0, j0 = (j >> 1) * s, j1 = ((j + 1) >> 1) * s; i < m; i++) {
    const p = both[j0 + (i >> 1)], q = both[j0 + ((i + 1) >> 1)], r = both[j1 + (i >> 1)], t = both[j1 + ((i + 1) >> 1)];
    woods[j * m + i] = ((p >> 4) + (q >> 4) + (r >> 4) + (t >> 4)) * 4.25; woods[m * m + j * m + i] = ((p & 15) + (q & 15) + (r & 15) + (t & 15)) * 4.25;
  }
  for (let j = 0; j < om; j++) {
    const from = j * om, to = (j + a) * m + a;
    stand.set(old.stand.subarray(from, from + om), to); kind.set(old.kind.subarray(from, from + om), to); way.set(old.way.subarray(from * 2, (from + om) * 2), to * 2);
    for (const l of [0, 1]) woods.set(old.woods.subarray(l * om * om + from, l * om * om + from + om), l * m * m + to);
  }
  return { grid, h, stand, kind, way, woods };
}

export async function loadFar(base: string): Promise<FarHills> {
  return { grid: FAR_GRID, h: unpack(await unzip(`${base}far.dat`), FAR_GRID, 0.1, 0) };
}

/** Ground that somebody filled up where there was water: dry in there, nowhere lower than `high`, and its edge falls off softly to the land around it. */
export type Filled = { round: readonly Pt[]; high: number };
/** Everything the generator needs to know about the real square, so many metres across. `inner`: how wide the land was that it began with, if it has grown since. */
export async function loadReal(base: string, course: [number, number, number][], size: number, inner = size, filled: readonly Filled[] = []): Promise<RealLand> {
  const grid = gridOf(size), wide = (grid - 1) * SAMPLE, m = (grid - 1) / 2 + 1, cells = m * m, first = gridOf(inner), fm = (first - 1) / 2 + 1;
  const [land, level, wet, wood, ring] = await Promise.all(['land', 'level', 'water', 'woods', ...(inner < size ? ['ring'] : [])].map((f) => unzip(`${base}${f}.dat`)));
  const old: Files = { grid: first, h: unpack(land, first, 0.02, -100), stand: unpack(level, fm, 0.02, -100), kind: new Uint8Array(wet, 0, fm * fm).slice(), way: new Int8Array(wet, fm * fm, fm * fm * 2), woods: new Uint8Array(wood) };
  const { h, stand, kind, way, woods: w } = ring ? around(old, ring, grid) : old, flow = new Float32Array(cells * 2);
  const cell = wide / (m - 1), half = wide / 2;
  for (const f of filled) {
    const p = f.round as Pt[], xs = p.map((q) => q.x), zs = p.map((q) => q.z), SOFT = 6, each = (n: number, step: number, put: (c: number, d: number) => void) => { const from = (v: number) => Math.max(0, Math.floor((v - SOFT + half) / step)), to = (v: number) => Math.min(n - 1, Math.ceil((v + SOFT + half) / step)); for (let j = from(Math.min(...zs)); j <= to(Math.max(...zs)); j++) for (let i = from(Math.min(...xs)); i <= to(Math.max(...xs)); i++) { const d = sdPolygon({ x: i * step - half, z: j * step - half }, p); if (d < SOFT) put(j * n + i, d); } };
    each(m, cell, (c, d) => { if (d < 1) kind[c] = way[2 * c] = way[2 * c + 1] = 0; }); each(grid, wide / (grid - 1), (c, d) => { h[c] = Math.max(h[c], f.high - Math.max(0, d) * 0.4); });
  }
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
  return { g: { grid, size: wide, cell: wide / (grid - 1), h }, water: { mapGrid: m, level: level2, flow, kind }, river, woods: w.slice(0, cells), firs: w.slice(cells, cells * 2) };
}
