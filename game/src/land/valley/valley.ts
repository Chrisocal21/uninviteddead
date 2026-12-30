import type { Vec3 } from '../util/vec';
import { buildPolylineIndex, nearestOnPolyline } from './geom';
import type { RiverSample } from './generate/carve';
import { sampleHeight, type HeightGrid } from './generate/shape';
import { TRUNK_STRIDE, WORLD_SIZE, type Biomes, type Pt, type ValleyData } from './types';

/** What every system asks about the ground, the water and the biomes. All positions are world metres (x east, z south). */
export interface Valley {
  readonly size: number;
  /** Bilinear on the height grid. */
  heightAt(x: number, z: number): number;
  /** Unit normal, from central differences on `heightAt` one cell apart. */
  normalAt(x: number, z: number): Vec3;
  /** True where the nearest map cell holds water (lake or river). */
  isWater(x: number, z: number): boolean;
  /** Water surface height at the nearest map cell, NaN on dry land. */
  waterLevelAt(x: number, z: number): number;
  /** `max(0, level - height)`, 0 on dry land. */
  waterDepthAt(x: number, z: number): number;
  /** Biome weights (0-1), bilinear on the map grid. */
  biomeAt(x: number, z: number): Biomes;
  /** -1 bare tilled soil, 0 ordinary ground, 1 tall dry prairie (the nearest map cell). */
  coverAt(x: number, z: number): number;
  /** How evergreen the woods are here (0 to 1), or null if nobody has looked. */
  firAt(x: number, z: number): number | null;
  /** 0 (dry) to 1 (at the water), bilinear on the map grid. */
  moistureAt(x: number, z: number): number;
  /** Current in m/s at the nearest map cell; `{ x: 0, z: 0 }` off the river. */
  flowAt(x: number, z: number): Pt;
  /** Distance to the nearest river sample, and that sample. */
  distanceToRiver(x: number, z: number): { d: number; sample: RiverSample };
  /** Trunks (from the tiles' lists) whose circle comes within `r` metres of the point. */
  trunksNear(x: number, z: number, r: number): { x: number; z: number; r: number; /** How high its top is. */ top: number }[];
  /** True inside the valley square, shrunk by `margin` metres. */
  inside(x: number, z: number, margin?: number): boolean;
}

/** Trunks are filed by squares this wide (m), and so many of them across. */
const SQUARE = 5, SQUARES = Math.ceil(WORLD_SIZE / SQUARE);

/** Build the query object over generated `ValleyData`. */
export function createValley(d: ValleyData): Valley {
  const { size } = d, half = size / 2, grid: HeightGrid = { grid: d.grid, size, cell: size / (d.grid - 1), h: d.height };
  const m = d.water.mapGrid, mapCell = size / (m - 1), { kind, level, flow } = d.water;
  const index = buildPolylineIndex(d.river.map((r) => ({ p: { x: r.x, z: r.z }, s: r.s, t: { x: r.tx, z: r.tz } })));
  // Trunks by the squares their circles touch: which tile's list, and where in it. The lists stay the tiles' own: what falls is changed there.
  const lists = d.tiles.map((t) => t.trunks).filter((k) => k.length), square = (v: number) => Math.min(SQUARES - 1, Math.max(0, Math.floor((v + half) / SQUARE)));
  const starts = new Int32Array(SQUARES * SQUARES + 1), touched = (put: (square: number, list: number, k: number) => void) => lists.forEach((l, n) => {
    for (let k = 0; k < l.length; k += TRUNK_STRIDE) { const x = l[k], z = l[k + 1], r = l[k + 2]; for (let j = square(z - r); j <= square(z + r); j++) for (let i = square(x - r); i <= square(x + r); i++) put(j * SQUARES + i, n, k); }
  });
  touched((s) => { starts[s + 1]++; }); for (let s = 0; s < SQUARES * SQUARES; s++) starts[s + 1] += starts[s];
  const inList = new Uint16Array(starts[SQUARES * SQUARES]), atPlace = new Uint32Array(inList.length); { const next = starts.slice(); touched((s, n, k) => { const e = next[s]++; inList[e] = n; atPlace[e] = k; }); }

  /** Nearest map node index. */
  const node = (x: number, z: number) => {
    const ix = Math.min(m - 1, Math.max(0, Math.round((x + half) / mapCell))), iz = Math.min(m - 1, Math.max(0, Math.round((z + half) / mapCell)));
    return iz * m + ix;
  };
  /** Bilinear read of channel `ch` of `stride` bytes per cell, in 0-1. */
  const bilinear = (x: number, z: number, ch: number, stride: number) => {
    const fx = Math.min(m - 1, Math.max(0, (x + half) / mapCell)), fz = Math.min(m - 1, Math.max(0, (z + half) / mapCell));
    const ix = Math.min(m - 2, Math.floor(fx)), iz = Math.min(m - 2, Math.floor(fz)), tx = fx - ix, tz = fz - iz;
    const c = (iz * m + ix) * stride + ch, b = d.biomes;
    const a0 = b[c] + (b[c + stride] - b[c]) * tx, a1 = b[c + m * stride] + (b[c + (m + 1) * stride] - b[c + m * stride]) * tx;
    return (a0 + (a1 - a0) * tz) / 255;
  };
  const heightAt = (x: number, z: number) => sampleHeight(grid, x, z);
  const levelAt = (x: number, z: number) => level[node(x, z)];

  return {
    size,
    heightAt,
    normalAt(x, z) {
      const e = grid.cell, dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
      const inv = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      return { x: -dx * inv, y: inv, z: -dz * inv };
    },
    isWater: (x, z) => kind[node(x, z)] !== 0,
    waterLevelAt: levelAt,
    waterDepthAt(x, z) {
      const l = levelAt(x, z);
      return l === l ? Math.max(0, l - heightAt(x, z)) : 0;
    },
    biomeAt: (x, z) => ({
      forest: bilinear(x, z, 0, 6), meadow: bilinear(x, z, 1, 6), rock: bilinear(x, z, 2, 6), shore: bilinear(x, z, 3, 6), beach: bilinear(x, z, 4, 6),
    }),
    coverAt: (x, z) => (d.cover[node(x, z)] - 128) / 128,
    firAt: (x, z) => (d.firs ? d.firs[node(x, z)] / 255 : null),
    moistureAt: (x, z) => bilinear(x, z, 5, 6),
    flowAt(x, z) {
      const c = node(x, z);
      return { x: flow[2 * c], z: flow[2 * c + 1] };
    },
    distanceToRiver(x, z) {
      const { i, d: dist } = nearestOnPolyline({ x, z }, index);
      return { d: dist, sample: d.river[i] };
    },
    trunksNear(x, z, r) {
      const out: { x: number; z: number; r: number; top: number }[] = [];
      const i0 = square(x - r), i1 = square(x + r), j0 = square(z - r), j1 = square(z + r);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let e = starts[j * SQUARES + i], end = starts[j * SQUARES + i + 1]; e < end; e++) {
        const l = lists[inList[e]], k = atPlace[e], tx = l[k], tz = l[k + 1], tr = l[k + 2], dx = tx - x, dz = tz - z;
        if (dx * dx + dz * dz > (r + tr) * (r + tr)) continue;
        // one that touches several squares counts in the first of them that was asked for
        if (Math.max(i0, square(tx - tr)) === i && Math.max(j0, square(tz - tr)) === j) out.push({ x: tx, z: tz, r: tr, top: l[k + 3] });
      }
      return out;
    },
    inside: (x, z, margin = 0) => Math.abs(x) <= half - margin && Math.abs(z) <= half - margin,
  };
}
