/** Open Most Days: ground shaped for people (level pads and road strips) and the marsh. Ours, on top of Valley Landscape's generator. */
import { sdPolygon } from '../geom';
import type { Layout, Pt, Road } from '../types';
import type { WaterMaps } from './carve';
import { createNoise2D, fbm } from './noise';
import type { HeightGrid } from './shape';

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Visit every grid sample within `pad` metres of the outline's box. */
export function near(size: number, n: number, pts: Pt[], pad: number, f: (c: number, x: number, z: number) => void) {
  const cell = size / (n - 1), half = size / 2;
  const at = (v: number) => Math.min(n - 1, Math.max(0, Math.round((v + half) / cell)));
  const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
  const x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
  for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) f(iz * n + ix, -half + ix * cell, -half + iz * cell);
}

/** Level the layout's flats. A little of the wild ground (8%) is kept, so a field is never a billiard table. */
export function levelFlats(g: HeightGrid, layout: Layout): void {
  for (const flat of layout.flats ?? []) {
    let height = flat.height;
    if (height === undefined) {
      let sum = 0, n = 0;
      near(g.size, g.grid, flat.points, 0, (c) => { sum += g.h[c]; n++; });
      height = sum / Math.max(1, n);
    }
    const level = height;
    near(g.size, g.grid, flat.points, flat.soft, (c, x, z) => {
      const w = smoothstep(flat.soft, 0, sdPolygon({ x, z }, flat.points));
      if (w > 0) g.h[c] += (level + (g.h[c] - level) * 0.08 - g.h[c]) * w;
    });
  }
}

/** Points every `step` metres along a road. */
export function alongRoad(road: Road, step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1], b = road.points[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n });
  }
  return out;
}

/** Distance from `p` to the segment a-b, and how far along it (0 to 1). */
export function toSegment(x: number, z: number, a: Pt, b: Pt): { d: number; t: number } {
  const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  const ex = x - a.x - dx * t, ez = z - a.z - dz * t;
  return { d: Math.sqrt(ex * ex + ez * ez), t };
}

/** Metres of bank a road leaves alone on each side of water: a bridge's job. */
const BANK = 7, STEP = 2, EASE = 9;

/** Smooth the ground along every road, and across it. Runs last, after the water is in, and never touches the water or its banks. */
export function gradeRoads(g: HeightGrid, layout: Layout, water: WaterMaps): void {
  const n = g.grid, half = g.size / 2, m = water.mapGrid, cell = g.size / (m - 1);
  const at = (x: number, z: number) => Math.min(n - 1, Math.max(0, Math.round((z + half) / g.cell))) * n + Math.min(n - 1, Math.max(0, Math.round((x + half) / g.cell)));
  const reach = Math.ceil(BANK / cell);
  /** Metres to the nearest water, up to BANK. */
  const dry = (x: number, z: number) => {
    const ix = Math.round((x + half) / cell), iz = Math.round((z + half) / cell);
    let d = BANK;
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const cx = ix + i, cz = iz + j;
      if (cx >= 0 && cz >= 0 && cx < m && cz < m && water.kind[cz * m + cx] !== 0) d = Math.min(d, Math.hypot(i, j) * cell);
    }
    return d;
  };
  for (const road of layout.roads ?? []) {
    const line = alongRoad(road, STEP), raw = line.map((p) => (dry(p.x, p.z) < BANK ? NaN : g.h[at(p.x, p.z)]));
    // across a gap the road runs straight from bank to bank
    for (let i = 0; i < raw.length; i++) if (raw[i] !== raw[i]) {
      let a = i - 1, b = i;
      while (b < raw.length && raw[b] !== raw[b]) b++;
      const ha = a >= 0 ? raw[a] : raw[b], hb = b < raw.length ? raw[b] : ha;
      for (let k = i; k < b; k++) raw[k] = ha + ((hb - ha) * (k - a)) / Math.max(1, b - a);
      i = b;
    }
    let h = raw;
    for (let pass = 0; pass < 3; pass++) h = h.map((_, i) => { let s = 0, c = 0; for (let k = -6; k <= 6; k++) { const v = h[i + k]; if (v !== undefined) { s += v; c++; } } return s / c; });
    const done = new Map<number, [number, number]>(); // sample: distance from the middle, road height there
    for (let i = 1; i < line.length; i++) near(g.size, n, [line[i - 1], line[i]], road.half + EASE, (c, x, z) => {
      const s = toSegment(x, z, line[i - 1], line[i]), was = done.get(c);
      if (s.d < road.half + EASE && (!was || s.d < was[0])) done.set(c, [s.d, h[i - 1] + (h[i] - h[i - 1]) * s.t]);
    });
    for (const [c, [d, level]] of done) {
      const x = -half + (c % n) * g.cell, z = -half + Math.floor(c / n) * g.cell, bank = dry(x, z);
      const w = smoothstep(road.half + EASE, road.half + 0.8, d) * (bank < BANK ? smoothstep(2.5, BANK, bank) : 1);
      g.h[c] += (level - g.h[c]) * w;
    }
  }
}

/** Lower the marsh to just above its water, with hummocks, then sink its pools. Runs after the streams are carved. */
export function shapeMarsh(g: HeightGrid, layout: Layout, water: WaterMaps): void {
  const marsh = layout.marsh;
  if (!marsh) return;
  const { level } = marsh, n = createNoise2D(layout.seed ^ 0x3a7c15), m = water.mapGrid;
  near(g.size, g.grid, marsh.points, marsh.soft, (c, x, z) => {
    const w = smoothstep(marsh.soft, 0, sdPolygon({ x, z }, marsh.points));
    if (w <= 0) return;
    const ground = level + 0.22 + 0.25 * Math.max(-0.6, fbm(n, x / 14, z / 14, 3));
    g.h[c] += (ground - g.h[c]) * w;
  });
  for (const pool of marsh.pools) {
    near(g.size, g.grid, pool.outline, 6, (c, x, z) => {
      const sd = sdPolygon({ x, z }, pool.outline);
      if (sd < 0) g.h[c] = Math.min(g.h[c], level - 0.02 - (pool.depth - 0.02) * smoothstep(0, 9, -sd));
      else if (sd < 6) g.h[c] = Math.max(level + 0.02, Math.min(g.h[c], level + 0.02 + sd * 0.06)); // a rim that holds the water
    });
    near(g.size, m, pool.outline, 0, (c, x, z) => {
      if (sdPolygon({ x, z }, pool.outline) >= 0) return;
      water.kind[c] = 1;
      water.level[c] = level;
    });
  }
}
