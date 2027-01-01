import type { Layout, Pt } from '../types';
import { sdPolygon } from '../geom';
import { createNoise2D, fbm } from './noise';
import type { WaterMaps } from './carve';
import { toSegment } from './places';
import type { HeightGrid } from './shape';

/**
 * Area-edge wobble in metres: broad bays at 140 m plus a ragged edge at 35 m. fbm's spread is small (std about 0.21, at most
 * about 0.67), so these give about ±23 m and ±6 m typical (90 m at most together).
 */
const WOBBLE = 110, RAGGED = 30;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Distance in metres to the nearest water cell for every map cell: a two-pass (3-4 style, 1 and sqrt 2) chamfer transform. */
function waterDistance(kind: Uint8Array, m: number, mapCell: number): Float32Array {
  const far = 1e6, d = new Float32Array(m * m), D = Math.SQRT2;
  for (let c = 0; c < d.length; c++) d[c] = kind[c] !== 0 ? 0 : far;
  for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) {
    const c = z * m + x;
    let v = d[c];
    if (x > 0) v = Math.min(v, d[c - 1] + 1);
    if (z > 0) {
      v = Math.min(v, d[c - m] + 1);
      if (x > 0) v = Math.min(v, d[c - m - 1] + D);
      if (x < m - 1) v = Math.min(v, d[c - m + 1] + D);
    }
    d[c] = v;
  }
  for (let z = m - 1; z >= 0; z--) for (let x = m - 1; x >= 0; x--) {
    const c = z * m + x;
    let v = d[c];
    if (x < m - 1) v = Math.min(v, d[c + 1] + 1);
    if (z < m - 1) {
      v = Math.min(v, d[c + m] + 1);
      if (x < m - 1) v = Math.min(v, d[c + m + 1] + D);
      if (x > 0) v = Math.min(v, d[c + m - 1] + D);
    }
    d[c] = v;
  }
  for (let c = 0; c < d.length; c++) d[c] *= mapCell;
  return d;
}

/**
 * Biome weights on the map grid, 6 bytes per cell: forest, meadow, rock, shore, beach (the five sum to 255), then moisture.
 * Weights come from slope, height, the layout's areas (with noisy edges) and the distance to water.
 * Map node (ix, iz) sits on height sample (2ix, 2iz).
 */
export function computeBiomes(g: HeightGrid, water: WaterMaps, layout: Layout, woods?: Uint8Array): Uint8Array {
  const m = water.mapGrid, grid = g.grid, h = g.h, half = g.size / 2, mapCell = 2 * g.cell;
  const wdist = waterDistance(water.kind, m, mapCell), n = createNoise2D(layout.seed ^ 0x6b1d);
  const out = new Uint8Array(m * m * 6);
  const wild = layout.base ?? 'forest', bog = layout.marsh; // the marsh is mud and grass in patches
  const areas = layout.areas.filter((a) => a.kind !== 'soil' && a.kind !== 'prairie').map((a) => {
    const wob = Math.min(1, a.soft / 30), reach = a.soft / 2 + (WOBBLE + RAGGED) * wob; // area weight and wobble can't reach farther
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of a.points) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    return { a, wob, x0: x0 - reach, x1: x1 + reach, z0: z0 - reach, z1: z1 + reach };
  });
  const w = [0, 0, 0, 0, 0];
  for (let iz = 0; iz < m; iz++) {
    const z = -half + iz * mapCell, jz = 2 * iz, jz0 = Math.max(0, jz - 1), jz1 = Math.min(grid - 1, jz + 1);
    for (let ix = 0; ix < m; ix++) {
      const x = -half + ix * mapCell, c = iz * m + ix, jx = 2 * ix, jx0 = Math.max(0, jx - 1), jx1 = Math.min(grid - 1, jx + 1);
      const o = c * 6, wd = wdist[c], moisture = Math.exp(-wd / 40);
      out[o + 5] = Math.round(moisture * 255);
      if (water.kind[c] !== 0) { out[o + 3] = 255; continue; }
      const dx = (h[jz * grid + jx1] - h[jz * grid + jx0]) / ((jx1 - jx0) * g.cell);
      const dz = (h[jz1 * grid + jx] - h[jz0 * grid + jx]) / ((jz1 - jz0) * g.cell);
      const slope = (Math.atan(Math.hypot(dx, dz)) * 180) / Math.PI, height = h[jz * grid + jx];
      // Area membership: 1 inside, 0 outside, blended over `soft` metres across a noise-wobbled outline
      // (small, crisp areas such as the beach wobble less: in proportion to `soft`, in full from 30 m).
      let meadowArea = 0, rockArea = 0, beachArea = 0, forestArea = 0, wobble = NaN;
      for (const r of areas) {
        if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
        if (wobble !== wobble) wobble = WOBBLE * fbm(n, x / 140, z / 140, 3) + RAGGED * fbm(n, x / 35 + 17.3, z / 35, 3); // broad bays plus a ragged edge
        const s = smoothstep(r.a.soft / 2, -r.a.soft / 2, sdPolygon({ x, z }, r.a.points) + r.wob * wobble);
        if (r.a.kind === 'meadow') meadowArea = Math.max(meadowArea, s);
        else if (r.a.kind === 'forest') forestArea = Math.max(forestArea, s);
        else if (r.a.kind === 'rock') rockArea = Math.max(rockArea, s);
        else beachArea = Math.max(beachArea, s);
      }
      if (woods) forestArea = woods[c] / 255; // the real woods, as seen from the air
      forestArea *= 1 - meadowArea; // clearings in the woods
      // real slopes here are wooded until they are nearly cliffs, and none of them is above the trees
      const rock = woods ? smoothstep(50, 62, slope) : Math.max(smoothstep(36, 48, slope), smoothstep(165, 195, height), rockArea * smoothstep(10, 25, slope));
      const boggy = bog ? smoothstep(bog.soft / 2, -bog.soft / 2, sdPolygon({ x, z }, bog.points)) * smoothstep(-0.18, 0.12, fbm(n, x / 22 + 5.1, z / 22, 3)) : 0;
      const beach = beachArea * smoothstep(70, 25, wd);
      const shore = (1 - rock) * Math.max(smoothstep(12, 2, wd), 0.85 * boggy) * (1 - beach);
      const meadow = (wild === 'meadow' ? 1 - forestArea : meadowArea) * (1 - rock) * (1 - shore) * (1 - beach);
      const forest = Math.max(0, 1 - rock - beach - shore - meadow);
      w[0] = forest; w[1] = meadow; w[2] = rock; w[3] = shore; w[4] = beach;
      // Normalise, quantise, and put the rounding error on the biggest weight so the five sum to exactly 255.
      const sum = w[0] + w[1] + w[2] + w[3] + w[4];
      let total = 0, big = 0;
      for (let k = 0; k < 5; k++) {
        const q = Math.round((w[k] / sum) * 255);
        out[o + k] = q; total += q;
        if (q > out[o + big]) big = k;
      }
      out[o + big] += 255 - total;
    }
  }
  return out;
}

/** The cover map: tilled fields and roads (0), mown ground (106), ordinary ground (128) and tall dry prairie (255). */
export function computeCover(water: WaterMaps, layout: Layout, size: number): Uint8Array {
  const m = water.mapGrid, cell = size / (m - 1), half = size / 2, out = new Uint8Array(m * m).fill(128), n = createNoise2D(layout.seed ^ 0x51ab7);
  for (const a of layout.areas) {
    if (a.kind !== 'soil' && a.kind !== 'prairie') continue;
    const wob = a.kind === 'soil' ? 0 : Math.min(1, a.soft / 30) * 60, pad = a.soft + wob;
    const xs = a.points.map((p) => p.x), zs = a.points.map((p) => p.z), at = (v: number) => Math.min(m - 1, Math.max(0, Math.round((v + half) / cell)));
    const x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
    for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) {
      const c = iz * m + ix, x = -half + ix * cell, z = -half + iz * cell;
      if (water.kind[c] !== 0) continue;
      const s = smoothstep(a.soft / 2, -a.soft / 2, sdPolygon({ x, z }, a.points) + (wob ? wob * fbm(n, x / 90, z / 90, 3) : 0));
      if (s > 0) out[c] = Math.round(out[c] + ((a.kind === 'soil' ? 0 : 255) - out[c]) * s);
    }
  }
  const at = (v: number) => Math.min(m - 1, Math.max(0, Math.round((v + half) / cell)));
  const woods = layout.areas.filter((a) => a.kind === 'forest'), open = layout.areas.filter((a) => a.kind === 'meadow');
  if (layout.unmown) for (let iz = 0; iz < m; iz++) for (let ix = 0; ix < m; ix++) {
    const c = iz * m + ix, x = -half + ix * cell, z = -half + iz * cell;
    if (out[c] !== 128 || water.kind[c] !== 0) continue;
    const long = smoothstep(0.02, 0.34, fbm(n, x / 46 + 9.7, z / 46, 3));
    if (long > 0 && (!woods.some((a) => sdPolygon({ x, z }, a.points) < 0) || open.some((a) => sdPolygon({ x, z }, a.points) < 0))) out[c] = Math.round(128 + 95 * long);
  }
  const visit = (pts: Pt[], pad: number, f: (c: number, x: number, z: number) => void) => {
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), x1 = at(Math.max(...xs) + pad), z1 = at(Math.max(...zs) + pad);
    for (let iz = at(Math.min(...zs) - pad); iz <= z1; iz++) for (let ix = at(Math.min(...xs) - pad); ix <= x1; ix++) if (water.kind[iz * m + ix] === 0) f(iz * m + ix, -half + ix * cell, -half + iz * cell);
  };
  const segments = (layout.roads ?? []).flatMap((r) => r.points.slice(1).map((b, i) => ({ r, a: r.points[i], b })));
  // the ditch along a road is left long, then the strip beside it is mown, then the road itself is bare
  const LONG = 11, MOWN = 2.4, YARD = 12, old = layout.overgrown;
  // unless nobody has mown for years: then it is knee high and never even, to the waist here and there, and up to the wall and the curb. The shaders cut it off where the paving begins, so the cover goes on under that
  const mown = (x: number, z: number) => (old ? 106 + old.age * (13 + 16 * fbm(n, x / 7 + 3.3, z / 7, 2) + 52 * smoothstep(0.13, 0.36, fbm(n, x / 12 + 40.1, z / 12, 2))) : 106), kept = (p: Pt[]) => old?.kept.some((k) => k[0].x === p[0].x && k[0].z === p[0].z);
  for (const { r, a, b } of segments) if (r.kind !== 'track') visit([a, b], r.half + LONG, (c, x, z) => {
    const d = toSegment(x, z, a, b).d - r.half;
    if (out[c] >= 120 && d < LONG) out[c] = Math.max(out[c], Math.round(128 + 78 * smoothstep(LONG, LONG - 4, d)));
  });
  for (const yard of layout.clear ?? []) if (!kept(yard)) visit(yard, YARD, (c, x, z) => {
    if (out[c] > 106) out[c] = Math.round(out[c] + (mown(x, z) - out[c]) * smoothstep(YARD, 3, sdPolygon({ x, z }, yard)));
  });
  for (const { r, a, b } of segments) visit([a, b], r.half + MOWN, (c, x, z) => {
    const d = toSegment(x, z, a, b).d - r.half;
    if (d < MOWN && out[c] > 106) out[c] = old ? Math.min(out[c], Math.round(mown(x, z))) : 106;
    if (r.kind !== 'track' && d < 0.2 && !old) out[c] = 0;
    // a farm lane is two worn ruts with grass down the middle
    if (r.kind === 'track' && d < 0.2) out[c] = Math.min(out[c], 74);
  });
  if (old) { // short where somebody kept at it, and trodden down on the way to every door
    for (const yard of old.kept) visit(yard, 9, (c, x, z) => { if (out[c] > 106) out[c] = Math.round(out[c] + (106 - out[c]) * smoothstep(9, 6.5, sdPolygon({ x, z }, yard))); });
    for (const w of layout.walks ?? []) if (w.doorstep !== undefined) visit(w.points, w.half + 1.1, (c, x, z) => { if (out[c] > 104 && toSegment(x, z, w.points[0], w.points[1]).d < w.half + 0.8) out[c] = 104; });
    return out;
  }
  for (const w of layout.walks ?? []) {
    if (w.drawn === 'only') continue;
    if (w.solid) visit(w.points, w.half, (c, x, z) => { if (sdPolygon({ x, z }, w.points) < w.half - 0.3) out[c] = 0; });
    else for (let i = 1; i < w.points.length; i++) visit([w.points[i - 1], w.points[i]], w.half + 0.5, (c, x, z) => { if (toSegment(x, z, w.points[i - 1], w.points[i]).d < w.half - 0.3) out[c] = 0; });
  }
  for (const w of layout.walks ?? []) for (const corner of w.tar ?? []) visit(corner, 0, (c, x, z) => { if (sdPolygon({ x, z }, corner) < 0.1) out[c] = 0; });
  for (const lot of layout.lots ?? []) visit(lot, 0, (c, x, z) => { if (sdPolygon({ x, z }, lot) < 0) out[c] = 0; });
  return out;
}

/**
 * Per-sample normals and cavity, RGBA8 over the whole height grid. RGB is the unit normal mapped from [-1, 1] to [0, 255];
 * A is cavity: 128 on flat ground, more in hollows, less on bumps.
 */
export function computeNormals(g: HeightGrid): Uint8Array {
  const { grid, h, cell } = g, out = new Uint8Array(grid * grid * 4);
  for (let iz = 0; iz < grid; iz++) {
    const z0 = Math.max(0, iz - 1), z1 = Math.min(grid - 1, iz + 1);
    for (let ix = 0; ix < grid; ix++) {
      const x0 = Math.max(0, ix - 1), x1 = Math.min(grid - 1, ix + 1), c = iz * grid + ix, o = c * 4;
      const dx = (h[iz * grid + x1] - h[iz * grid + x0]) / ((x1 - x0) * cell);
      const dz = (h[z1 * grid + ix] - h[z0 * grid + ix]) / ((z1 - z0) * cell);
      const inv = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      out[o] = (-dx * inv * 0.5 + 0.5) * 255 + 0.5; out[o + 1] = (inv * 0.5 + 0.5) * 255 + 0.5; out[o + 2] = (-dz * inv * 0.5 + 0.5) * 255 + 0.5; // rounded: the array cuts off what is behind the point
      const n = z0 * grid, c0 = iz * grid, s = z1 * grid, ring = h[n + x0] + h[n + ix] + h[n + x1] + h[c0 + x0] + h[c0 + x1] + h[s + x0] + h[s + ix] + h[s + x1];
      const cav = 0.5 + (ring / 8 - h[c]) * 0.25;
      out[o + 3] = (cav < 0 ? 0 : cav > 1 ? 1 : cav) * 255 + 0.5;
    }
  }
  return out;
}
